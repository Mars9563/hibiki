'use client';

import { formatFileSize } from '@/lib/attachments';
import type { Attachment } from '@/lib/types';
import { GenericFileCard } from './GenericFileCard';
import type { AttachmentGroupProps } from './types';
import { usePdfThumbnail } from './usePdfThumbnail';

function PdfCard({ file }: { file: Attachment }) {
  const thumb = usePdfThumbnail(file.url);

  // If page 1 can't be rendered (corrupt / CORS / non-pdf bytes),
  // degrade to the same row every other file gets.
  if (thumb.status === 'error') {
    return <GenericFileCard attachments={[file]} />;
  }

  return (
    <a className="pdf" href={file.url} target="_blank" rel="noopener noreferrer">
      <span className="window">
        {thumb.status === 'ready' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="page" src={thumb.src} alt="" />
        ) : (
          <span className="page" />
        )}
      </span>
      <span className="nm">
        <b title={file.fileName}>{file.fileName}</b>
        <small>{formatFileSize(file.fileSize)}</small>
      </span>
    </a>
  );
}

export function PdfContent({ attachments }: AttachmentGroupProps) {
  return (
    <div className="pdfs">
      {attachments.map((file) => (
        <PdfCard key={file.id} file={file} />
      ))}
    </div>
  );
}
