'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Display } from '@/features/chat/display/Display';
import { signal } from '@/features/chat/display/signal';
import { Example } from './example';

interface GateProps {
  title: string;
  text: string;
  children: React.ReactNode;
  other: { text: string; href: string; label: string };
}

// The page in front of the app, made of the same parts: the display, a
// conversation in its pocket, and a form. The wave answers what you do here
// the way it answers messages inside.
export function Gate({ title, text, children, other }: GateProps) {
  useEffect(() => signal.hello(), []);

  return (
    <main className="gate">
      <header className="plate metal">
        <Display as="h1" name="Hibiki" sub="Messages that resonate" />
      </header>

      <section className="plate metal about">
        <h2>Chat with your friends, one to one or in a group.</h2>
        <p>
          Find someone by their username and start talking as soon as they
          accept. Photos, videos, recordings and files arrive the moment they
          are sent.
        </p>
        <Example />
      </section>

      <section className="plate metal enter" onInput={() => signal.tap()}>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
          {children}
          <p className="other">
            {other.text} <Link href={other.href}>{other.label}</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
