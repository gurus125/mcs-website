export default function NotFound() {
  return (
    <main className="grid min-h-[60vh] place-items-center p-8 text-center">
      <div><h1 className="text-2xl font-extrabold text-navy-900">Not found</h1><p className="mt-2 text-ink-muted">This item may have been deleted.</p><a href="/admin" className="mt-5 inline-flex h-10 items-center rounded-md bg-ocean-500 px-4 text-sm font-bold text-white">Back to dashboard</a></div>
    </main>
  );
}
