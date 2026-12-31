import type { Metadata } from "next";
import { colorOf } from "@/content";
import { Links, PickerSlot, Title } from "@/dither/parts";
import { Stage } from "@/dither/stage";
import { archivo } from "@/fonts";
import s from "./page.module.css";

export const metadata: Metadata = { title: "CAWD — Cutout" };

export default function Page() {
  return (
    <Stage name="cutout" initial={colorOf("cutout")} className={`${s.page} ${archivo.className}`}>
      <main className={s.main}>
        <Title className={s.title} boxed />
        <div className={s.foot}>
          <Links className={s.links} />
          <PickerSlot className={s.pick} />
        </div>
      </main>
      <div className={s.panel} data-box="panel" role="img" aria-label="CAWD" />
    </Stage>
  );
}
