import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { Download, Link2, Mail, MessageCircle, Phone } from 'lucide-react';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, Card, PageHeader, Select, Textarea, btn } from '@/components/admin/fields';
import { ActionForm, ConfirmButton, SubmitButton } from '@/components/admin/form';
import { fmtDate } from '@/lib/utils';
import { DETAIL_LABEL, STATUS_TONE, TYPE_LABEL } from '../meta';
import { deleteEnquiry, updateEnquiry } from '../actions';

export default async function EnquiryPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const e = await db.query.enquiries.findFirst({ where: eq(schema.enquiries.id, params.id), with: { courseType: true, job: true } });
  if (!e) notFound();
  const staff = await db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users).where(eq(schema.users.active, true)).orderBy(asc(schema.users.name));
  const wa = e.phone.replace(/[^\d]/g, '');
  return (
    <>
      <a href="/admin/enquiries" className="mb-3 inline-block text-sm font-bold text-ocean-600">← All enquiries</a>
      <PageHeader title={e.name} sub={`${TYPE_LABEL[e.type]} · received ${fmtDate(e.createdAt)}`}>
        <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
        {user.role === 'ADMIN' && <ConfirmButton action={deleteEnquiry.bind(null, e.id)} confirmText="Delete this enquiry permanently?" />}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid content-start gap-6">
          <Card title="Contact">
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${e.phone}`} className={btn.outline}><Phone size={16} aria-hidden />{e.phone}</a>
              <a href={`https://wa.me/${wa.length === 10 ? '91' + wa : wa}`} target="_blank" rel="noreferrer" className={btn.outline}><MessageCircle size={16} aria-hidden />WhatsApp</a>
              {e.email && <a href={`mailto:${e.email}`} className={btn.outline}><Mail size={16} aria-hidden />{e.email}</a>}
            </div>
            {(e.attachmentPath || e.details.docklockLink) && <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              {e.attachmentPath && <a href={`/api/admin/enquiries/${e.id}/cv`} className={btn.primary}><Download size={16} aria-hidden />Download CV ({e.attachmentName})</a>}
              {e.details.docklockLink && <a href={e.details.docklockLink} target="_blank" rel="noopener noreferrer" className={btn.outline}><Link2 size={16} aria-hidden />Open DockLock documents</a>}
            </div>}
          </Card>
          <Card title="Details">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {e.courseType && <div><dt className="text-xs font-bold text-ink-muted">Course (catalogue)</dt><dd className="font-semibold text-navy-900">{e.courseType.title}</dd></div>}
              {e.job && <div><dt className="text-xs font-bold text-ink-muted">Job</dt><dd className="font-semibold text-navy-900"><a href={`/admin/jobs/${e.job.id}`} className="hover:text-ocean-600">{e.job.title} · {e.job.company}</a></dd></div>}
              {Object.entries(e.details).filter(([k]) => !(k === 'position' && e.job) && k !== 'docklockLink').map(([k, v]) => <div key={k}><dt className="text-xs font-bold text-ink-muted">{DETAIL_LABEL[k] ?? k}</dt><dd className="font-semibold text-navy-900">{v}</dd></div>)}
            </dl>
            {e.message && <><h3 className="mb-1 mt-5 text-xs font-bold text-ink-muted">Message</h3><p className="whitespace-pre-line text-sm text-navy-900">{e.message}</p></>}
          </Card>
        </div>
        <Card title="Follow-up" className="self-start">
          <ActionForm action={updateEnquiry.bind(null, e.id)}>
            <Select label="Status" name="status" defaultValue={e.status} options={[['NEW', 'New'], ['CONTACTED', 'Contacted'], ['CLOSED', 'Closed']]} />
            <Select label="Assigned to" name="assignedToId" defaultValue={e.assignedToId ?? ''} options={[['', 'Nobody'], ...staff.map((s) => [s.id, s.name] as [string, string])]} />
            <Textarea label="Internal notes" name="notes" rows={5} defaultValue={e.notes ?? ''} hint="Only staff can see these." />
            <SubmitButton>Save</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
