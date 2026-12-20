// ============================================================
// routes/userMessages.ts
// PATCHED for cursor-based pagination, per-room (not per-room-list).
//
// Old contract: GET /api/messages?roomIds=["a","b"]  -> ALL messages
//               for ALL rooms in one unbounded query.
// New contract: GET /api/messages?roomId=a&limit=50&before=<ISO ts>
//               -> up to `limit` messages older than `before`,
//               newest-first (DESC). Omit `before` for page 1.
//
// This is a breaking change to the route's query shape — the
// frontend slice (createMessagesSlice.ts) already calls it this
// way. There is no remaining caller of the old `roomIds=[...]`
// shape once useRooms.ts's effect is deleted (see migration
// checklist), so this is safe to replace outright rather than
// version it.
// ============================================================
import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { createUserClient } from '../config/supabase.js';
import multer from 'multer';
import { getIo } from '../socket/index.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import { limitBodySize, limitConcurrency } from '../middleware/uploadGuard.js';
import { getAttachmentUrls } from '../config/r2.js';
import {
  AttachmentServiceError,
  MAX_FILES_PER_MESSAGE,
  MAX_FILE_SIZE,
  MAX_THUMBNAIL_SIZE,
  MAX_TOTAL_UPLOAD_SIZE,
  THUMBNAIL_MIME_TYPES,
  createMessageWithAttachments,
  isAllowedMimeType,
} from '../services/attachment.service.js';

const router = express.Router();
router.use(authMiddleware);

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

router.get('/messages', async (req, res) => {
  try {
    const supabase = createUserClient(req.userJWT ?? '');

    const roomId = req.query.roomId;
    if (!roomId || typeof roomId !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing roomId' });
    }

    // Confirm the caller is actually a participant of this room before
    // returning anything — the old route trusted the client-supplied
    // roomIds array with no membership check at all.
    const { data: membership, error: membershipError } = await supabase
      .from('chat_room_participants')
      .select('room_id')
      .eq('room_id', roomId)
      .eq('user_id', req.userId)
      .maybeSingle();

    if (membershipError) {
      console.error(membershipError);
      return res.status(500).json({ success: false, error: 'Server error' });
    }

    if (!membership) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, MAX_LIMIT)
        : DEFAULT_LIMIT;

    const before = req.query.before;

    let query = supabase
      .from('messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (before && typeof before === 'string') {
      query = query.lt('created_at', before);
    }

    const { data, error } = await query;

    if (error) {
      console.error(error);
      return res.status(500).json({ success: false, error: error.message });
    }

    const messageIds = (data ?? []).map((m) => m.id);
    const { data: attachmentRows, error: attachmentsError } =
      messageIds.length > 0
        ? await supabase
            .from('message_attachments')
            .select(
              'id, message_id, file_name, mime_type, file_size, attachment_type, object_key, thumbnail_key'
            )
            .in('message_id', messageIds)
        : { data: [], error: null };

    if (attachmentsError) {
      console.error(attachmentsError);
      return res.status(500).json({ success: false, error: 'Server error' });
    }

    const enrichedAttachments = await Promise.all(
      (attachmentRows ?? []).map(async (a) => {
        const { url, thumbnailUrl } = await getAttachmentUrls(a);
        return {
          messageId: a.message_id,
          attachment: {
            id: a.id,
            fileName: a.file_name,
            mimeType: a.mime_type,
            fileSize: a.file_size,
            attachmentType: a.attachment_type,
            url,
            thumbnailUrl,
          },
        };
      })
    );

    const attachmentsByMessage = new Map<string, any[]>();
    for (const { messageId, attachment } of enrichedAttachments) {
      const list = attachmentsByMessage.get(messageId) ?? [];
      list.push(attachment);
      attachmentsByMessage.set(messageId, list);
    }

    // Returned newest-first (DESC) — the frontend slice reverses this
    // into chronological order for rendering and reads the LAST item
    // here (the oldest of this page) to compute the next `before` cursor.
    res.json({
      success: true,
      messages: (data ?? []).map((m) => ({
        ...m,
        attachments: attachmentsByMessage.get(m.id) ?? [],
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// The thumbnail of files[2] arrives in the field `thumbnail.2`. One field
// per file lets Multer itself refuse a second thumbnail for the same file.
const THUMBNAIL_FIELDS = Array.from(
  { length: MAX_FILES_PER_MESSAGE },
  (_, i) => `thumbnail.${i}`
);

const uploadFiles = multer({
  storage: multer.memoryStorage(),
  // fields/parts bound the number of multipart sections, so a request of
  // thousands of tiny parts can't burn CPU/RAM either.
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES_PER_MESSAGE * 2,
    fields: 10,
    parts: MAX_FILES_PER_MESSAGE * 2 + 10,
  },
  fileFilter: (_req, file, cb) => {
    // Cheap first pass on the declared mimetype before buffering
    // into memory. The real check — verifying actual bytes — happens
    // in attachment.service.ts once the buffer exists; fileFilter
    // only ever sees headers.
    const allowed =
      file.fieldname === 'files'
        ? isAllowedMimeType(file.mimetype)
        : THUMBNAIL_MIME_TYPES.has(file.mimetype);
    if (!allowed) {
      return cb(new Error('Unsupported file type'));
    }
    cb(null, true);
  },
});

// ---------- POST /api/rooms/:roomId/messages ----------
// Creates a message with one or more attachments. Requires at least
// one file — text-only messages still go through the existing
// message:send socket event. content is an optional caption.
// Multer reports limit/filter violations through next(err); without this
// they fall through to Express's default handler as a non-JSON 500.
const parseUpload: express.RequestHandler = (req, res, next) => {
  uploadFiles.fields([
    { name: 'files', maxCount: MAX_FILES_PER_MESSAGE },
    ...THUMBNAIL_FIELDS.map((name) => ({ name, maxCount: 1 })),
  ])(req, res, (err: unknown) => {
    if (!err) return next();
    // limitBodySize may already have answered (413) and torn down the
    // request; Multer then reports the aborted stream here. Replying a
    // second time would throw ERR_HTTP_HEADERS_SENT and crash the process.
    if (res.headersSent) return;
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({
        success: false,
        message:
          err.code === 'LIMIT_FILE_SIZE'
            ? 'A file exceeds the 25MB limit'
            : 'Invalid upload (too many files or parts)',
      });
    }
    if (err instanceof Error && err.message === 'Unsupported file type') {
      return res
        .status(415)
        .json({ success: false, message: 'Unsupported file type' });
    }
    // Client aborted / malformed multipart body.
    return res
      .status(400)
      .json({ success: false, message: 'Malformed upload request' });
  });
};

router.post(
  '/rooms/:roomId/messages',
  uploadLimiter,
  // Order matters: cheap rejections first, so a refused request never
  // buffers a byte. See middleware/uploadGuard.ts.
  limitBodySize(
    MAX_TOTAL_UPLOAD_SIZE + MAX_FILES_PER_MESSAGE * MAX_THUMBNAIL_SIZE
  ),
  limitConcurrency({ maxGlobal: 4, maxPerUser: 2 }),
  parseUpload,
  async (req, res) => {
    try {
      const senderId = req.userId as string;
      const senderJWT = req.userJWT as string;
      const { roomId } = req.params as {
        roomId: string;
      };
      const { content, clientTempId } = req.body as {
        content?: string;
        clientTempId?: string;
      };
      const parts = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
      const files = (parts.files ?? []).map((file, i) => ({
        ...file,
        thumbnail: parts[THUMBNAIL_FIELDS[i]]?.[0]?.buffer,
      }));

      const message = await createMessageWithAttachments({
        senderId,
        senderJWT,
        roomId,
        content,
        files,
      });

      getIo().to(roomId).emit('message:new', { message, clientTempId });

      return res.status(201).json({ success: true, message });
    } catch (error) {
      if (error instanceof AttachmentServiceError) {
        return res
          .status(error.status)
          .json({ success: false, message: error.message });
      }
      console.error('Create message with attachments error:', error);
      return res
        .status(500)
        .json({ success: false, message: 'Internal server error' });
    }
  }
);

export default router;
