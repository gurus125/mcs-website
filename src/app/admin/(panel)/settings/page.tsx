import { requireUser } from '@/lib/auth';
import { getSettings, SETTING_FIELDS } from '@/lib/settings';
import { Card, Grid, Input, PageHeader, Textarea } from '@/components/admin/fields';
import { ActionForm, ImageField, SubmitButton } from '@/components/admin/form';
import { saveSettings } from './actions';

export default async function SettingsPage() {
  await requireUser('ADMIN');
  const s = await getSettings();
  const images = SETTING_FIELDS.filter((f) => f.kind === 'image');
  const others = SETTING_FIELDS.filter((f) => f.kind !== 'image');
  return (
    <>
      <PageHeader title="Site photos & contact" sub="Homepage photos, contact details and social links. Clearing a photo restores the default stock photo; clearing the logo restores the built-in mark." />
      <ActionForm action={saveSettings}>
        <Card title="Photos"><Grid>{images.map((f) => <ImageField key={f.key} name={f.key} label={f.label} hint={'hint' in f ? f.hint : undefined} defaultValue={s[f.key]} />)}</Grid></Card>
        <Card title="Contact & social">
          <Grid>{others.map((f) => f.kind === 'textarea'
            ? <Textarea key={f.key} label={f.label} name={f.key} rows={3} defaultValue={s[f.key]} />
            : <Input key={f.key} label={f.label} name={f.key} defaultValue={s[f.key]} wide={f.key === 'photo_credits'} />)}</Grid>
        </Card>
        <div><SubmitButton>Save settings</SubmitButton></div>
      </ActionForm>
    </>
  );
}
