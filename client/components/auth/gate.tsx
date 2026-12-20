'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Display } from '@/features/chat/display/Display';
import { signal } from '@/features/chat/display/signal';

interface GateProps {
  sub: string;
  children: React.ReactNode;
  other: { text: string; href: string; label: string };
}

// The page in front of the app: the same display, and one form under it.
export function Gate({ sub, children, other }: GateProps) {
  useEffect(() => signal.hello(), []);

  return (
    <main className="gate">
      <div className="top">
        <Display as="h1" name="Hibiki" sub={sub} />
        <i className="groove" />
      </div>
      <div className="body">
        {children}
        <p className="mt-9 text-center text-muted-foreground">
          {other.text}{' '}
          <Link
            href={other.href}
            className="text-foreground underline underline-offset-4"
          >
            {other.label}
          </Link>
        </p>
      </div>
    </main>
  );
}
