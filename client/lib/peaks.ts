// ============================================================
// lib/peaks.ts
// The shape of a recording: how loud each of `count` equal slices is,
// from 0 to 1. Decoded in the browser from the file itself.
// ============================================================
const cache = new Map<string, Promise<number[]>>();

export function readPeaks(
  id: string,
  url: string,
  count: number
): Promise<number[]> {
  let peaks = cache.get(id);
  if (!peaks) {
    peaks = decode(url, count);
    cache.set(id, peaks);
    // A failure (offline, expired link) may work the next time.
    peaks.catch(() => cache.delete(id));
  }
  return peaks;
}

async function decode(url: string, count: number): Promise<number[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not read the recording');

  // Decoding converts to this context's rate. 8 kHz mono is plenty to draw
  // a few bars and keeps a long recording small in memory.
  const context = new OfflineAudioContext(1, 1, 8000);
  const audio = await context.decodeAudioData(await res.arrayBuffer());
  const samples = audio.getChannelData(0);
  const slice = Math.max(1, Math.floor(samples.length / count));

  const loudness = Array.from({ length: count }, (_, i) => {
    let sum = 0;
    const end = Math.min(samples.length, (i + 1) * slice);
    for (let j = i * slice; j < end; j++) sum += samples[j] * samples[j];
    return Math.sqrt(sum / slice);
  });

  const loudest = Math.max(...loudness) || 1;
  return loudness.map((value) => value / loudest);
}
