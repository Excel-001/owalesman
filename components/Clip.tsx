"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { clipHasSound } from "@/lib/shared";
import { Icon } from "./icons";

// Only one video plays at a time. Several at once split a phone's connection and every one of them stutters.
type Entry = { el: HTMLVideoElement; ratio: number; held: boolean };
const clips = new Set<Entry>();
let chosen: Entry | null = null; // the one the person pressed play on
let theatre = false; // the full-screen player is open

function pick() {
  let best: Entry | null = chosen && chosen.ratio > 0 ? chosen : null;
  if (!best) for (const c of clips) if (c.ratio >= 0.4 && !c.held && (!best || c.ratio > best.ratio + 0.05)) best = c;
  if (theatre) best = null;
  for (const c of clips) if (c !== best && !c.el.paused) c.el.pause();
  if (best?.el.paused) best.el.play().catch(() => {});
}

/** A product video. Plays silently while it is the most visible one on screen and stops when it is not. */
export function Clip({ id, poster, name, sizes, eager }: { id: string; poster?: string; name: string; sizes: string; eager?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const entry = useRef<Entry | null>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const el = video.current!;
    // Set when the person presses pause, so scrolling does not start it again.
    const me: Entry = { el, ratio: 0, held: window.matchMedia("(prefers-reduced-motion: reduce)").matches };
    entry.current = me;
    clips.add(me);
    const watch = new IntersectionObserver(([e]) => {
      me.ratio = e.isIntersecting ? e.intersectionRatio : 0;
      if (chosen === me && !me.ratio) chosen = null;
      pick();
    }, { threshold: [0, 0.4, 0.6, 0.8, 1] });
    watch.observe(el);
    return () => {
      watch.disconnect();
      clips.delete(me);
      if (chosen === me) chosen = null;
      el.pause();
    };
  }, []);

  function toggle() {
    const me = entry.current!;
    if (me.el.paused) {
      me.held = false;
      chosen = me;
    } else {
      me.held = true;
      if (chosen === me) chosen = null;
      me.el.pause();
    }
    pick();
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

/**
 * A "Watch the video" button that opens the product's video full screen, from the start, with sound when the clip has it.
 * Pressing play is a clear choice, so sound is allowed here, unlike the silent clips that play by themselves.
 */
export function WatchVideo({ id, poster, name, compact }: { id: string; poster?: string; name: string; compact?: boolean }) {
  const box = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    theatre = true;
    pick();
    setOpen(true);
    box.current?.showModal();
  }

  function closed() {
    theatre = false;
    pick();
    setOpen(false);
    const el = video.current;
    if (el) { el.pause(); el.currentTime = 0; }
  }

  return (
    <>
      <button type="button" className={compact ? "watch-pill" : "watch"} onClick={show} aria-haspopup="dialog">
        {!compact && <span className="watch-shot">{poster && <Image src={poster} alt="" fill sizes="64px" />}<Icon name="play" size={18} fill /></span>}
        {compact && <Icon name="play" size={15} fill />}
        <span>{compact ? "Watch video" : <><b>Watch the video</b><small>See the {name} in motion</small></>}</span>
      </button>
      <dialog ref={box} className="theatre" aria-label={`Video of the ${name}`} onClose={closed} onClick={(e) => e.target === e.currentTarget && box.current?.close()}>
        {open && (
          <video
            ref={video} src={`/videos/${id}`} poster={poster} controls autoPlay playsInline loop muted={!clipHasSound(id)}
            controlsList="nodownload noplaybackrate" disablePictureInPicture
          />
        )}
        <button type="button" className="icon-btn" aria-label="Close video" onClick={() => box.current?.close()}><Icon name="close" /></button>
      </dialog>
    </>
  );
}
