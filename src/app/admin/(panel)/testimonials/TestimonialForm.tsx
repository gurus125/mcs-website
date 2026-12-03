import type { Testimonial } from '@/db/schema';
import { ActionForm, ImageField, SubmitButton, type ActionState } from '@/components/admin/form';
import { Card, Check, Grid, Input, Select, Textarea } from '@/components/admin/fields';

export function TestimonialForm({ action, t }: { action: (p: ActionState, fd: FormData) => Promise<ActionState>; t?: Testimonial }) {
  return (
    <ActionForm action={action}>
      <Card>
        <Grid>
          <Input label="Name" name="name" required defaultValue={t?.name} />
          <Input label="Role / location" name="role" required defaultValue={t?.role} placeholder="DNS cadet, Pune" />
          <Textarea label="Testimonial" name="text" required maxLength={600} defaultValue={t?.text} hint="Use real, consented feedback only." />
          <Select label="Stars" name="rating" defaultValue={String(t?.rating ?? 5)} options={['5', '4', '3', '2', '1']} />
          <Input label="Order" name="sortOrder" type="number" min={0} defaultValue={t?.sortOrder ?? 0} />
          <ImageField name="photoUrl" label="Photo (optional)" defaultValue={t?.photoUrl} hint="Without a photo, initials are shown." />
        </Grid>
        <div className="mt-4"><Check name="published" label="Published" defaultChecked={t?.published ?? true} /></div>
      </Card>
      <div><SubmitButton>{t ? 'Save changes' : 'Add testimonial'}</SubmitButton></div>
    </ActionForm>
  );
}
