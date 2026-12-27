"use client";

import { useState } from "react";
import { CLIP_MB, CLIP_SECONDS, clipHasSound } from "@/lib/shared";
import { ImageField } from "./admin";
import { FieldError, useFormState } from "./form";

type Frame = { n: number; src: string };

/** Sends the file with a progress report, which fetch cannot do. */
function send(file: File, sound: boolean, onProgress: (percent: number) => void) {
  return new Promise<{ id: string; frames: Frame[] }>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `/api/video${sound ? "?sound=1" : ""}`);
    request.setRequestHeader("Content-Type", "application/octet-stream");
    request.upload.onprogress = (e) => onProgress(Math.round((e.loaded / e.total) * 100));
    request.onerror = () => reject(new Error("The upload was cut off. Check your connection and try again."));
    request.onload = () => {
      try {
        const result = JSON.parse(request.responseText);
        if (request.status === 200) resolve(result);
        else reject(new Error(result.error));
      } catch {
        reject(new Error("The upload failed. Please try again."));
      }
    };
    request.send(file);
  });
}

/** The product's video and photos. Tapping a frame of the video adds it to the photos. */
export function ProductMedia({ images: savedImages, video: savedVideo }: { images: string[]; video: string }) {
  const photos = useState(savedImages);
  const [images, setImages] = photos;
  const [video, setVideo] = useState(savedVideo);
  const [frames, setFrames] = useState<Frame[]>([]);
  // Which photo came from which frame, so a second tap takes it out again.
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [sound, setSound] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [working, setWorking] = useState<number | "frames" | null>(null);
  const [error, setError] = useState("");
  const { pending } = useFormState();
  const busy = progress !== null;

  async function add(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > CLIP_MB * 1024 * 1024) return setError(`That video is ${Math.round(file.size / 1024 / 1024)} MB. The limit is ${CLIP_MB} MB. Trim it, or export it at 1080p.`);
    setProgress(0);
    try {
      const result = await send(file, sound, setProgress);
      setVideo(result.id);
      setFrames(result.frames);
      setPicked({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed. Please try again.");
    }
    setProgress(null);
  }

  async function call<T>(work: number | "frames", request: () => Promise<Response>): Promise<T | null> {
    setError("");
    setWorking(work);
    try {
      const response = await request();
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      return result;
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Please try again.");
      return null;
    } finally {
      setWorking(null);
    }
  }

  async function showFrames() {
    const result = await call<{ frames: Frame[] }>("frames", () => fetch(`/api/video?id=${video}`));
    if (result) setFrames(result.frames);
  }

  async function pick(n: number) {
    const old = picked[n];
    if (old && images.includes(old)) return setImages(images.filter((src) => src !== old));
    const result = await call<{ url: string }>(n, () => fetch("/api/video", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: video, n }) }));
    if (!result) return;
    setPicked((now) => ({ ...now, [n]: result.url }));
    setImages((now) => [...now, result.url]);
  }

  return (
    <>
      <section className="box">
        <div className="field">
          <label>Video</label>
          <input type="hidden" name="video" value={video} />
          {video && !busy && (
            <div className="clip-now">
              <video key={video} src={`/videos/${video}`} controls muted playsInline preload="metadata" aria-label="Product video" />
              <div>
                <span>{clipHasSound(video) ? "Plays with a sound button" : "No sound"}</span>
                <button type="button" className="tiny bad" onClick={() => { setVideo(""); setFrames([]); }}>Remove video</button>
              </div>
            </div>
          )}
          {!busy && <label className="check"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /><span>Keep the sound<small>Tick this before choosing the video. Leave it off if there is music in it.</small></span></label>}
          <label className={`drop-video ${busy ? "busy" : ""}`}>
            {!busy ? (video ? "Choose a different video" : "Choose a video") : progress < 100 ? `Uploading ${progress}%` : "Preparing the video. This can take a minute…"}
            {busy && <progress max={100} value={progress < 100 ? progress : undefined} aria-label="Video upload" />}
            <input className="sr" type="file" accept="video/*" disabled={busy || pending} onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <small>The same clip you post on Instagram, from your phone. Up to {CLIP_SECONDS} seconds and {CLIP_MB} MB.</small>
          {error && <small className="error" role="alert">{error}</small>}
          <FieldError name="video" />
        </div>
        {video && !busy && (frames.length ? (
          <fieldset className="field">
            <legend>Tap the best picture</legend>
            <div className="frames">
              {frames.map((f) => {
                const on = Boolean(picked[f.n] && images.includes(picked[f.n]));
                return (
                  <button key={f.n} type="button" aria-pressed={on} aria-label={`Frame ${f.n + 1}`} disabled={working !== null || pending} onClick={() => pick(f.n)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.src} alt="" />{(on || working === f.n) && <span>{on ? "Added" : "Adding…"}</span>}
                  </button>
                );
              })}
            </div>
            <small>It becomes a product photo below. You can pick more than one.</small>
          </fieldset>
        ) : <button type="button" className="tiny left" disabled={working !== null} onClick={showFrames}>{working === "frames" ? "Loading…" : "Pick a photo from the video"}</button>)}
      </section>
      <section className="box"><ImageField name="images" label="Photos" product multiple state={photos} help="The first photo is the main one. It shows in the shop, on Google and on WhatsApp. Photos are cropped to a 4:5 portrait shape." /></section>
    </>
  );
}
