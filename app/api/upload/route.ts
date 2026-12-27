import { isAdmin } from "@/lib/auth";
import { savePhoto } from "@/lib/photo";

const MAX = 25 * 1024 * 1024;

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return Response.json({ error: "Choose a photo." }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "That photo is over 25 MB." }, { status: 400 });

  try {
    return Response.json({ url: await savePhoto(Buffer.from(await file.arrayBuffer()), form.get("kind") === "product") });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "That file could not be read as a photo. Use JPG, PNG or WebP." }, { status: 400 });
  }
}
