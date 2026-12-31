import type { Metadata } from "next";
import { EggPage } from "@/eggs/page";

export const metadata: Metadata = { title: "CAWD — Sundial" };

export default function Page() {
  return <EggPage effect="sundial" />;
}
