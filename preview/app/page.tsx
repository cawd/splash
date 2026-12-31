import type { Metadata } from "next";
import { Overview } from "@/components/overview";

export const metadata: Metadata = { title: "CAWD — Hover effects" };

export default function Home() {
  return <Overview />;
}
