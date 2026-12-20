import type { Attachment, AttachmentType } from '@/lib/types';
import { AudioContent } from './AudioContent';
import { GenericFileCard } from './GenericFileCard';
import { ImageContent } from './ImageContent';
import { PdfContent } from './PdfContent';
import type { AttachmentGroupProps } from './types';
import { VideoContent } from './VideoContent';

const RENDERERS: Record<
  AttachmentType,
  React.ComponentType<AttachmentGroupProps>
> = {
  image: ImageContent,
  video: VideoContent,
  audio: AudioContent,
  pdf: PdfContent,
  other: GenericFileCard,
};

const ORDER: AttachmentType[] = ['image', 'video', 'audio', 'pdf', 'other'];

// Everything attached to a message, grouped by type and always in the same
// order, with a groove between the groups.
export function Attachments({
  attachments,
  inert,
}: {
  attachments: Attachment[];
  inert?: boolean;
}) {
  return ORDER.map((type) => {
    const group = attachments.filter((a) => a.attachmentType === type);
    if (group.length === 0) return null;
    const Content = RENDERERS[type];
    return (
      <div key={type} className="part" inert={inert}>
        <Content attachments={group} />
      </div>
    );
  });
}

// Photos and video need a fixed width to fill; the rest size themselves.
export function isWide(attachments: Attachment[]) {
  return attachments.some(
    (a) => a.attachmentType === 'image' || a.attachmentType === 'video'
  );
}
