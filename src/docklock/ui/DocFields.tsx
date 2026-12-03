import type { DlDocument } from '@/db/schema';
import { DlField, DlInput, dlInput } from './controls';
import { CategoryPicker } from './DocInputs';

export function DocFields({ d, defaults, custom, category }: { d?: DlDocument; defaults: string[]; custom: string[]; category?: string }) {
  return (
    <>
      <DlInput label="Document name" name="name" required maxLength={120} defaultValue={d?.name} placeholder="e.g. Indian Passport, AFF Certificate" />
      <CategoryPicker defaults={defaults} custom={custom} value={d?.category ?? category} />
      <div className="grid gap-4 sm:grid-cols-2">
        <DlInput label="Issue date" name="issueDate" type="date" optional defaultValue={d?.issueDate ?? ''} />
        <DlInput label="Expiry date" name="expiryDate" type="date" optional defaultValue={d?.expiryDate ?? ''} hint="Leave empty if the document does not expire." />
        <DlInput label="Document number" name="documentNumber" optional maxLength={60} defaultValue={d?.documentNumber ?? ''} />
        <DlInput label="Issuing authority" name="issuingAuthority" optional maxLength={120} defaultValue={d?.issuingAuthority ?? ''} placeholder="e.g. DG Shipping, Mumbai" />
      </div>
      <DlField label="Notes" optional><textarea name="notes" rows={3} maxLength={1000} defaultValue={d?.notes ?? ''} className={dlInput} /></DlField>
    </>
  );
}
