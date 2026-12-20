'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import z from 'zod';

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
import type { Profile } from '@/lib/types';
import { useChatStore } from '@/store/chatStore';
import { useCurrentUser } from '@/store/selectors';

const profileSchema = z.object({
  name: z.string().trim().nonempty('Name is required').max(255),
  username: z
    .string()
    .trim()
    .regex(
      /^[_a-zA-Z][a-zA-Z0-9._]{2,19}$/,
      'Use 3 to 20 letters, numbers, dots or underscores, starting with a letter or underscore.'
    ),
  status: z.string().trim().max(150, 'Keep your status under 150 characters.'),
});

type ProfileValues = z.infer<typeof profileSchema>;

export function ProfileDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const user = useCurrentUser();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Profile</DialogTitle>
        </DialogHeader>
        {/* Mounted only while open, so it always starts from saved values */}
        {user && <ProfileForm user={user} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ProfileForm({ user, onDone }: { user: Profile; onDone: () => void }) {
  const setCurrentUser = useChatStore((s) => s.setCurrentUser);
  const [photo, setPhoto] = useState<Blob | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.full_name ?? '',
      username: user.username,
      status: user.status ?? '',
    },
  });

  // Name, username, status and picture are saved together in one request.
  async function save(values: ProfileValues) {
    try {
      const body = new FormData();
      body.append('fullName', values.name);
      body.append('username', values.username);
      body.append('status', values.status);
      if (photo) body.append('avatar', photo, 'avatar.jpg');

      const res = await fetch('/api/personal/me', { method: 'PATCH', body });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Check your connection and try again.');
      }

      setCurrentUser(data.profile);
      toast.success('Profile saved');
      onDone();
    } catch (err) {
      toast.error('Your profile was not saved', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(save)} className="grid gap-5">
      <PhotoField
        name={user.full_name || user.username}
        url={user.avatar_url}
        onPick={setPhoto}
      />
      <FormField
        label="Name"
        error={errors.name?.message}
        autoComplete="name"
        {...register('name')}
      />
      <FormField
        label="Username"
        error={errors.username?.message}
        autoComplete="username"
        {...register('username')}
      />
      <FormField
        label="Status"
        error={errors.status?.message}
        autoComplete="off"
        {...register('status')}
      />
      <DialogFooter>
        <Button type="submit" disabled={isSubmitting || !(isDirty || photo)}>
          {isSubmitting ? 'Saving' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  );
}
