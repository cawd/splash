import { Links, Title, Wordmark } from "@/dither/parts";
import { archivo } from "@/fonts";
import type { EffectName } from "./effects";
import s from "./eggs.module.css";
import { EggStage } from "./stage";

export function EggPage({ effect }: { effect: EffectName }) {
  return (
    <EggStage effect={effect} className={`${s.page} ${archivo.className}`}>
      <Wordmark className={s.mark} />
      <main className={s.main}>
        <Title />
        <Links />
      </main>
    </EggStage>
  );
}
