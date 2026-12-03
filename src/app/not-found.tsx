import { Compass } from 'lucide-react';
import { SitePage } from '@/components/SitePage';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <SitePage>
      <div className="wrap grid min-h-[60vh] place-items-center py-16 text-center">
        <div className="max-w-[520px]">
          <Compass size={56} className="mx-auto text-ocean-500" aria-hidden />
          <h1 className="mt-4 text-[34px] font-extrabold tracking-[-0.8px] text-navy-900">Off course: page not found</h1>
          <p className="mt-2 text-ink-muted">The page may have moved, or the course or job is no longer listed.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><a href="/" className="btn btn-primary">Back to home</a><a href="/courses" className="btn btn-outline">Find a course</a><a href="/jobs" className="btn btn-outline">Browse jobs</a></div>
        </div>
      </div>
    </SitePage>
  );
}
