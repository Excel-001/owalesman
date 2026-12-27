"use client";

import { useSyncExternalStore } from "react";
import type { CartLine } from "@/lib/shared";

// The bag and wishlist live in the visitor's browser. Prices are checked again on the server at checkout.

function store<T>(key: string) {
  const empty: T[] = [];
  let value: T[] | null = null;
  const listeners = new Set<() => void>();
  const read = (): T[] => {
    if (value) return value;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      value = Array.isArray(saved) ? saved : [];
    } catch {
      value = [];
    }
    return value;
  };
  const emit = () => listeners.forEach((l) => l());
  return {
    read,
    set(next: T[]) {
      value = next;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private browsing: kept for this visit only */ }
      emit();
    },
    use: () =>
      useSyncExternalStore(
        (listener) => {
          const onStorage = (e: StorageEvent) => { if (e.key === key) { value = null; emit(); } };
          listeners.add(listener);
          window.addEventListener("storage", onStorage);
          return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
        },
        read,
        () => empty,
      ),
  };
}

const bag = store<CartLine>("bag");
const wishes = store<number>("wishlist");

export const useBag = bag.use;
export const useWishes = wishes.use;

const identity = (l: CartLine) => JSON.stringify([l.id, l.size, l.measurements, l.note]);

export function addToBag(line: CartLine) {
  const lines = bag.read();
  const i = lines.findIndex((l) => identity(l) === identity(line));
  bag.set(i < 0 ? [...lines, line] : lines.map((l, n) => (n === i ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l)));
}
export const setQty = (index: number, qty: number) => bag.set(bag.read().map((l, i) => (i === index ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l)));
export const removeLine = (index: number) => bag.set(bag.read().filter((_, i) => i !== index));
export const clearBag = () => bag.set([]);
export const toggleWish = (id: number) => wishes.set(wishes.read().includes(id) ? wishes.read().filter((n) => n !== id) : [...wishes.read(), id]);
