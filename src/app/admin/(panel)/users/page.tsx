import { asc } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, Card, Grid, Input, PageHeader, Select, Table } from '@/components/admin/fields';
import { ActionForm, SubmitButton } from '@/components/admin/form';
import { fmtDate } from '@/lib/utils';
import { createUser } from './actions';

export default async function UsersPage() {
  await requireUser('ADMIN');
  const users = await db.query.users.findMany({ orderBy: [asc(schema.users.name)] });
  return (
    <>
      <PageHeader title="Staff accounts" sub="Admins can manage everything, including staff and site settings. Staff manage content and enquiries." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Table head={['Name', 'Email', 'Role', 'Last sign-in', 'Status']}>
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-surface-100">
              <td className="px-4 py-3"><a href={`/admin/users/${u.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{u.name}</a></td>
              <td className="px-4 py-3">{u.email}</td>
              <td className="px-4 py-3">{u.role === 'ADMIN' ? <Badge tone="navy">Admin</Badge> : <Badge tone="blue">Staff</Badge>}</td>
              <td className="px-4 py-3">{u.lastLoginAt ? fmtDate(u.lastLoginAt) : 'Never'}</td>
              <td className="px-4 py-3">{u.active ? <Badge tone="green">Active</Badge> : <Badge>Disabled</Badge>}</td>
            </tr>
          ))}
        </Table>
        <Card title="Add a staff account">
          <ActionForm action={createUser}>
            <Grid>
              <Input label="Full name" name="name" required />
              <Input label="Email" name="email" type="email" required />
              <Select label="Role" name="role" defaultValue="STAFF" options={[['STAFF', 'Staff'], ['ADMIN', 'Admin']]} />
              <Input label="Temporary password" name="password" type="text" required minLength={8} hint="At least 8 characters. Share it privately." autoComplete="off" />
            </Grid>
            <div><SubmitButton>Create account</SubmitButton></div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
