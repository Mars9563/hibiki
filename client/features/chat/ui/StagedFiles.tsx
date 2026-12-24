'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { classifyMimeType, fileTag, formatFileSize } from '@/lib/attachments';
import { useRemoveStagedFile, useStagedFiles } from '@/store/selectors';

type Staged = { id: string; file: File; url: string | null };

// A file keeps its id while it is staged, so removing one doesn't restart
// the others. File objects carry no id of their own.
const ids = new WeakMap<File, string>();
function idOf(file: File) {
  let id = ids.get(file);
  if (!id) ids.set(file, (id = crypto.randomUUID()));
  return id;
}

// Creating object URLs is paired with revoking them, so it lives in an
// effect: with useMemo, Strict Mode's extra unmount would revoke them
// without making new ones.
function useStaged(files: File[]): Staged[] {
  const [staged, setStaged] = useState<Staged[]>([]);

  useEffect(() => {
    const next = files.map((file) => ({
      id: idOf(file),
      file,
      url:
        classifyMimeType(file.type) === 'image'
          ? URL.createObjectURL(file)
          : null,
    }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing an external resource (blob URLs) that must be revoked
    setStaged(next);
    return () => next.forEach((s) => s.url && URL.revokeObjectURL(s.url));
  }, [files]);

  return staged;
}

// Files waiting to be sent. They sit inside the message box, never in the
// conversation, where they would look as if they had been sent already.
export function StagedFiles() {
  const staged = useStaged(useStagedFiles());
  const removeFile = useRemoveStagedFile();

  if (staged.length === 0) return null;

  return (
    <ul className="waiting quiet-scroll" aria-label="Files to send">
      {staged.map(({ id, file, url }, i) => (
        <li key={id}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimize
            <img src={url} alt="" />
          ) : (
            <i className="tag">{fileTag(file.name)}</i>
          )}
          <span className="nm">
            <b title={file.name}>{file.name}</b>
            <small>{formatFileSize(file.size)}</small>
          </span>
          <button
            type="button"
            onClick={() => removeFile(i)}
            aria-label={`Remove ${file.name}`}
          >
            <X className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}
