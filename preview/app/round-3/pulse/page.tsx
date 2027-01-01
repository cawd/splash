import type { Metadata } from "next";
import { EggPage } from "@/eggs/page";

export const metadata: Metadata = { title: "CAWD — Pulse" };

export default function Page() {
  return <EggPage effect="pulse" />;
}
