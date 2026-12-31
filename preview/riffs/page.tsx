import { Links, Title, Wordmark } from "@/dither/parts";
import { archivo } from "@/fonts";
import s from "@/eggs/eggs.module.css";
import type { RiffName } from "./riffs";
import { RiffStage } from "./stage";

export function RiffPage({ riff }: { riff: RiffName }) {
  return (
    <RiffStage riff={riff} className={`${s.page} ${archivo.className}`}>
      <Wordmark className={s.mark} />
      <main className={s.main}>
        <Title />
        <Links />
      </main>
    </RiffStage>
  );
}
