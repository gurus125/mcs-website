import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Card, Check, Grid, Input, PageHeader, Select } from '@/components/admin/fields';
import { ActionForm, ConfirmButton, SubmitButton } from '@/components/admin/form';
import { deleteUser, updateUser } from '../actions';

export default async function EditUser({ params }: { params: { id: string } }) {
  const me = await requireUser('ADMIN');
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, params.id) });
  if (!u) notFound();
  return (
    <>
      <a href="/admin/users" className="mb-3 inline-block text-sm font-bold text-ocean-600">← Staff accounts</a>
      <PageHeader title={u.name} sub={u.email}>{u.id !== me.id && <ConfirmButton action={deleteUser.bind(null, u.id)} confirmText="Delete this staff account?" />}</PageHeader>
      <Card>
        <ActionForm action={updateUser.bind(null, u.id)}>
          <Grid>
            <Input label="Full name" name="name" required defaultValue={u.name} />
            <Select label="Role" name="role" defaultValue={u.role} options={[['STAFF', 'Staff'], ['ADMIN', 'Admin']]} />
            <Input label="New password (optional)" name="password" type="text" minLength={8} autoComplete="off" hint="Leave empty to keep the current password." />
          </Grid>
          <Check name="active" label="Account active" hint="Disabled accounts cannot sign in." defaultChecked={u.active} />
          <div><SubmitButton>Save</SubmitButton></div>
        </ActionForm>
      </Card>
    </>
  );
}
