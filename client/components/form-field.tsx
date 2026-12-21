import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface FormFieldProps extends React.ComponentProps<'input'> {
  label: string;
  error?: string;
  /** What to know before filling it in. An error takes its place. */
  hint?: string;
}

export function FormField({
  label,
  error,
  hint,
  ...input
}: FormFieldProps) {
  const id = useId();
  const note = error || hint;

  return (
    <div className="grid content-start gap-2">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <Input
        id={id}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
        {...input}
      />
      {note && (
        <p
          id={`${id}-note`}
          className={cn(
            'text-sm',
            error ? 'text-destructive' : 'text-muted-foreground'
          )}
        >
          {note}
        </p>
      )}
    </div>
  );
}
