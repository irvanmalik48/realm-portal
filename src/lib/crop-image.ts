import type { Area } from "react-easy-crop";

const SIZE = 512;

/** Cuts a square out of an image and scales it down to profile picture size. */
export async function cropSquare(source: string, area: Area): Promise<File> {
  const image = new Image();
  image.src = source;
  await image.decode();

  const canvas = document.createElement("canvas");
  const size = Math.min(SIZE, Math.round(area.width));
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no 2d canvas context");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    size,
    size,
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", 0.9);
  });
  if (!blob) throw new Error("the picture could not be encoded");
  // Browsers without a WebP encoder return a PNG instead
  return new File([blob], "avatar", { type: blob.type });
}
