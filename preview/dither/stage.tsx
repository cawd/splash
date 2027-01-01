"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { normalize, palette, type Palette } from "./color";
import { Grid, present, ramp, render, tile, type Box } from "./engine";
import { Picker } from "./picker";
import { NARROW, scenes, type SceneName } from "./scenes";
import s from "./stage.module.css";

const key = (name: string) => `cawd-color-${name}`;

function stored(name: string) {
  try {
    return normalize(localStorage.getItem(key(name)));
  } catch {
    return null;
  }
}

function vars(p: Palette) {
  return {
    "--bg": p.bg,
    "--ink": p.ink,
    "--mute": p.mute,
    "--accent": p.accent,
    "--on-accent": p.onAccent,
    colorScheme: p.dark ? "dark" : "light",
  } as CSSProperties;
}

export function Stage({
  name,
  initial,
  className,
  children,
}: {
  name: SceneName;
  initial: string;
  className: string;
  children: ReactNode;
}) {
  const [color, setColor] = useState(initial);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);
  const [swatches, setSwatches] = useState<CSSProperties>({});
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pal = palette(color);

  useLayoutEffect(() => {
    const fromUrl = normalize(new URLSearchParams(location.search).get("color"));
    const saved = fromUrl ?? stored(name);
    // The stored choice only exists in the browser, so it is applied after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setColor(saved);
    setSlot(root.current!.querySelector<HTMLElement>("[data-picker]"));
  }, [name]);

  const choose = useCallback(
    (next: string | null) => {
      const value = next ?? initial;
      setColor(value);
      const url = new URL(location.href);
      try {
        if (value === initial) localStorage.removeItem(key(name));
        else localStorage.setItem(key(name), value);
      } catch {
        // Storage can be unavailable in private browsing.
      }
      if (value === initial) url.searchParams.delete("color");
      else url.searchParams.set("color", value.slice(1));
      history.replaceState(history.state, "", url);
    },
    [initial, name],
  );

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const still = document.createElement("canvas");
    const scene = scenes[name];
    const p = palette(color);
    const family = getComputedStyle(el).fontFamily;
    let frame = 0;
    let alive = true;
    document.body.style.background = p.bg;

    const draw = () => {
      if (!alive) return;
      const dpr = window.devicePixelRatio || 1;
      const narrow = matchMedia(NARROW).matches;
      // Whole device pixels per cell keep every dot the same size.
      const dev = Math.max(1, Math.round(((narrow && scene.narrowCell) || scene.cell) * dpr));
      const cell = dev / dpr;
      const r = el.getBoundingClientRect();
      const boxes: Record<string, Box> = {};
      el.querySelectorAll<HTMLElement>("[data-box]").forEach((b) => {
        const q = b.getBoundingClientRect();
        boxes[b.dataset.box!] = { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height };
      });
      const g = new Grid(Math.ceil(r.width / cell), Math.ceil(r.height / cell), cell, r.width, r.height, narrow, boxes, family, p);
      scene.paint(g);
      render(still, scene, g, dpr, dev);
      present(cv, still, () => alive && setReady(true));
    };
    const queue = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    const dpr = window.devicePixelRatio || 1;
    const px = Math.max(1, Math.round(2 * dpr));
    const size = `${(8 * px) / dpr}px`;
    setSwatches({
      "--tile": size,
      "--dots-ink": tile(p.ink, 0.5),
      "--cell": `${parseFloat(size) / 8}px`,
      "--ramp-ink": ramp(p.ink, 192, 2, 1, 0.06, 0.12),
      "--ramp-hover": ramp(p.accent, 192, 32, 0, 0.75, 0.5),
      "--ramp-chip": ramp(p.ink, 16, 8, 1, 0.1, 0.3),
      "--ramp-chip-on": ramp(p.bg, 16, 8, 1, 0.1, 0.3),
    } as CSSProperties);

    const ro = new ResizeObserver(queue);
    const start = () => alive && ro.observe(el);
    document.fonts.load(`800 100px ${family}`, "CAWD").then(start, start);
    const mq = matchMedia(`(resolution: ${dpr}dppx)`);
    mq.addEventListener("change", queue);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      mq.removeEventListener("change", queue);
      document.body.style.background = "";
    };
  }, [color, name]);

  return (
    <div
      ref={root}
      className={`${s.stage} ${className}`}
      style={{ ...vars(pal), ...swatches }}
      data-ready={ready || undefined}
    >
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      {children}
      {slot && createPortal(<Picker color={color} initial={initial} onChange={choose} />, slot)}
    </div>
  );
}
