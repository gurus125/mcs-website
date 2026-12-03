'use client';
import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { dlBtn } from './controls';

export function ConfirmAction({ action, label, confirmText }: { action: () => Promise<void>; label: string; confirmText: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} className={dlBtn.danger} onClick={async () => { if (!confirm(confirmText)) return; setBusy(true); try { await action(); } finally { setBusy(false); } }}>
      {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Trash2 size={18} aria-hidden />}{label}
    </button>
  );
}
