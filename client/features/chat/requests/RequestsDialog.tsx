'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PendingRequests } from './PendingRequests';
import { Search } from './Search';

interface RequestsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RequestsDialog({ open, onOpenChange }: RequestsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent layout="split">
        <DialogHeader>
          <DialogTitle>Friend requests</DialogTitle>
        </DialogHeader>
        <div className="split">
          <section className="metal" aria-label="Waiting">
            <PendingRequests />
          </section>
          <section className="metal" aria-label="Add a friend">
            <Search />
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
