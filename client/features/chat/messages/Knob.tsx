'use client';

import { useRef } from 'react';
import { Pause, Play } from 'lucide-react';

interface KnobProps {
  name: string;
  playing: boolean;
  at: number;
  duration: number;
  onToggle: () => void;
  onSeek: (seconds: number) => void;
}

// How far to drag, in pixels, to go from the start to the end.
const FULL_TURN = 160;

// Click to play. Drag it (up or right is forward) or use the arrow keys to
// move through the recording; the arc around it is the position.
export function Knob({
  name,
  playing,
  at,
  duration,
  onToggle,
  onSeek,
}: KnobProps) {
  const grab = useRef<{ x: number; y: number; at: number } | null>(null);
  const dragged = useRef(false);
  const nudge = Math.max(2, duration / 20);

  return (
    <button
      type="button"
      className="knob"
      style={
        {
          '--turn': `${duration ? (at / duration) * 270 : 0}deg`,
        } as React.CSSProperties
      }
      aria-label={`${playing ? 'Pause' : 'Play'} ${name}. Drag or use the arrow keys to move through it`}
      onPointerDown={(e) => {
        grab.current = { x: e.clientX, y: e.clientY, at };
        dragged.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const from = grab.current;
        if (!from) return;
        const moved = e.clientX - from.x - (e.clientY - from.y);
        if (Math.abs(moved) > 4) dragged.current = true;
        if (dragged.current) onSeek(from.at + (moved / FULL_TURN) * duration);
      }}
      onPointerUp={() => (grab.current = null)}
      onPointerCancel={() => (grab.current = null)}
      onClick={(e) => {
        e.stopPropagation();
        // A drag ends in a click too; only a still one means play or pause.
        if (dragged.current) dragged.current = false;
        else onToggle();
      }}
      onKeyDown={(e) => {
        const way = {
          ArrowRight: 1,
          ArrowUp: 1,
          ArrowLeft: -1,
          ArrowDown: -1,
        }[e.key];
        if (!way) return;
        e.preventDefault();
        onSeek(at + way * nudge);
      }}
    >
      <i className="ring" />
      <i className="cap" />
      {playing ? (
        <Pause className="size-4" fill="currentColor" strokeWidth={0} />
      ) : (
        <Play className="size-4" fill="currentColor" />
      )}
    </button>
  );
}
