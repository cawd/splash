import type { Metadata } from "next";
import { RiffPage } from "@/riffs/page";

export const metadata: Metadata = { title: "CAWD — Code" };

export default function Page() {
  return <RiffPage riff="code" />;
}
