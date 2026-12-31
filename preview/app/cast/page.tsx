import type { Metadata } from "next";
import { colorOf } from "@/content";
import { Links, PickerSlot, Title, Wordmark } from "@/dither/parts";
import { Stage } from "@/dither/stage";
import { archivo } from "@/fonts";
import s from "./page.module.css";

export const metadata: Metadata = { title: "CAWD — Cast" };

export default function Page() {
  return (
    <Stage name="cast" initial={colorOf("cast")} className={`${s.page} ${archivo.className}`}>
      <Wordmark className={s.mark} />
      <main className={s.main}>
        <div className={s.lead}>
          <Title />
          <PickerSlot />
        </div>
        <Links className={s.links} />
      </main>
    </Stage>
  );
}
