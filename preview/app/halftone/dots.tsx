"use client";

import { useEffect, useRef } from "react";

export function Dots({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let frame = 0;
    let mx = -9999;
    let my = -9999;
    let sx = -9999;
    let sy = -9999;
    let power = 0;
    let target = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const mobile = innerWidth <= 760;
      const pitch = mobile ? 12 : 18;
      const cols = Math.max(2, Math.round(w / pitch));
      const gap = w / cols;
      const rows = Math.max(2, Math.round(h / gap));
      const rowGap = h / rows;
      const ox = gap / 2;
      const oy = rowGap / 2;

      // On wide screens the disc runs from the headline's left edge to the list's left edge.
      let cells = Math.max(4, Math.min(rows - 2, Math.floor((w * 0.9) / gap)));
      if ((cols - cells) % 2) cells -= 1;
      let firstCol = (cols - cells) / 2;
      const grid = canvas.closest("[data-grid]");
      const title = grid?.querySelector("h1");
      const nav = grid?.querySelector("nav");
      if (!mobile && title && nav) {
        const left = canvas.getBoundingClientRect().left;
        firstCol = Math.round((title.getBoundingClientRect().left - left) / gap);
        const end = Math.round((nav.getBoundingClientRect().left - left) / gap);
        cells = Math.max(4, Math.min(rows, end - firstCol));
      }
      const R = (cells * gap) / 2;
      const firstRow = Math.floor((rows - cells) / 2);
      const cx = (firstCol + cells / 2) * gap;
      const cy = (firstRow + cells / 2) * rowGap;
      const reach = gap * 6;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * gap;
          const y = oy + r * rowGap;
          const d = Math.hypot(c + 0.5 - firstCol - cells / 2, r + 0.5 - firstRow - cells / 2) * gap;
          const cover = Math.min(1, Math.max(0, (R - d) / gap + 0.5));
          const inside = cover > 0.25;
          // Shade the disc as if lit from the upper left.
          const light = Math.min(1, Math.max(0, 0.5 + ((x - cx) * 0.6 + (y - cy) * 0.8) / (R * 2)));
          let rad = inside ? gap * (0.19 + 0.28 * light) * (0.45 + 0.55 * cover) : gap * 0.08;
          if (power > 0.01) {
            const m = Math.hypot(x - sx, y - sy) / reach;
            if (m < 1) rad += (1 - m) * (1 - m) * gap * 0.22 * power;
          }
          ctx.fillStyle = inside ? "#ed422d" : "#c2c2bc";
          ctx.beginPath();
          ctx.arc(x, y, Math.min(rad, gap * 0.48), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = () => {
      sx += (mx - sx) * 0.2;
      sy += (my - sy) * 0.2;
      power += (target - power) * 0.12;
      draw();
      const moving = Math.abs(mx - sx) + Math.abs(my - sy) > 0.5 || Math.abs(target - power) > 0.01;
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = canvas.getBoundingClientRect();
      mx = e.clientX - b.left;
      my = e.clientY - b.top;
      if (power < 0.02) {
        sx = mx;
        sy = my;
      }
      target = 1;
      wake();
    };
    const leave = () => {
      target = 0;
      wake();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (!still) {
      window.addEventListener("pointermove", move);
      document.documentElement.addEventListener("pointerleave", leave);
    }
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
