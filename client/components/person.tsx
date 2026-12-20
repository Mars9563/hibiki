import { Loader2 } from 'lucide-react';
import { Face } from '@/components/face';

interface PersonProps {
  name: string;
  /** Shown in place of the name, e.g. "You". The picture keeps the name. */
  label?: string;
  detail?: string;
  url?: string | null;
  children?: React.ReactNode;
}

// One line of a list of people: picture, name, and whatever can be done.
export function Person({ name, label, detail, url, children }: PersonProps) {
  return (
    <div className="person">
      <Face name={name} url={url} />
      <span className="nm">
        <b>{label ?? name}</b>
        {detail && <small>{detail}</small>}
      </span>
      {children}
    </div>
  );
}

export function EmptyNote({
  busy = false,
  children,
}: {
  busy?: boolean;
  children: React.ReactNode;
}) {
  return (
    <p className="flex items-center justify-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
      {busy && <Loader2 className="size-4 animate-spin" />}
      {children}
    </p>
  );
}
