"use client";

import { useEffect, useRef } from "react";

export function Lines({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    let px = 0;
    let py = 0;
    const start = performance.now();

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const portrait = innerWidth / innerHeight < 1;
      const radius = portrait ? Math.min(w * 0.45, h * 0.52) : Math.min(w * 0.32, h * 0.52);
      const cx = portrait ? w * 0.5 : Math.max(w * 0.74, w * 0.4 + radius);
      // Keep the lower edge of the ring clear of the links on wide screens.
      const cy = portrait ? h * 0.5 : Math.min(h * 0.38, h - 130 - radius * 0.92);
      const count = portrait ? 28 : 38;
      const steps = 180;

      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const rot = -0.6 + u * 1.1 + 0.1 * Math.sin(t * 0.15) + px * 0.2;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const squash = 0.45 + 0.35 * u + py * 0.06;
        ctx.beginPath();
        for (let j = 0; j <= steps; j++) {
          const a = (j / steps) * Math.PI * 2;
          const r =
            radius *
            (0.55 + 0.45 * u) *
            (1 + 0.06 * Math.sin(a * 2 + u * 2 + t * 0.25) + 0.025 * Math.sin(a * 3 - t * 0.2));
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r * squash;
          ctx.lineTo(cx + x * cos - y * sin, cy + x * sin + y * cos);
        }
        ctx.closePath();
        const hot = i === count - 1;
        ctx.strokeStyle = hot ? "#f0533c" : `rgba(236, 232, 224, ${0.22 + 0.36 * u})`;
        ctx.lineWidth = hot ? 2 : 1;
        ctx.stroke();
      }
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(still ? 4 : 4 + (performance.now() - start) / 1000);
    };

    const tick = (now: number) => {
      px += (tx - px) * 0.04;
      py += (ty - py) * 0.04;
      draw(4 + (now - start) / 1000);
      frame = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      tx = (e.clientX / w) * 2 - 1;
      ty = (e.clientY / h) * 2 - 1;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (!still) {
      frame = requestAnimationFrame(tick);
      window.addEventListener("pointermove", move);
    }
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
