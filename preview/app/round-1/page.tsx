import type { Metadata } from "next";
import { Overview } from "@/components/overview";

export const metadata: Metadata = { title: "CAWD — Landing variations, round 1" };

export default function RoundOne() {
  return <Overview base="/round-1" />;
}
