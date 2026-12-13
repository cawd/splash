"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./review.module.css";

export default function Preview() {
  const [width, setWidth] = useState(390);
  const [height, setHeight] = useState(844);
  const [bounds, setBounds] = useState({ width: 390, height: 844 });
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBounds(entry.contentRect));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  const scale = Math.min(1, bounds.width / width, bounds.height / height);

  return (
    <main className={styles.review}>
      <div className={styles.toolbar}>
        <h1>CAWD</h1>
        <label>
          Width
          <input
            type="range"
            min="320"
            max="1920"
            value={width}
            onChange={(e) => setWidth(e.target.valueAsNumber)}
          />
          <output>{width}px</output>
        </label>
        <label>
          Height
          <input
            type="range"
            min="320"
            max="1200"
            value={height}
            onChange={(e) => setHeight(e.target.valueAsNumber)}
          />
          <output>{height}px</output>
        </label>
      </div>
      <div className={styles.stage} ref={stage}>
        <iframe
          title="CAWD homepage"
          src="/"
          width={width}
          height={height}
          style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
        />
      </div>
    </main>
  );
}
