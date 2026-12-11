import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { Card, Grid, Input, Textarea } from '@/components/admin/fields';
import { ActionForm, ImageField, SubmitButton } from '@/components/admin/form';
import { requirePartner } from '@/lib/partnerAuth';
import { saveProfile } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Institute profile · Partner portal', robots: { index: false, follow: false } };

export default async function ProfilePage() {
  const p = await requirePartner();
  const i = p.institute;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.5px] text-navy-900">Institute profile</h1>
          <p className="mt-1 max-w-[720px] text-sm text-ink-muted">This is your page on the website. After you save, it says the details came from the institute, with today’s date.</p>
        </div>
        {i.published && <a href={`/institutes/${i.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-bold text-ocean-600">View your page<ExternalLink size={14} aria-hidden /></a>}
      </div>
      <Card title="Fixed details">
        <dl className="grid gap-x-6 gap-y-3 text-sm min-[641px]:grid-cols-3">
          {[['Name', i.name], ['MTI number', i.mtiNumber ?? '—'], ['City', `${i.city}, ${i.state}`]].map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-[0.4px] text-ink-muted">{k}</dt><dd className="font-semibold text-navy-900">{v}</dd></div>)}
        </dl>
        <p className="mt-3 text-xs text-ink-muted">These match your DG Shipping approval. To change them, <a href="/contact?topic=institute" className="font-bold text-ocean-600">contact us</a>.</p>
      </Card>
      <Card title="Your page">
        <ActionForm action={saveProfile}>
          <Grid>
            <ImageField name="logoUrl" label="Logo" defaultValue={i.logoUrl} endpoint="/api/partners/upload" hint="Square works best. JPG, PNG or WebP, up to 5 MB." />
            <ImageField name="coverUrl" label="Campus photo" defaultValue={i.coverUrl} endpoint="/api/partners/upload" hint="A wide photo of your campus, simulator or training ship." />
            <Textarea label="About the institute" name="about" rows={6} maxLength={3000} defaultValue={i.about ?? ''} placeholder="What makes your institute a good choice: simulators, faculty, hostel, placement record…" />
            <Textarea label="Facilities" name="facilities" rows={3} defaultValue={i.facilities.join('\n')} hint="One per line, e.g. Full mission bridge simulator" />
            <Input label="Institute phone" name="phone" required defaultValue={i.phone ?? ''} />
            <Input label="Institute email" name="email" type="email" defaultValue={i.email ?? ''} />
            <Input label="Website" name="website" defaultValue={i.website ?? ''} placeholder="www.institute.com" />
            <Input label="Year established" name="established" inputMode="numeric" maxLength={4} defaultValue={i.established ?? ''} />
            <Input label="Address" name="address" maxLength={300} defaultValue={i.address ?? ''} wide />
          </Grid>
          <div><SubmitButton>Save profile</SubmitButton></div>
        </ActionForm>
      </Card>
    </div>
  );
}
