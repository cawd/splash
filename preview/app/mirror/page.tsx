import type { Metadata } from "next";
import { colorOf } from "@/content";
import { Links, PickerSlot, Title, Wordmark } from "@/dither/parts";
import { Stage } from "@/dither/stage";
import { archivo } from "@/fonts";
import s from "./page.module.css";

export const metadata: Metadata = { title: "CAWD — Mirror" };

export default function Page() {
  return (
    <Stage name="mirror" initial={colorOf("mirror")} className={`${s.page} ${archivo.className}`}>
      <header className={s.head}>
        <Title />
        <PickerSlot className={s.pick} />
      </header>
      <Wordmark className={s.mark} />
      <main>
        <Links className={s.links} />
      </main>
    </Stage>
  );
}
