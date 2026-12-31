import type { Metadata } from "next";
import { Overview } from "@/components/overview";

export const metadata: Metadata = { title: "CAWD — Easter eggs" };

export default function Home() {
  return <Overview />;
}
