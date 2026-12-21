import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

const COLOURS = [
  '#96593f',
  '#4d6b4f',
  '#6a4d63',
  '#3c5f86',
  '#866518',
  '#a3322f',
  '#1f5f63',
];

function colourFor(key: string) {
  let sum = 0;
  for (const char of key) sum = (sum * 31 + char.charCodeAt(0)) >>> 0;
  return COLOURS[sum % COLOURS.length];
}

interface FaceProps {
  name: string;
  url?: string | null;
  /** Any CSS length. Defaults to the size set by the surrounding styles. */
  size?: string;
  className?: string;
}

// A small round screen with a picture, or the first letter of the name on a colour that stays
// the same for that name. Decorative: the name is always written beside it.
export function Face({ name, url, size, className }: FaceProps) {
  return (
    <span aria-hidden="true" className={cn('port', className)}>
      <Avatar
        className="face size-(--size)"
        style={
          {
            '--c': colourFor(name),
            ...(size ? { '--size': size } : {}),
          } as React.CSSProperties
        }
      >
        <AvatarImage src={url || undefined} alt="" />
        <AvatarFallback>{[...name][0]?.toUpperCase()}</AvatarFallback>
      </Avatar>
    </span>
  );
}
