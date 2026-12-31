import type { Metadata } from "next";
import { EggPage } from "@/eggs/page";

export const metadata: Metadata = { title: "CAWD — Tumble" };

export default function Page() {
  return <EggPage effect="tumble" />;
}
