'use client';

import { useId, useState } from 'react';
import { toast } from 'sonner';
import { FormField } from '@/components/form-field';
import { PhotoField } from '@/components/photo-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import type { GroupChatRoom } from '@/lib/types';
import { useUpdateGroup, useUpdatingGroup } from '@/store/selectors';

interface EditGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: GroupChatRoom;
}

export function EditGroupDialog({
  open,
  onOpenChange,
  room,
}: EditGroupDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit group</DialogTitle>
        </DialogHeader>
        {/* Mounted only while open, so it always starts from saved values */}
        <EditGroupForm room={room} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function EditGroupForm({
  room,
  onDone,
}: {
  room: GroupChatRoom;
  onDone: () => void;
}) {
  const updateGroup = useUpdateGroup();
  const updating = useUpdatingGroup();
  const descriptionId = useId();

  const [name, setName] = useState(room.name);
  const [description, setDescription] = useState(room.description ?? '');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [nameMissing, setNameMissing] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setNameMissing(true);
      return;
    }
    try {
      await updateGroup(room.roomId, {
        name: name.trim(),
        description: description.trim(),
        avatar: photo ?? undefined,
      });
      toast.success('Group saved');
      onDone();
    } catch (err) {
      toast.error('The group was not saved', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <form onSubmit={handleSave} className="grid gap-5">
      <PhotoField name={room.name} url={room.avatarUrl} onPick={setPhoto} />
      <FormField
        label="Name"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setNameMissing(false);
        }}
        error={nameMissing ? 'The group needs a name.' : undefined}
        autoComplete="off"
      />
      <div className="grid gap-2">
        <label htmlFor={descriptionId} className="font-medium">
          Description
        </label>
        <Textarea
          id={descriptionId}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="max-h-40"
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={updating}>
          {updating ? 'Saving' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  );
}
