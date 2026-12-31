"use client";

import { useLayoutEffect, useRef, useState } from "react";

export type Measure = {
  w: number;
  h: number;
  left: number;
  viewport: number;
  rows: { left: number; top: number; height: number; width: number }[];
  narrow: boolean;
  origin: number;
  originY: number;
};

// Measures the parent of the referenced element and the list rows inside it.
export function useMeasure<T extends Element>(query: string) {
  const ref = useRef<T>(null);
  const [m, setM] = useState<Measure | null>(null);

  useLayoutEffect(() => {
    const el = ref.current!;
    const host = el.parentElement!;
    const read = () => {
      const box = host.getBoundingClientRect();
      const rows = [...host.querySelectorAll("li")].map((li) => {
        const r = li.getBoundingClientRect();
        return { left: r.left - box.left, top: r.top - box.top, height: r.height, width: r.width };
      });
      const origin = host.parentElement!.querySelector("[data-origin]")?.getBoundingClientRect();
      setM({
        origin: origin ? origin.left - box.left : 0,
        originY: origin ? origin.top - box.top : 0,
        w: box.width,
        h: box.height,
        left: box.left,
        viewport: document.documentElement.clientWidth,
        rows,
        narrow: matchMedia(query).matches,
      });
    };
    read();
    document.fonts.ready.then(read);
    const ro = new ResizeObserver(read);
    ro.observe(host);
    addEventListener("resize", read);
    return () => {
      ro.disconnect();
      removeEventListener("resize", read);
    };
  }, [query]);

  return [ref, m] as const;
}
