import type { Metadata } from "next";
import { Overview } from "@/components/overview";

export const metadata: Metadata = { title: "CAWD — Landing variations, round 2" };

export default function RoundTwo() {
  return <Overview base="/round-2" />;
}
