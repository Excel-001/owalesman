"use client";

import { useEffect } from "react";

// Turns on public/sw.js for the admin app (used in app/admin/layout.tsx): an offline page and faster loads.
// Only on the built site: while developing, a stored copy of the app would hide your changes,
// so any service worker left over from a production run on this computer is removed instead.
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/admin", updateViaCache: "none" }).catch(() => {});
    } else {
      navigator.serviceWorker.getRegistrations().then((list) => list.forEach((r) => r.unregister()));
    }
  }, []);
  return null;
}
