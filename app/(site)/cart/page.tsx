import type { Metadata } from "next";
import { CartView } from "@/components/checkout";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };
export default function Cart() {
  return <div className="wrap"><h1 className="plain-title">Your bag</h1><CartView /></div>;
}
