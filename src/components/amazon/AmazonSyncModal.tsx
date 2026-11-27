'use client';

import React from 'react';
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AmazonSyncPanel } from '@/components/amazon/AmazonSyncPanel';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function AmazonSyncModal({ isOpen, onClose }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={o => { if (!o) onClose(); }} className="max-w-2xl">
      <DialogHeader>
        <div className="w-11 h-11 rounded-2xl bg-orange-500 text-slate-950 flex items-center justify-center font-black text-xl mb-2">a</div>
        <DialogTitle>Amazon Business Sync</DialogTitle>
        <DialogDescription>
          Adds new Amazon orders to the ledger. Saved orders are not changed.
        </DialogDescription>
      </DialogHeader>
      <AmazonSyncPanel />
    </Dialog>
  );
}
