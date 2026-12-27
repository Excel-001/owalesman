import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap empty tall">
      <h1>We could not find that page</h1>
      <p>It may have moved, or the piece may no longer be available.</p>
      <Link href="/shop" className="btn">Go to the shop</Link>
    </main>
  );
}
