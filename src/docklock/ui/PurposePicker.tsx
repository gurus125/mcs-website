'use client';
import { useState } from 'react';
import { dlInput } from './controls';

export function PurposePicker({ purposes, defaultValue = '' }: { purposes: string[]; defaultValue?: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <div className="grid gap-2">
      <label className="block">
        <span className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-dl-ink">Purpose <span className="text-xs font-semibold text-dl-muted">Optional · shown to the recipient</span></span>
        <select name="purpose" value={v} onChange={(e) => setV(e.target.value)} className={dlInput}>
          <option value="">No purpose</option>{purposes.map((p) => <option key={p} value={p}>{p}</option>)}<option value="__custom">Something else…</option>
        </select>
      </label>
      {v === '__custom' && <input name="customPurpose" maxLength={80} autoFocus placeholder="e.g. Pre-joining for MV Sagar" className={dlInput} aria-label="Custom purpose" />}
    </div>
  );
}
