-- Record each attachment's thumbnail in the database.
--
-- WHY: the thumbnail's storage key used to be derived from object_key, because there was no
-- column for it. Readers could not tell whether a thumbnail existed and had to guess. Now
-- thumbnail_key holds the key, and NULL means there is none: show the file itself.
--
-- The column is nullable and the function's signature is unchanged, so a backend from before
-- this migration keeps working.
--
-- ROLLBACK: supabase/rollbacks/20261220180000_attachment_thumbnails.down.sql

ALTER TABLE public.message_attachments
  ADD COLUMN thumbnail_key text,
  ADD CONSTRAINT message_attachments_thumbnail_key_key UNIQUE (thumbnail_key);

-- Same as before, plus thumbnail_key. CREATE OR REPLACE keeps the owner and the privileges
-- (service_role only) but not the settings, so search_path is pinned again here.
CREATE OR REPLACE FUNCTION public.create_message_with_attachments(p_sender_id uuid, p_room_id uuid, p_content text, p_message_type public.message_type, p_attachments jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path = public, pg_temp
    AS $$
DECLARE
  v_message messages;
  v_item    jsonb;
  v_row     message_attachments;
  v_result  jsonb := '[]'::jsonb;
BEGIN
  -- RLS is bypassed here (SECURITY DEFINER) — membership must be
  -- checked explicitly. attachment.service.ts checks this too,
  -- before spending any R2 bandwidth; this is defense in depth.
  IF NOT public.is_room_participant(p_room_id, p_sender_id) THEN
    RAISE EXCEPTION 'Not a participant of this room' USING ERRCODE = 'P0005';
  END IF;

  IF p_message_type = 'text' AND (p_content IS NULL OR length(trim(p_content)) = 0) THEN
    RAISE EXCEPTION 'Text messages require content' USING ERRCODE = 'P0003';
  END IF;

  IF p_message_type != 'text' AND jsonb_array_length(p_attachments) = 0 THEN
    RAISE EXCEPTION 'Non-text messages require at least one attachment' USING ERRCODE = 'P0004';
  END IF;

  INSERT INTO messages (sender_id, room_id, content, message_type)
  VALUES (p_sender_id, p_room_id, p_content, p_message_type)
  RETURNING * INTO v_message;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_attachments)
  LOOP
    INSERT INTO message_attachments (
      id, message_id, room_id, object_key, thumbnail_key, file_name, mime_type, file_size, attachment_type
    )
    VALUES (
      (v_item->>'id')::uuid,
      v_message.id,
      p_room_id,
      v_item->>'object_key',
      v_item->>'thumbnail_key',
      v_item->>'file_name',
      v_item->>'mime_type',
      (v_item->>'file_size')::integer,
      (v_item->>'attachment_type')::attachment_type
    )
    RETURNING * INTO v_row;

    v_result := v_result || to_jsonb(v_row);
  END LOOP;

  RETURN jsonb_build_object('message', to_jsonb(v_message), 'attachments', v_result);
END;
$$;

REVOKE ALL ON FUNCTION public.create_message_with_attachments(uuid, uuid, text, public.message_type, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_message_with_attachments(uuid, uuid, text, public.message_type, jsonb)
  TO service_role;

-- Let the API see the new column at once.
NOTIFY pgrst, 'reload schema';
