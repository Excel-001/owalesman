import type { Metadata } from "next";
import { Wishlist } from "@/components/cards";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export default function WishlistPage() {
  return <div className="wrap"><h1 className="plain-title">Wishlist</h1><Wishlist /></div>;
}
