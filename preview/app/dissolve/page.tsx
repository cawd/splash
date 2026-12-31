import type { Metadata } from "next";
import { colorOf } from "@/content";
import { Links, PickerSlot, Title, Wordmark } from "@/dither/parts";
import { Stage } from "@/dither/stage";
import { archivo } from "@/fonts";
import s from "./page.module.css";

export const metadata: Metadata = { title: "CAWD — Dissolve" };

export default function Page() {
  return (
    <Stage name="dissolve" initial={colorOf("dissolve")} className={`${s.page} ${archivo.className}`}>
      <main className={s.main}>
        <Title />
        <div className={s.side}>
          <Links />
          <PickerSlot className={s.pick} />
        </div>
      </main>
      <Wordmark className={s.mark} />
    </Stage>
  );
}
