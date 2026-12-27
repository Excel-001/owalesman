import { isAdmin } from "@/lib/auth";
import { savePhoto } from "@/lib/photo";
import { VideoError, clipExists, frame, frames, saveClip } from "@/lib/video";

const no = (error: string, status = 400) => Response.json({ error }, { status });
const signedOut = () => no("Please sign in again.", 401);

/** The frames of a saved clip. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return signedOut();
  const id = new URL(request.url).searchParams.get("id") ?? "";
  return (await clipExists(id)) ? Response.json({ frames: await frames(id) }) : no("That video is no longer here.", 404);
}

/** A new clip. The file is the request body, so large videos go to disk and not into memory. */
export async function POST(request: Request) {
  if (!(await isAdmin())) return signedOut();
  if (!request.body) return no("Choose a video.");
  try {
    const id = await saveClip(request.body, new URL(request.url).searchParams.get("sound") === "1");
    return Response.json({ id, frames: await frames(id) });
  } catch (error) {
    if (error instanceof VideoError) return no(error.message);
    console.error(error);
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return no("This computer needs ffmpeg installed to accept videos.", 500);
    return no("That video could not be converted. Try exporting it again as MP4.", 500);
  }
}

/** Turns one frame into a product photo. */
export async function PUT(request: Request) {
  if (!(await isAdmin())) return signedOut();
  const { id, n } = await request.json().catch(() => ({}));
  const data = await frame(String(id), Number(n));
  return data ? Response.json({ url: await savePhoto(data, true, "top") }) : no("That frame is no longer here. Upload the video again.", 404);
}
