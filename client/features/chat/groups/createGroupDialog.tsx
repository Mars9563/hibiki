'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { EmptyNote, Person } from '@/components/person';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  useAddDraftMember,
  useCreateGroup,
  useCreatingGroup,
  useDraftGroupName,
  useDraftMembers,
  useRemoveDraftMember,
  useResetGroupDraft,
  useSetDraftGroupName,
} from '@/store/selectors';
import { PeopleSearch } from './PeopleSearch';

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateGroupDialog({
  open,
  onOpenChange,
}: CreateGroupDialogProps) {
  const name = useDraftGroupName();
  const setName = useSetDraftGroupName();
  const members = useDraftMembers();
  const addMember = useAddDraftMember();
  const removeMember = useRemoveDraftMember();
  const resetDraft = useResetGroupDraft();
  const createGroup = useCreateGroup();
  const creating = useCreatingGroup();

  const memberIds = new Set(members.map((m) => m.id));
  const isReady = name.trim().length > 0 && members.length > 0;

  // Start clean every time instead of showing the last attempt.
  useEffect(() => {
    if (!open) resetDraft();
  }, [open, resetDraft]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!isReady) return;
    try {
      await createGroup(name.trim(), Array.from(memberIds));
      toast.success(`Created ${name.trim()}`);
      onOpenChange(false);
    } catch (err) {
      toast.error('The group was not created', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent layout="split">
        <DialogHeader>
          <DialogTitle>New group</DialogTitle>
        </DialogHeader>
        <div className="split">
          <form className="metal" onSubmit={handleCreate}>
            <div className="pane-head">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Group name"
                aria-label="Group name"
                autoComplete="off"
              />
            </div>
            <div className="pane pocket quiet-scroll">
              {members.length === 0 ? (
                <EmptyNote>Find people and add them here.</EmptyNote>
              ) : (
                <ul className="rows">
                  {members.map((user) => (
                    <li key={user.id}>
                      <Person
                        name={user.full_name || user.username}
                        detail={`@${user.username}`}
                        url={user.avatar_url}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="on-hover"
                          onClick={() => removeMember(user.id)}
                        >
                          Remove
                        </Button>
                      </Person>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {isReady && (
              <div className="pane-foot">
                <Button type="submit" size="lg" disabled={creating}>
                  {creating ? 'Creating' : 'Create group'}
                </Button>
              </div>
            )}
          </form>

          <section className="metal">
            <PeopleSearch
              exclude={memberIds}
              action={(user) => (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addMember(user)}
                >
                  Add
                </Button>
              )}
            />
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
