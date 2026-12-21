'use client';

import { useEffect } from 'react';
import { Display } from '../display/Display';
import { signal } from '../display/signal';
import { Mark, Plates } from './Plates';

// The app before anything is in it, so nothing moves when the chats arrive.
export function LoadingScreen() {
  useEffect(() => {
    signal.hello();
    const again = setInterval(signal.hello, 1600);
    return () => clearInterval(again);
  }, []);

  return (
    <main className="shell in-room h-dvh" aria-busy="true">
      <Plates />
      <Mark />
      <header className="head" role="status">
        <Display name="One moment" sub="Loading your chats" />
      </header>
    </main>
  );
}
