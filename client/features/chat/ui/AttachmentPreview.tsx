'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  classifyMimeType,
  fileTag,
  formatFileSize,
  MAX_FILES_PER_MESSAGE,
} from '@/lib/attachments';
import type { Attachment } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useRemoveStagedFile, useStagedFiles } from '@/store/selectors';
import { Attachments, isWide } from '../messages';
import { useAttachmentPicker } from './useAttachmentPicker';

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
function useStagedAttachments(files: File[]): Attachment[] {
  const [staged, setStaged] = useState<Attachment[]>([]);

  useEffect(() => {
    const next = files.map((file) => ({
      id: idOf(file),
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
      attachmentType: classifyMimeType(file.type),
      url: URL.createObjectURL(file),
    }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing an external resource (blob URLs) that must be revoked
    setStaged(next);
    return () => next.forEach((a) => URL.revokeObjectURL(a.url));
  }, [files]);

  return staged;
}

// Shows the files exactly as they will look once sent.
export function AttachmentPreview() {
  const files = useStagedFiles();
  const removeFile = useRemoveStagedFile();
  const staged = useStagedAttachments(files);
  const { open: openFilePicker, input: fileInput } = useAttachmentPicker();

  return (
    <div className="log quiet-scroll">
      {fileInput}
      <div className="thread">
        <div className="grp mine">
          <div className={cn('msg has', isWide(staged) && 'wide')}>
            <Attachments attachments={staged} />
          </div>
        </div>

        <ul className="rows ml-auto w-full max-w-md">
          {files.map((file, i) => (
            <li key={idOf(file)} className="flex items-center gap-4 py-2.5">
              <i className="tag">{fileTag(file.name)}</i>
              <span className="nm">
                <b title={file.name}>{file.name}</b>
                <small>{formatFileSize(file.size)}</small>
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => removeFile(i)}
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>

        {files.length < MAX_FILES_PER_MESSAGE && (
          <div className="flex justify-end pb-1">
            <Button variant="outline" onClick={openFilePicker}>
              Add more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
