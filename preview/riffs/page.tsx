import { Links, Title, Wordmark } from "@/dither/parts";
import { archivo } from "@/fonts";
import s from "@/eggs/eggs.module.css";
import type { RiffName } from "./riffs";
import r from "./riffs.module.css";
import { RiffStage } from "./stage";

export function RiffPage({ riff }: { riff: RiffName }) {
  const compact = riff === "binary";
  return (
    <RiffStage riff={riff} compact={compact} className={`${s.page} ${archivo.className}`}>
      <Wordmark className={s.mark} />
      <main className={s.main}>
        <Title />
        <Links className={compact ? r.compact : undefined} />
      </main>
    </RiffStage>
  );
}
