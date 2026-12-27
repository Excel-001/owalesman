"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { clipHasSound } from "@/lib/shared";
import { Icon } from "./icons";

/** A product video. Plays silently while it is on screen and stops when it is not. */
export function Clip({ id, poster, name, sizes, eager }: { id: string; poster?: string; name: string; sizes: string; eager?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  // Set when the person presses pause, so scrolling does not start it again.
  const held = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const el = video.current!;
    held.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) el.pause();
      else if (!held.current) el.play().catch(() => {});
    }, { threshold: 0.4 });
    watch.observe(el);
    return () => { watch.disconnect(); el.pause(); };
  }, []);

  function toggle() {
    const el = video.current!;
    held.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  return (
    <div className={`clip ${started ? "on" : ""}`}>
      {poster && <Image src={poster} alt="" fill sizes={sizes} preload={eager} />}
      <video
        ref={video} src={`/videos/${id}`} aria-label={`Video of the ${name}`} muted={muted} loop playsInline preload="none"
        onPlaying={() => { setPlaying(true); setStarted(true); }} onPause={() => setPlaying(false)}
      />
      <div className="clip-buttons">
        {clipHasSound(id) && <button type="button" aria-label={muted ? "Turn sound on" : "Turn sound off"} onClick={() => setMuted(!muted)}><Icon name={muted ? "muted" : "sound"} size={19} /></button>}
        <button type="button" aria-label={playing ? `Pause video of the ${name}` : `Play video of the ${name}`} onClick={toggle}><Icon name={playing ? "pause" : "play"} size={19} /></button>
      </div>
    </div>
  );
}
