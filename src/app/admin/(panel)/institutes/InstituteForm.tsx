import type { Institute } from '@/db/schema';
import { ActionForm, ImageField, SubmitButton, type ActionState } from '@/components/admin/form';
import { Card, Check, Grid, Input, Textarea } from '@/components/admin/fields';

export function InstituteForm({ action, i }: { action: (p: ActionState, fd: FormData) => Promise<ActionState>; i?: Institute }) {
  return (
    <ActionForm action={action}>
      <Card title="Institute">
        <Grid>
          <Input label="Institute name" name="name" required defaultValue={i?.name} wide />
          <Input label="City" name="city" required defaultValue={i?.city} placeholder="Chennai" />
          <Input label="State" name="state" required defaultValue={i?.state} placeholder="Tamil Nadu" />
          <Input label="Established (year)" name="established" type="number" defaultValue={i?.established ?? ''} />
          <Input label="Phone" name="phone" defaultValue={i?.phone ?? ''} />
          <Input label="Email" name="email" type="email" defaultValue={i?.email ?? ''} />
          <Input label="Website" name="website" defaultValue={i?.website ?? ''} placeholder="www.institute.com" />
          <Input label="DG Shipping MTI No." name="mtiNumber" inputMode="numeric" maxLength={6} defaultValue={i?.mtiNumber ?? ''} placeholder="303008" />
          <Textarea label="Address" name="address" rows={2} defaultValue={i?.address ?? ''} />
          <Textarea label="About" name="about" defaultValue={i?.about ?? ''} />
          <Input label="Information source (shown on profile)" name="sourceNote" defaultValue={i?.sourceNote ?? ''} placeholder="DG Shipping records and the institute's website" wide />
          <Input label="Last checked" name="checkedAt" type="date" defaultValue={i?.checkedAt ? new Date(i.checkedAt).toISOString().slice(0, 10) : ''} />
          <Textarea label="Facilities" name="facilities" rows={3} defaultValue={i?.facilities.join('\n')} hint="One per line, e.g. Hostel, Bridge simulator, Swimming pool." />
        </Grid>
      </Card>
      <Card title="Logo & photos">
        <Grid>
          <ImageField name="logoUrl" label="Logo (optional)" defaultValue={i?.logoUrl} hint="Square logo. Without one, the initials below are shown." />
          <Input label="Initials (if no logo)" name="shortName" maxLength={3} defaultValue={i?.shortName ?? ''} placeholder="Auto from name" />
          <Input label="Initials tile colour" name="color" type="color" defaultValue={i?.color ?? '#066A90'} />
          <ImageField name="coverUrl" label="Cover photo" defaultValue={i?.coverUrl} hint="Campus, training yard or ship photo." />
        </Grid>
      </Card>
      <Card title="Trust & visibility">
        <p className="mb-4 text-sm text-ink-muted">The star rating is calculated from student reviews you approve under <a href="/admin/reviews" className="font-bold text-ocean-600">Reviews</a>.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Check name="verified" label="Verified institute" hint="Only after checking DG Shipping approval" defaultChecked={i?.verified ?? false} />
          <Check name="featured" label="Feature on homepage" defaultChecked={i?.featured ?? false} />
          <Check name="published" label="Published" defaultChecked={i?.published ?? true} />
        </div>
      </Card>
      <div><SubmitButton>{i ? 'Save changes' : 'Create institute'}</SubmitButton></div>
    </ActionForm>
  );
}
