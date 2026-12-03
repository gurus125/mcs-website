'use client';
import { useState } from 'react';
import { Check, Copy, Loader2, Mail, MessageCircle, Share2, Trash2 } from 'lucide-react';
import { dlBtn, dlInput } from './controls';

export function ShareLinkBox({ url, ownerName, purpose }: { url: string; ownerName: string; purpose: string | null }) {
  const [copied, setCopied] = useState(false);
  const msg = `${purpose ? purpose + ': ' : ''}documents shared by ${ownerName} through DockLock. Open: ${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch {
      const el = document.getElementById('dl-share-url') as HTMLInputElement | null; el?.select(); document.execCommand?.('copy');
    }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <input id="dl-share-url" readOnly value={url} onFocus={(e) => e.target.select()} className={`${dlInput} font-mono text-sm`} aria-label="Share link" />
        <button type="button" onClick={copy} className={`${dlBtn.primary} shrink-0`}>{copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className={dlBtn.secondary}><MessageCircle size={18} aria-hidden />WhatsApp</a>
        <a href={`mailto:?subject=${encodeURIComponent(`Documents from ${ownerName}${purpose ? ' · ' + purpose : ''}`)}&body=${encodeURIComponent(msg)}`} className={dlBtn.secondary}><Mail size={18} aria-hidden />Email</a>
        <button type="button" className={`${dlBtn.secondary} col-span-2 sm:col-span-1`} onClick={async () => { if (navigator.share) { try { await navigator.share({ title: 'Shared documents', text: msg }); } catch { /* cancelled */ } } else copy(); }}><Share2 size={18} aria-hidden />More apps</button>
      </div>
    </div>
  );
}

export function RevokeButton({ action }: { action: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} className={dlBtn.danger} onClick={async () => {
      if (!confirm('Turn off this link now? Anyone who has it will immediately lose access.')) return;
      setBusy(true); try { await action(); } finally { setBusy(false); }
    }}>{busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Trash2 size={18} aria-hidden />}Turn off link</button>
  );
}
