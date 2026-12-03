import type { CourseType } from '@/db/schema';
import { ActionForm, ImageField, SubmitButton, type ActionState } from '@/components/admin/form';
import { Card, Check, Grid, Input, Select } from '@/components/admin/fields';

export function CourseForm({ action, c }: { action: (p: ActionState, fd: FormData) => Promise<ActionState>; c?: CourseType }) {
  return (
    <ActionForm action={action}>
      <Card title="Course details">
        <Grid>
          <Input label="Title" name="title" required defaultValue={c?.title} placeholder="Diploma in Nautical Science" wide />
          <Input label="Short code" name="code" required defaultValue={c?.code} placeholder="DNS" />
          <Input label="Category" name="category" required defaultValue={c?.category} placeholder="Pre-sea · Deck" />
          <Input label="Duration" name="duration" required defaultValue={c?.duration} placeholder="1 year / 6 days" />
          <Input label="Highlight tag (optional)" name="tag" defaultValue={c?.tag ?? ''} placeholder="High demand / Trending" />
          <Input label="One-line summary" name="summary" required defaultValue={c?.summary} placeholder="Pre-sea deck cadet programme" wide />
          <Select label="Popularity meter" name="demand" defaultValue={String(c?.demand ?? 3)} options={[['5', '5 · Very popular'], ['4', '4 · Popular'], ['3', '3 · Steady interest'], ['2', '2'], ['1', '1']]} />
          <Input label="Order on homepage" name="sortOrder" type="number" min={0} defaultValue={c?.sortOrder ?? 0} hint="Lower numbers show first." />
          <ImageField name="imageUrl" label="Course photo" defaultValue={c?.imageUrl} hint="Landscape photo, at least 1200 px wide." />
        </Grid>
      </Card>
      <Card title="Visibility">
        <div className="grid gap-3 sm:grid-cols-2">
          <Check name="featured" label="Show in Popular courses" hint="On the homepage" defaultChecked={c?.featured ?? true} />
          <Check name="published" label="Published" hint="Untick to hide everywhere" defaultChecked={c?.published ?? true} />
        </div>
      </Card>
      <div><SubmitButton>{c ? 'Save changes' : 'Create course'}</SubmitButton></div>
    </ActionForm>
  );
}
