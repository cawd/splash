import type { Metadata } from "next";
import { Overview } from "@/components/overview";

export const metadata: Metadata = { title: "CAWD — Landing variations" };

export default function Home() {
  return <Overview />;
}
