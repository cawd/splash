import type { Metadata } from "next";
import { EggPage } from "@/eggs/page";

export const metadata: Metadata = { title: "CAWD — Tug" };

export default function Page() {
  return <EggPage effect="tug" />;
}
