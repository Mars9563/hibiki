'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import { signal } from '../display/signal';

// Only one recording plays at a time, across every message.
let current: HTMLMediaElement | null = null;

/**
 * Play state for an <audio> or <video>, plus the level shown on the display.
 * `peaks` is the shape of the recording (0 to 1), when it is known.
 */
export function usePlayer(
  ref: RefObject<HTMLMediaElement | null>,
  peaks?: number[] | null
) {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const media = ref.current;
    if (!media) return;

    const onPlay = () => {
      if (current && current !== media) current.pause();
      current = media;
      setPlaying(true);
    };
    const onPause = () => setPlaying(false);
    const onTime = () => setAt(media.currentTime);
    const onEnded = () => {
      media.currentTime = 0;
    };
    // Recordings made in a browser can report an infinite length.
    const onDuration = () =>
      setDuration(Number.isFinite(media.duration) ? media.duration : 0);

    media.addEventListener('play', onPlay);
    media.addEventListener('pause', onPause);
    media.addEventListener('timeupdate', onTime);
    media.addEventListener('seeked', onTime);
    media.addEventListener('ended', onEnded);
    media.addEventListener('durationchange', onDuration);
    onDuration();

    return () => {
      media.removeEventListener('play', onPlay);
      media.removeEventListener('pause', onPause);
      media.removeEventListener('timeupdate', onTime);
      media.removeEventListener('seeked', onTime);
      media.removeEventListener('ended', onEnded);
      media.removeEventListener('durationchange', onDuration);
      media.pause();
      if (current === media) current = null;
    };
  }, [ref]);

  // `timeupdate` only fires a few times a second, too coarse for the knob.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const media = ref.current;
      if (!media) return;
      setAt(media.currentTime);
      const spot = peaks
        ? peaks[
            Math.min(
              peaks.length - 1,
              Math.floor((media.currentTime / media.duration) * peaks.length)
            )
          ]
        : 0.4;
      signal.audio(spot ?? 0);
    }, 80);
    return () => {
      clearInterval(timer);
      signal.audio(0);
    };
  }, [playing, peaks, ref]);

  const toggle = useCallback(() => {
    const media = ref.current;
    if (!media) return;
    if (media.paused) {
      // Rejects when the file can't be played or the link has expired.
      media.play().catch(() => setPlaying(false));
    } else {
      media.pause();
    }
  }, [ref]);

  const seek = useCallback(
    (seconds: number) => {
      const media = ref.current;
      if (!media || !Number.isFinite(media.duration)) return;
      media.currentTime = Math.max(0, Math.min(media.duration, seconds));
      setAt(media.currentTime);
    },
    [ref]
  );

  return { playing, at, duration, toggle, seek };
}

/** Time left, or time played when the length isn't known. */
export function timeLabel(at: number, duration: number) {
  const seconds = Math.max(0, Math.round(duration ? duration - at : at));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
