'use client';
import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { CheckCircle2, Star } from 'lucide-react';
import { submitReview, type ReviewState } from './reviewAction';

const input = 'block w-full rounded-md border-2 border-line bg-white px-3.5 py-2.5 font-semibold text-navy-900 outline-none focus:border-ocean-500';

function Submit() { const { pending } = useFormStatus(); return <button disabled={pending} className="btn btn-primary disabled:opacity-60">{pending ? 'Sending…' : 'Submit review'}</button>; }

export function ReviewForm({ instituteId, courses }: { instituteId: string; courses: { id: string; title: string }[] }) {
  const [state, action] = useFormState<ReviewState, FormData>(submitReview.bind(null, instituteId), null);
  const [stars, setStars] = useState(0);
  if (state?.ok) return <p className="flex items-center gap-2 rounded-md bg-success-bg p-4 font-bold text-success"><CheckCircle2 aria-hidden />Thank you. Your review will appear once our team has checked it.</p>;
  return (
    <form action={action} className="grid gap-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <fieldset><legend className="mb-1 text-sm font-bold text-navy-900">Your rating</legend>
        <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer"><input type="radio" name="rating" value={n} className="peer sr-only" onChange={() => setStars(n)} />
            <Star size={30} className={`transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ocean-500 ${n <= stars ? 'fill-accent-500 text-accent-500' : 'text-line-strong'}`} aria-hidden /><span className="sr-only">{n} star{n > 1 ? 's' : ''}</span></label>))}</div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label><span className="mb-1 block text-sm font-bold text-navy-900">Your name</span><input name="name" required maxLength={80} className={input} /></label>
        <label><span className="mb-1 block text-sm font-bold text-navy-900">Email <span className="font-semibold text-ink-muted">(optional, never shown)</span></span><input name="email" type="email" className={input} /></label>
      </div>
      {courses.length > 0 && <label><span className="mb-1 block text-sm font-bold text-navy-900">Course you took <span className="font-semibold text-ink-muted">(optional)</span></span><select name="courseTypeId" className={input} defaultValue=""><option value="">Choose…</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
      <label><span className="mb-1 block text-sm font-bold text-navy-900">Title <span className="font-semibold text-ink-muted">(optional)</span></span><input name="title" maxLength={100} className={input} /></label>
      <label><span className="mb-1 block text-sm font-bold text-navy-900">Your experience</span><textarea name="body" required minLength={20} maxLength={2000} rows={4} className={input} placeholder="Training quality, instructors, facilities, placement help…" /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-3"><Submit /><span className="text-xs text-ink-muted">Reviews are checked by our team before they appear.</span></div>
    </form>
  );
}
