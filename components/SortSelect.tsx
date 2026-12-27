"use client";

import { useRouter, useSearchParams } from "next/navigation";

export function SortSelect() {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <label>Sort by
      <select value={params.get("sort") ?? ""} onChange={(e) => {
        const next = new URLSearchParams(params);
        if (e.target.value) next.set("sort", e.target.value); else next.delete("sort");
        router.push(`/shop?${next}`, { scroll: false });
      }}>
        <option value="">Featured</option>
        <option value="newest">Newest</option>
        <option value="price-asc">Price, low to high</option>
        <option value="price-desc">Price, high to low</option>
        <option value="name">Name, A to Z</option>
      </select>
    </label>
  );
}
