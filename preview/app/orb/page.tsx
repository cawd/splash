import type { Metadata } from "next";
import { colorOf } from "@/content";
import { Links, PickerSlot, Title, Wordmark } from "@/dither/parts";
import { Stage } from "@/dither/stage";
import { archivo } from "@/fonts";
import s from "./page.module.css";

export const metadata: Metadata = { title: "CAWD — Orb" };

export default function Page() {
  return (
    <Stage name="orb" initial={colorOf("orb")} className={`${s.page} ${archivo.className}`}>
      <main className={s.main}>
        <div className={s.lead}>
          <Title className={s.title} />
          <PickerSlot />
        </div>
        <Links />
      </main>
      <div className={s.art}>
        <div className={s.orb} data-box="orb" />
        <Wordmark className={s.mark} />
      </div>
    </Stage>
  );
}
