// ============================================================
// lib/thumbnail.ts
// Makes the small version of a picture before it is sent, so a chat
// doesn't download full photos to show them a few centimetres wide.
// The full picture is only loaded when it is opened.
// ============================================================

// Longest side. The widest picture in a message is about 420px across,
// and this keeps it sharp on high-density screens too.
const MAX_SIDE = 720;
const QUALITY = 0.75;

// The server refuses anything larger (MAX_THUMBNAIL_SIZE).
const MAX_BYTES = 200 * 1024;

function encode(
  canvas: HTMLCanvasElement,
  type: 'image/webp' | 'image/jpeg'
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

// Resolves to null when there is nothing worth sending: the file isn't a
// picture this browser can read, or the small version isn't smaller. The
// chat then shows the file itself.
export async function makeThumbnail(file: File): Promise<Blob | null> {
  if (!file.type.startsWith('image/')) return null;

  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(
      1,
      MAX_SIDE / Math.max(picture.width, picture.height)
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));

    const context = canvas.getContext('2d');
    if (!context) return null;
    context.imageSmoothingQuality = 'high';
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();

    let blob = await encode(canvas, 'image/webp');
    if (blob?.type !== 'image/webp') {
      // Safari can't write WebP and answers with a PNG. JPEG has no
      // transparency, so put white behind the picture instead of black.
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode(canvas, 'image/jpeg');
    }

    return blob && blob.size < file.size && blob.size <= MAX_BYTES
      ? blob
      : null;
  } catch {
    return null;
  }
}
