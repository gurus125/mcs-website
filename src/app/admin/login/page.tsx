import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { currentUser } from '@/lib/auth';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Staff sign in · Marine Consultancy Services', robots: { index: false } };

export default async function LoginPage() {
  if (await currentUser()) redirect('/admin');
  return (
    <main className="grid min-h-screen place-items-center bg-navy-900 px-4">
      <div className="w-full max-w-[400px] rounded-xl bg-white p-8 shadow-lg">
        <Logo />
        <h1 className="mt-6 text-2xl font-extrabold text-navy-900">Staff sign in</h1>
        <p className="mb-6 mt-1 text-sm text-ink-muted">Admin panel for courses, institutes, jobs and enquiries.</p>
        <LoginForm />
      </div>
    </main>
  );
}
