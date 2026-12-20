-- Manual rollback for 20261220180000_attachment_thumbnails.sql.
-- Puts the function back as it was and drops the column. The backend that reads thumbnail_key
-- must be rolled back FIRST, or loading messages fails. The thumbnails stay in storage, but
-- nothing points at them any more. Afterwards delete the row for version 20261220180000 from
-- supabase_migrations.schema_migrations so the migration can be re-applied.
BEGIN;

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
      id, message_id, room_id, object_key, file_name, mime_type, file_size, attachment_type
    )
    VALUES (
      (v_item->>'id')::uuid,
      v_message.id,
      p_room_id,
      v_item->>'object_key',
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

ALTER TABLE public.message_attachments DROP COLUMN thumbnail_key;

NOTIFY pgrst, 'reload schema';

COMMIT;
