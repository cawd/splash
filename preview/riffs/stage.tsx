"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { palette } from "@/dither/color";
import { Grid, present, ramp, render, type Box } from "@/dither/engine";
import { NARROW, scenes } from "@/dither/scenes";
import s from "@/dither/stage.module.css";
import e from "@/eggs/eggs.module.css";
import { riffs, type Riff, type RiffName } from "./riffs";
import { Scene } from "./scene";

const pal = palette("#3550e8");
const vars = {
  "--bg": pal.bg,
  "--ink": pal.ink,
  "--mute": pal.mute,
  "--accent": pal.accent,
  "--on-accent": pal.onAccent,
  colorScheme: "dark",
} as CSSProperties;

export function RiffStage({ riff, compact, className, children }: { riff: RiffName; compact?: boolean; className: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [swatches, setSwatches] = useState<CSSProperties>({});

  useEffect(() => {
    const el = root.current!;
    const host = live.current!;
    const hit = pad.current!;
    const family = getComputedStyle(el).fontFamily;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const base = scenes.cast;
    document.body.style.background = pal.bg;

    let alive = true;
    let grid: Grid | null = null;
    let dpr = 1;
    let scene: Scene | null = null;
    let fx: Riff | null = null;
    let raf = 0;
    let redraw = 0;
    let idle = 0;
    let linger = 0;
    let last = 0;
    let touch: number | null = null;
    let from = [0, 0];
    let dragged = false;

    const halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const tick = () => {
      halt();
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
      last = now;
      const state = fx!.frame(dt);
      el.toggleAttribute("data-live", state !== "rest");
      if (state === "busy") raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf) return;
      if (!el.hasAttribute("data-live")) last = performance.now() - 16;
      tick();
    };
    const build = () => {
      if (!scene && grid) {
        scene = new Scene(grid, dpr);
        host.replaceChildren();
        fx = riffs[riff](scene, host, calm.matches);
        const x0 = Math.min(...scene.glyphs.map((g) => g.x)) - 16;
        const y0 = Math.min(...scene.glyphs.map((g) => g.y)) - 16;
        const x1 = Math.max(...scene.glyphs.map((g) => g.x + g.w)) + scene.reach * 0.6;
        const y1 = Math.max(...scene.glyphs.map((g) => g.y + g.h)) + scene.reach * 0.6;
        Object.assign(hit.style, { left: `${scene.ox + x0}px`, top: `${scene.oy + y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
      }
      return scene;
    };

    const draw = () => {
      if (!alive) return;
      halt();
      clearTimeout(linger);
      el.removeAttribute("data-live");
      scene = fx = null;
      touch = null;
      dpr = window.devicePixelRatio || 1;
      const narrow = matchMedia(NARROW).matches;
      const dev = Math.max(1, Math.round(((narrow && base.narrowCell) || base.cell) * dpr));
      const cell = dev / dpr;
      const r = el.getBoundingClientRect();
      const boxes: Record<string, Box> = {};
      el.querySelectorAll<HTMLElement>("[data-box]").forEach((b) => {
        const q = b.getBoundingClientRect();
        boxes[b.dataset.box!] = { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height };
      });
      grid = new Grid(Math.ceil(r.width / cell), Math.ceil(r.height / cell), cell, r.width, r.height, narrow, boxes, family, pal);
      base.paint(grid);
      const frame = document.createElement("canvas");
      render(frame, base, grid, dpr, dev);
      present(still.current!, frame, () => alive && setReady(true));
      // Overview thumbnails never receive input.
      if (window.self === window.top) {
        clearTimeout(idle);
        idle = window.setTimeout(build, 300);
      }
    };

    const local = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [ev.clientX - r.left - scene!.ox, ev.clientY - r.top - scene!.oy] as const;
    };
    const leave = () => {
      if (!fx) return;
      fx.leave();
      if (el.hasAttribute("data-live")) wake();
    };
    const aim = (ev: PointerEvent) => {
      const [x, y] = local(ev);
      fx!.point(x, y);
      if (el.hasAttribute("data-live") || fx!.over(x, y)) wake();
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType === "mouse" ? touch !== null : ev.pointerId !== touch) return;
      if ((ev.target as Element).closest?.("a, nav")) return leave();
      if (touch !== null && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) > 12) dragged = true;
      if (build()) aim(ev);
    };
    // On touch, a finger on the wordmark stands in for hover.
    const onDown = (ev: PointerEvent) => {
      if (ev.pointerType === "mouse" || ev.target !== hit || !build()) return;
      clearTimeout(linger);
      touch = ev.pointerId;
      from = [ev.clientX, ev.clientY];
      dragged = false;
      aim(ev);
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== touch) return;
      touch = null;
      // Hold briefly after a tap so the effect can be seen.
      if (dragged) leave();
      else linger = window.setTimeout(leave, 1000);
    };

    const ratio = window.devicePixelRatio || 1;
    const px = Math.max(1, Math.round(2 * ratio));
    // Swatches are drawn on a canvas, so they exist only after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSwatches({
      "--cell": `${px / ratio}px`,
      "--ramp-ink": ramp(pal.ink, 192, 2, 1, 0.06, 0.12),
      "--ramp-hover": ramp(pal.accent, compact ? 112 : 192, 32, 0, 0.75, 0.5),
    } as CSSProperties);

    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(redraw);
      redraw = requestAnimationFrame(draw);
    });
    const start = () => alive && ro.observe(el);
    document.fonts.load(`800 100px ${family}`, "CAWD").then(start, start);

    const ac = new AbortController();
    const o = { signal: ac.signal };
    el.addEventListener("pointermove", onMove, o);
    el.addEventListener("pointerdown", onDown, o);
    el.addEventListener("pointerup", onUp, o);
    el.addEventListener("pointercancel", onUp, o);
    el.addEventListener("pointerleave", (ev) => ev.pointerType === "mouse" && leave(), o);
    calm.addEventListener("change", draw, o);
    return () => {
      alive = false;
      ac.abort();
      ro.disconnect();
      cancelAnimationFrame(redraw);
      clearTimeout(idle);
      clearTimeout(linger);
      halt();
      document.body.style.background = "";
    };
  }, [riff, compact]);

  return (
    <div
      ref={root}
      className={`${s.stage} ${e.stage} ${className}`}
      style={{ ...vars, ...swatches }}
      data-ready={ready || undefined}
      data-overlay
    >
      <canvas ref={still} className={`${s.canvas} ${e.still}`} aria-hidden="true" />
      <div ref={live} className={`${e.live} ${e.riff}`} aria-hidden="true" />
      {children}
      <div ref={pad} className={e.pad} aria-hidden="true" />
    </div>
  );
}
