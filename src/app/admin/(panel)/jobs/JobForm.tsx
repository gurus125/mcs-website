import type { Job } from '@/db/schema';
import { ActionForm, ImageField, SubmitButton, type ActionState } from '@/components/admin/form';
import { Card, Check, Grid, Input, Select, Textarea } from '@/components/admin/fields';

const day = (d?: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export function JobForm({ action, j }: { action: (p: ActionState, fd: FormData) => Promise<ActionState>; j?: Job }) {
  return (
    <ActionForm action={action}>
      <Card title="Job">
        <Grid>
          <Input label="Job title" name="title" required defaultValue={j?.title} placeholder="Chief Officer · AHTS" wide />
          <Select label="Sector" name="sector" required defaultValue={j?.sector ?? 'OFFSHORE'} options={[['OFFSHORE', 'Offshore'], ['ONSHORE', 'Onshore']]} />
          <Input label="Contract type" name="contractType" defaultValue={j?.contractType ?? ''} placeholder="Rotational / Full-time" />
          <Input label="Location" name="location" required defaultValue={j?.location} placeholder="Mumbai High field · crew change Mumbai" wide />
          <Input label="Vessel type" name="vessel" defaultValue={j?.vessel ?? ''} placeholder="AHTS, PSV, Tanker…" />
          <Input label="Vessel flag" name="flag" defaultValue={j?.flag ?? ''} placeholder="India, Panama…" />
          <Input label="Rotation / working pattern" name="rotation" defaultValue={j?.rotation ?? ''} placeholder="28 days on / 28 off" />
          <Input label="Salary (as stated by employer)" name="salary" defaultValue={j?.salary ?? ''} placeholder="USD 4,800 – 5,600 / month" />
          <Textarea label="Required certificates" name="certificates" rows={3} defaultValue={j?.certificates.join('\n')} hint="One per line, e.g. COC Chief Mate, STCW, BOSIET." />
          <Textarea label="Description" name="description" rows={5} defaultValue={j?.description ?? ''} />
          <Input label="Applications close on (optional)" name="closesAt" type="date" defaultValue={day(j?.closesAt)} hint="The job hides automatically after this date." />
        </Grid>
      </Card>
      <Card title="Employer">
        <Grid>
          <Input label="Company" name="company" required defaultValue={j?.company} />
          <Input label="Initials (if no logo)" name="companyShort" maxLength={3} defaultValue={j?.companyShort ?? ''} placeholder="Auto from name" />
          <Input label="Initials tile colour" name="companyColor" type="color" defaultValue={j?.companyColor ?? '#066A90'} />
          <ImageField name="companyLogoUrl" label="Company logo (optional)" defaultValue={j?.companyLogoUrl} />
        </Grid>
      </Card>
      <Card title="Badges & visibility">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Check name="verified" label="Verified employer" defaultChecked={j?.verified ?? false} />
          <Check name="urgent" label="Urgent hiring" defaultChecked={j?.urgent ?? false} />
          <Check name="featured" label="Pin to top" defaultChecked={j?.featured ?? false} />
          <Check name="published" label="Published" defaultChecked={j?.published ?? true} />
        </div>
      </Card>
      <div><SubmitButton>{j ? 'Save changes' : 'Post job'}</SubmitButton></div>
    </ActionForm>
  );
}
