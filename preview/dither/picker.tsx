"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { luminance, normalize } from "./color";
import s from "./stage.module.css";

const PRESETS: [string, string][] = [
  ["#ee5c43", "Vermilion"],
  ["#f4c430", "Marigold"],
  ["#2e9e6b", "Jade"],
  ["#7cc4e8", "Sky"],
  ["#3550e8", "Cobalt"],
  ["#f3b6cf", "Blossom"],
  ["#1c1b22", "Ink"],
];

export function Picker({ color, initial, onChange }: { color: string; initial: string; onChange: (c: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [up, setUp] = useState(false);
  const [left, setLeft] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const presets = PRESETS.some(([c]) => c === initial) ? PRESETS : [[initial, "Default"] as [string, string], ...PRESETS.slice(0, 5)];
  const current = presets.find(([c]) => c === color);
  const custom = !current;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current!.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Keep Escape from also leaving the page.
      e.stopPropagation();
      setOpen(false);
      ref.current!.querySelector("button")!.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toggle = () => {
    const r = ref.current!.getBoundingClientRect();
    setUp(r.bottom + 220 > innerHeight);
    setLeft(r.left + 280 < innerWidth);
    setDraft(null);
    setOpen(!open);
  };

  return (
    <div ref={ref} className={s.picker}>
      <button type="button" className={s.trigger} aria-expanded={open} aria-haspopup="dialog" aria-label="Choose main color" onClick={toggle}>
        <span className={s.chip} aria-hidden="true" />
        Color
        <span className={s.value}>{color.slice(1)}</span>
      </button>
      {open && (
        <div className={s.panel} role="dialog" aria-label="Main color" data-up={up || undefined} data-left={left || undefined}>
          <div className={s.head}>
            Main color <span>{current?.[1] ?? "Custom"}</span>
          </div>
          <div className={s.swatches}>
            {presets.map(([c, label]) => (
              <button
                key={c}
                type="button"
                className={s.swatch}
                style={{ background: c, "--swatch-ink": luminance(c) > 0.18 ? "#000" : "#fff" } as CSSProperties}
                aria-label={label}
                title={label}
                aria-pressed={c === color}
                onClick={() => {
                  setDraft(null);
                  onChange(c);
                }}
              />
            ))}
          </div>
          <div className={s.rule} />
          <div className={s.custom}>
            <label className={s.well} data-on={custom || undefined} title="Pick any color">
              <input type="color" value={color} aria-label="Custom color" onChange={(e) => {
                setDraft(null);
                onChange(e.target.value);
              }} />
            </label>
            <input
              className={s.hex}
              aria-label="Hex color"
              spellCheck={false}
              maxLength={7}
              value={draft ?? color}
              onChange={(e) => {
                setDraft(e.target.value);
                const v = e.target.value.replace("#", "");
                if (v.length === 6 && normalize(v)) onChange(normalize(v));
              }}
              onBlur={() => {
                const v = normalize(draft);
                if (v) onChange(v);
                setDraft(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
            <button type="button" className={s.reset} disabled={color === initial} onClick={() => {
              setDraft(null);
              onChange(null);
            }}>
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
