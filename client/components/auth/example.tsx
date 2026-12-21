'use client';

import { useEffect } from 'react';
import { Face } from '@/components/face';
import { signal } from '@/features/chat/display/signal';
import { cn } from '@/lib/utils';

// When each message appears, in milliseconds after the page opens.
const LINES = [
  { mine: false, at: 900, text: 'Got the tickets. The train is at 7:40.' },
  { mine: true, at: 2500, text: 'I booked us the window seats.' },
  { mine: false, at: 4300, text: '朝ごはんは私に任せて。', lang: 'ja' },
];

// A short conversation that plays once, so a visitor sees what the app does.
// The wave moves with it: green for a message coming in, orange then green
// for one going out.
export function Example() {
  useEffect(() => {
    const timers = LINES.flatMap(({ mine, at }) =>
      mine
        ? [
            setTimeout(() => signal.sending('example', ''), at),
            setTimeout(() => signal.sent('example', ''), at + 700),
          ]
        : [setTimeout(() => signal.received(''), at)]
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <figure className="pocket example" aria-label="An example conversation">
      <div className="thread">
        {LINES.map(({ mine, at, text, lang }) => (
          <div
            key={at}
            className={cn('grp', mine ? 'mine' : 'faced')}
            style={{ animationDelay: `${at}ms` }}
          >
            {!mine && (
              <span className="by">
                <Face name="Aiko" />
              </span>
            )}
            <div className="msg first">
              <i className="tail" aria-hidden="true">
                <i />
              </i>
              <p lang={lang}>{text}</p>
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
