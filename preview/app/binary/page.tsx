import type { Metadata } from "next";
import { RiffPage } from "@/riffs/page";

export const metadata: Metadata = { title: "CAWD — Binary" };

export default function Page() {
  return <RiffPage riff="binary" />;
}
