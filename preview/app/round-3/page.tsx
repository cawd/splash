import type { Metadata } from "next";
import { Overview } from "@/components/overview";

export const metadata: Metadata = { title: "CAWD — Landing variations, round 3" };

export default function RoundThree() {
  return <Overview base="/round-3" />;
}
