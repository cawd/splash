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
      const target = w < 600 ? 13 : 18;
      const cols = Math.max(2, Math.round(w / target));
      const gap = w / cols;
      const rows = Math.max(2, Math.floor(h / gap));
      const ox = gap / 2;
      const oy = h - rows * gap + gap / 2;
      const wide = innerWidth > 760 && w > h * 1.3;
      const cx = wide ? w * 0.68 : w * 0.5;
      const cy = h - (rows * gap) / 2;
      const R = wide ? Math.min(h * 0.44, w * 0.22) : Math.min(w * 0.4, h * 0.44);
      const reach = gap * 6;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * gap;
          const y = oy + r * gap;
          const d = Math.hypot(x - cx, y - cy) / R;
          // Soft-edged disc, lit from the upper left.
          const inside = Math.min(1, Math.max(0, ((1 - d) * R) / gap + 0.5));
          const light = Math.min(1, Math.max(0, 0.5 + ((x - cx) * 0.6 + (y - cy) * 0.8) / (R * 2)));
          const base = gap * 0.075;
          let rad = base + inside * gap * (0.1 + 0.3 * light);
          if (power > 0.01) {
            const m = Math.hypot(x - sx, y - sy) / reach;
            if (m < 1) rad += (1 - m) * (1 - m) * gap * 0.22 * power;
          }
          ctx.fillStyle = inside > 0.3 ? "#ed422d" : "#c4c4be";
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
