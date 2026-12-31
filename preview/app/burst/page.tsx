import type { Metadata } from "next";
import { EggPage } from "@/eggs/page";

export const metadata: Metadata = { title: "CAWD — Burst" };

export default function Page() {
  return <EggPage effect="burst" />;
}
