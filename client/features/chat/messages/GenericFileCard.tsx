import { Download } from 'lucide-react';
import { fileTag, formatFileSize } from '@/lib/attachments';
import type { AttachmentGroupProps } from './types';

export function GenericFileCard({ attachments }: AttachmentGroupProps) {
  return attachments.map((file) => (
    <a
      key={file.id}
      className="doc"
      href={file.url}
      target="_blank"
      rel="noopener noreferrer"
      download={file.fileName}
    >
      <i className="tag">{fileTag(file.fileName)}</i>
      <span className="nm">
        <b title={file.fileName}>{file.fileName}</b>
        <small>{formatFileSize(file.fileSize)}</small>
      </span>
      <Download className="size-4.5" />
    </a>
  ));
}
