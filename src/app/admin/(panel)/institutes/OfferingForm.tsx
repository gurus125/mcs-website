import type { Offering } from '@/db/schema';
import { ActionForm, SubmitButton, type ActionState } from '@/components/admin/form';
import { Check, Grid, Input, Select, Textarea } from '@/components/admin/fields';

export function OfferingForm({ action, o, courses }: { action: (p: ActionState, fd: FormData) => Promise<ActionState>; o?: Offering; courses: { id: string; title: string }[] }) {
  return (
    <ActionForm action={action}>
      <Grid>
        <Select label="Course" name="courseTypeId" required defaultValue={o?.courseTypeId} options={courses.map((c) => [c.id, c.title])} />
        <Input label="Course fee (₹)" name="fee" inputMode="numeric" defaultValue={o?.fee ?? ''} placeholder="Leave empty: Fee on request" hint="Only a fee the institute has given or published. Empty shows Fee on request." />
        <Input label="Fee source" name="feeSource" defaultValue={o?.feeSource ?? ''} placeholder="Institute brochure, 19 Nov 2026" />
        <Input label="Fee note" name="feeNote" defaultValue={o?.feeNote ?? ''} placeholder="Hostel & exam fees extra" />
        <Input label="Mode" name="mode" defaultValue={o?.mode ?? ''} placeholder="Residential / Day scholar" />
        <Input label="Eligibility" name="eligibility" defaultValue={o?.eligibility ?? ''} placeholder="10+2 with PCM · min. 60%" wide />
        <Input label="Accreditation" name="accreditation" defaultValue={o?.accreditation ?? ''} placeholder="DG Shipping approved" wide />
        <Textarea label="Description" name="description" rows={3} defaultValue={o?.description ?? ''} />
      </Grid>
      <Check name="published" label="Published" defaultChecked={o?.published ?? true} />
      <div><SubmitButton>{o ? 'Save course details' : 'Add course to institute'}</SubmitButton></div>
    </ActionForm>
  );
}
