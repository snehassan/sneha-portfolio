/** Runs in the browser only (uses canvas). */
/** Shrink an image in the browser: max 1600px wide, photos as JPEG. GIFs and small PNGs stay as they are. */
export async function shrink(file: File): Promise<{ data: string; type: string; kb: number }> {
  const toBase64 = (b: Blob) =>
    new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(",")[1] || "");
      r.onerror = () => rej(new Error("Couldn't read that file."));
      r.readAsDataURL(b);
    });
  const keep = file.type === "image/gif" || (file.type === "image/png" && file.size < 600 * 1024);
  if (keep) return { data: await toBase64(file), type: file.type, kb: Math.round(file.size / 1024) };

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("That file isn't an image the browser can open."));
      i.src = url;
    });
    const scale = Math.min(1, 1600 / img.naturalWidth);
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn't process the image.");
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.85));
    if (!blob) throw new Error("Couldn't compress the image.");
    return { data: await toBase64(blob), type: "image/jpeg", kb: Math.round(blob.size / 1024) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
