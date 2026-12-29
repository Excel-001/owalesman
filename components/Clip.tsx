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

/**
 * A "Watch the video" button that opens the product's video full screen, from the start, with sound when the clip has it.
 * Pressing play is a clear choice, so sound is allowed here, unlike the silent clips that play by themselves.
 */
export function WatchVideo({ id, poster, name, compact }: { id: string; poster?: string; name: string; compact?: boolean }) {
  const box = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    setOpen(true);
    box.current?.showModal();
  }

  function closed() {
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
