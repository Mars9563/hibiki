'use client';

import { useEffect, useRef, useState } from 'react';
import { readPeaks } from '@/lib/peaks';
import type { Attachment } from '@/lib/types';
import { Knob } from './Knob';
import type { AttachmentGroupProps } from './types';
import { timeLabel, usePlayer } from './usePlayer';

const BARS = 34;
// Small recordings show their shape straight away. A larger one is only
// downloaded for it once someone plays it.
const EAGER_SIZE = 2 * 1024 * 1024;

function Recording({ file }: { file: Attachment }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const { playing, at, duration, toggle, seek } = usePlayer(ref, peaks);
  const wantsPeaks = !peaks && (playing || file.fileSize <= EAGER_SIZE);

  useEffect(() => {
    if (!wantsPeaks) return;
    let gone = false;
    readPeaks(file.id, file.url, BARS)
      .then((next) => !gone && setPeaks(next))
      .catch(() => {}); // the even bars stay, and it still plays
    return () => {
      gone = true;
    };
  }, [wantsPeaks, file.id, file.url]);

  const played = duration ? Math.round((at / duration) * BARS) : 0;

  return (
    <div className="audio">
      <audio ref={ref} src={file.url} preload="metadata" />
      <Knob
        name={file.fileName}
        playing={playing}
        at={at}
        duration={duration}
        onToggle={toggle}
        onSeek={seek}
      />
      <div className="tape">
        <small title={file.fileName}>{file.fileName}</small>
        <div
          className="bars"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            seek(((e.clientX - box.left) / box.width) * duration);
          }}
        >
          {Array.from({ length: BARS }, (_, i) => (
            <i
              key={i}
              className={i < played ? 'on' : undefined}
              style={{ height: `${peaks ? 14 + peaks[i] * 86 : 22}%` }}
            />
          ))}
        </div>
      </div>
      <span className="left">{timeLabel(at, duration)}</span>
    </div>
  );
}

export function AudioContent({ attachments }: AttachmentGroupProps) {
  return attachments.map((file) => <Recording key={file.id} file={file} />);
}
