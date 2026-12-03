import { DlCard, DlField, DlInput, dlInput } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, type DlState } from '@/docklock/ui/form';

export function ChecklistForm({ action, types, c, editing = false }: { action: (p: DlState, fd: FormData) => Promise<DlState>; types: string[]; c?: { name: string; purpose: string | null; items: string[] }; editing?: boolean }) {
  const chosen = new Set((c?.items ?? []).map((i) => i.toLowerCase()));
  const extras = (c?.items ?? []).filter((i) => !types.some((t) => t.toLowerCase() === i.toLowerCase()));
  return (
    <DlForm action={action} className="grid gap-6">
      <DlCard title="Checklist">
        <div className="grid gap-4">
          <DlInput label="Name" name="name" required maxLength={80} defaultValue={c?.name} placeholder="e.g. DNS admission at Chennai academy" />
          <DlInput label="Purpose" name="purpose" optional maxLength={80} defaultValue={c?.purpose ?? ''} placeholder="e.g. Course Admission" />
        </div>
      </DlCard>
      <DlCard title="Documents required">
        <p className="mb-3 text-sm text-dl-muted">Tick what this institute or company asked for. Requirements differ, so check their list.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {types.map((t) => (
            <label key={t} className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dl-line bg-white p-3 has-[:checked]:border-dl-primary has-[:checked]:bg-dl-soft">
              <input type="checkbox" name="items" value={t} defaultChecked={chosen.has(t.toLowerCase())} className="h-5 w-5 accent-dl-primary" /><span className="font-bold text-dl-ink">{t}</span>
            </label>
          ))}
        </div>
        <div className="mt-4"><DlField label="Other documents" optional hint="One per line, e.g. Yellow Fever Certificate."><textarea name="extra" rows={3} defaultValue={extras.join('\n')} className={dlInput} /></DlField></div>
      </DlCard>
      <DlSubmit pendingText="Saving…">{editing ? 'Save checklist' : 'Create checklist'}</DlSubmit>
    </DlForm>
  );
}
