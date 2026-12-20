'use client';

import { useEffect, useRef, useState } from 'react';
import { onNote, onWake, paint, step, type Note } from './signal';

interface DisplayProps {
  name: string;
  sub?: string;
  /** Replaces `sub` while the pointer is on the display. */
  hint?: string;
  onClick?: () => void;
  expanded?: boolean;
  as?: 'h1' | 'span';
}

export function Display({
  name,
  sub,
  hint,
  onClick,
  expanded,
  as: Name = 'span',
}: DisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [note, setNote] = useState<Note | null>(null);

  // Redraws only while something is moving, so an idle chat costs nothing.
  useEffect(() => {
    const canvas = canvasRef.current;
    const text = textRef.current;
    if (!canvas || !text) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;

    function draw(now: number) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const moving = step(dt);
      paint(canvas!, text!.offsetLeft + text!.offsetWidth, now);
      if (moving) {
        frame = requestAnimationFrame(draw);
      } else {
        frame = 0;
        last = 0;
      }
    }

    function start() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    const redraw = () =>
      paint(canvas, text.offsetLeft + text.offsetWidth, performance.now());
    const sizes = new ResizeObserver(redraw);
    sizes.observe(canvas);
    sizes.observe(text);

    // With reduced motion the words under the name carry the meaning alone.
    const stop = onWake(() => {
      if (!still.matches) start();
    });
    start();

    return () => {
      stop();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const stop = onNote((next) => {
      clearTimeout(timer);
      setNote(next);
      if (!next.stays) timer = setTimeout(() => setNote(null), 2400);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);

  const content = (
    <>
      <canvas ref={canvasRef} aria-hidden="true" />
      <span ref={textRef} className="txt">
        <Name className="name">{name}</Name>
        <span className="sub">
          <span role="status">
            {note && (
              <span style={{ color: `rgb(${note.colour.join(' ')})` }}>
                {note.text}
              </span>
            )}
          </span>
          {!note && sub && <span className="usual">{sub}</span>}
          {!note && hint && <span className="hint">{hint}</span>}
        </span>
      </span>
    </>
  );

  return (
    <div className="bezel">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-expanded={expanded}
          className="display"
        >
          {content}
        </button>
      ) : (
        <div className="display">{content}</div>
      )}
    </div>
  );
}
