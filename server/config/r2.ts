// ============================================================
// config/r2.ts
// Single place that knows how to talk to R2 — mirrors
// config/cloudinary.ts. Nothing else should import
// @aws-sdk/client-s3 directly.
//
// R2 is fully S3-compatible; this is a stock AWS SDK v3 S3Client
// pointed at Cloudflare's endpoint, not a special R2 SDK.
// ============================================================
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const r2Client = new S3Client({
  region: 'auto',
  // R2_ENDPOINT points local development at any S3-compatible store (for
  // example the one in `supabase start`), which needs path-style URLs.
  endpoint:
    process.env.R2_ENDPOINT ||
    `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  forcePathStyle: Boolean(process.env.R2_ENDPOINT),
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME!;

function sanitizeFileName(name: string): string {
  const trimmed = name.trim().slice(0, 100);
  return trimmed.replace(/[^a-zA-Z0-9._-]/g, '_') || 'file';
}

// attachments/{roomId}/{attachmentId}-{sanitizedFileName}
// attachmentId is generated in attachment.service.ts BEFORE upload —
// it becomes both this key's suffix and message_attachments.id, so
// the two never drift apart.
export function attachmentObjectKey(
  roomId: string,
  attachmentId: string,
  fileName: string
): string {
  return `attachments/${roomId}/${attachmentId}-${sanitizeFileName(fileName)}`;
}

// Kept under a prefix of their own, so no file name can collide with one.
export function thumbnailObjectKey(
  roomId: string,
  attachmentId: string,
  extension: string
): string {
  return `thumbnails/${roomId}/${attachmentId}.${extension}`;
}

export async function uploadAttachment(
  buffer: Buffer,
  key: string,
  mimeType: string
): Promise<void> {
  await r2Client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    })
  );
}

export async function deleteAttachment(key: string): Promise<void> {
  await r2Client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

// Fresh signed URL on every read, 1hr expiry — same "never
// cached/stored" rule as getSignedAvatarUrl(). Unlike the Cloudinary
// version this is ASYNC (the AWS SDK's presigner always returns a
// Promise, even though no network call happens) — every call site
// needs an await.
export async function getSignedAttachmentUrl(
  key: string,
  opts?: { disposition?: 'inline' | 'attachment'; fileName?: string }
): Promise<string> {
  const responseContentDisposition = opts?.disposition
    ? `${opts.disposition}${
        opts.fileName ? `; filename="${sanitizeFileName(opts.fileName)}"` : ''
      }`
    : undefined;

  return getSignedUrl(
    r2Client,
    new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ResponseContentDisposition: responseContentDisposition,
    }),
    { expiresIn: 3600 }
  );
}

// Both read paths (message create + message list) need the same pair
// of signed URLs: the file itself, and its thumbnail if the row has
// one. Centralized here so the disposition rules stay in one place.
export async function getAttachmentUrls(row: {
  object_key: string;
  thumbnail_key: string | null;
  attachment_type: string;
  file_name: string;
}): Promise<{ url: string; thumbnailUrl: string | null }> {
  const [url, thumbnailUrl] = await Promise.all([
    getSignedAttachmentUrl(row.object_key, {
      disposition: row.attachment_type === 'other' ? 'attachment' : 'inline',
      fileName: row.file_name,
    }),
    row.thumbnail_key
      ? getSignedAttachmentUrl(row.thumbnail_key, { disposition: 'inline' })
      : null,
  ]);

  return { url, thumbnailUrl };
}
