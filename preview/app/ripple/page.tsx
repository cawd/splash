import type { Metadata } from "next";
import { colorOf } from "@/content";
import { Links, PickerSlot, Title, Wordmark } from "@/dither/parts";
import { Stage } from "@/dither/stage";
import { archivo } from "@/fonts";
import s from "./page.module.css";

export const metadata: Metadata = { title: "CAWD — Ripple" };

export default function Page() {
  return (
    <Stage name="ripple" initial={colorOf("ripple")} className={`${s.page} ${archivo.className}`}>
      <div className={s.lead}>
        <Title />
        <PickerSlot />
      </div>
      <Wordmark className={s.mark} />
      <main className={s.main}>
        <Links className={s.links} />
      </main>
    </Stage>
  );
}
