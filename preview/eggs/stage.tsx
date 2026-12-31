"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { palette } from "@/dither/color";
import { Grid, present, ramp, render, type Box } from "@/dither/engine";
import { NARROW, scenes } from "@/dither/scenes";
import s from "@/dither/stage.module.css";
import { effects, type Effect, type EffectName, type Pt } from "./effects";
import e from "./eggs.module.css";
import { World } from "./world";

const pal = palette("#3550e8");
const vars = {
  "--bg": pal.bg,
  "--ink": pal.ink,
  "--mute": pal.mute,
  "--accent": pal.accent,
  "--on-accent": pal.onAccent,
  colorScheme: "dark",
} as CSSProperties;

export function EggStage({ effect, className, children }: { effect: EffectName; className: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [swatches, setSwatches] = useState<CSSProperties>({});

  useEffect(() => {
    const el = root.current!;
    const layer = live.current!;
    const dots = layer.querySelector("canvas")!;
    const faces = layer.querySelector("div")!;
    const hit = pad.current!;
    const family = getComputedStyle(el).fontFamily;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const scene = scenes.cast;
    document.body.style.background = pal.bg;

    let alive = true;
    let grid: Grid | null = null;
    let dpr = 1;
    let world: World | null = null;
    let fx: Effect | null = null;
    let raf = 0;
    let redraw = 0;
    let idle = 0;
    let timer = 0;
    let last = 0;
    let active = false;
    let pressed: number | null = null;
    let origin = { x: 0, y: 0 };
    let hushed = -1;

    const show = (on: boolean) => {
      active = on;
      el.toggleAttribute("data-live", on);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      raf = 0;
      show(false);
    };
    const tick = (now: number) => {
      const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (fx!.frame(dt)) {
        if (!active) show(true);
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        show(false);
      }
    };
    const wake = () => {
      if (raf) return;
      last = performance.now() - 16;
      raf = requestAnimationFrame(tick);
    };
    const build = () => {
      if (!world && grid) {
        world = new World(grid, dpr, dots, faces);
        fx = effects[effect](world);
        // Paint once while hidden so the first interaction starts without a stall.
        world.begin();
        world.faces();
        world.end();
        const b = world.box;
        const m = 14;
        Object.assign(hit.style, { left: `${b.x - m}px`, top: `${b.y - m}px`, width: `${b.w + m * 2}px`, height: `${b.h + m * 2}px` });
      }
      return world;
    };

    const draw = () => {
      if (!alive) return;
      stop();
      world = fx = null;
      pressed = null;
      dpr = window.devicePixelRatio || 1;
      const narrow = matchMedia(NARROW).matches;
      const dev = Math.max(1, Math.round(((narrow && scene.narrowCell) || scene.cell) * dpr));
      const cell = dev / dpr;
      const r = el.getBoundingClientRect();
      const boxes: Record<string, Box> = {};
      el.querySelectorAll<HTMLElement>("[data-box]").forEach((b) => {
        const q = b.getBoundingClientRect();
        boxes[b.dataset.box!] = { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height };
      });
      grid = new Grid(Math.ceil(r.width / cell), Math.ceil(r.height / cell), cell, r.width, r.height, narrow, boxes, family, pal);
      scene.paint(grid);
      const frame = document.createElement("canvas");
      render(frame, scene, grid, dpr, dev);
      present(still.current!, frame, () => alive && setReady(true));
      // Overview thumbnails never receive input.
      if (window.self === window.top) {
        clearTimeout(idle);
        idle = window.setTimeout(build, 400);
      }
    };

    const point = (ev: PointerEvent): Pt => ({ x: ev.clientX - origin.x, y: ev.clientY - origin.y, touch: ev.pointerType !== "mouse" });
    const locate = () => {
      const r = el.getBoundingClientRect();
      origin = { x: r.left, y: r.top };
    };
    const blocked = (ev: Event) => !!(ev.target as Element).closest?.("a, button, nav");

    const hush = (p: Pt) => {
      const w = world!;
      const l = w.letterAt(p.x, p.y, 20);
      if (!l) return;
      w.calm(l);
      show(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => show(false), 900);
    };

    const onMove = (ev: PointerEvent) => {
      if (pressed !== null && ev.pointerId !== pressed) return;
      if (pressed === null && (ev.pointerType !== "mouse" || blocked(ev))) {
        if (pressed === null && ev.pointerType === "mouse") fx?.leave?.();
        return;
      }
      if (!build()) return;
      locate();
      const p = point(ev);
      if (pressed === null) hit.style.cursor = fx!.cursor && world!.letterAt(p.x, p.y, 10) ? fx!.cursor : "";
      if (calm.matches) {
        if (effect === "sundial") {
          const l = world!.letterAt(p.x, p.y, 8);
          if (l && l.i !== hushed) hush(p);
          hushed = l ? l.i : -1;
        }
        return;
      }
      fx!.move?.(p);
      if (effect === "sundial" && (pressed !== null || world!.overMark(p.x, p.y, 8))) wake();
    };
    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0 || pressed !== null || blocked(ev) || !build()) return;
      locate();
      const p = point(ev);
      if (!fx!.wants(p)) return;
      ev.preventDefault();
      if (calm.matches) return hush(p);
      pressed = ev.pointerId;
      el.setPointerCapture(ev.pointerId);
      if (fx!.cursor === "grab") el.style.cursor = hit.style.cursor = "grabbing";
      fx!.down?.(p);
      wake();
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pressed) return;
      // Touch starts captured by the pad, and moving that capture here is not a release.
      if (ev.type === "lostpointercapture" && ev.target !== el) return;
      pressed = null;
      el.style.cursor = "";
      fx?.up?.(point(ev));
      if (fx) wake();
    };
    const onLeave = () => {
      if (pressed === null) fx?.leave?.();
    };
    const noMenu = (ev: Event) => {
      if (pressed !== null || ev.target === hit) ev.preventDefault();
    };

    const ratio = window.devicePixelRatio || 1;
    const px = Math.max(1, Math.round(2 * ratio));
    // Swatches are drawn on a canvas, so they exist only after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSwatches({
      "--cell": `${px / ratio}px`,
      "--ramp-ink": ramp(pal.ink, 192, 2, 1, 0.06, 0.12),
      "--ramp-hover": ramp(pal.accent, 192, 32, 0, 0.75, 0.5),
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
    el.addEventListener("lostpointercapture", onUp, o);
    el.addEventListener("pointerleave", onLeave, o);
    el.addEventListener("contextmenu", noMenu, o);
    el.addEventListener("dblclick", noMenu, o);
    return () => {
      alive = false;
      ac.abort();
      ro.disconnect();
      cancelAnimationFrame(redraw);
      clearTimeout(idle);
      stop();
      document.body.style.background = "";
    };
  }, [effect]);

  return (
    <div ref={root} className={`${s.stage} ${e.stage} ${className}`} style={{ ...vars, ...swatches }} data-ready={ready || undefined}>
      <canvas ref={still} className={`${s.canvas} ${e.still}`} aria-hidden="true" />
      <div ref={live} className={e.live} data-over={effect === "tumble" || undefined} aria-hidden="true">
        <canvas />
        <div />
      </div>
      {children}
      <div ref={pad} className={e.pad} aria-hidden="true" />
    </div>
  );
}
