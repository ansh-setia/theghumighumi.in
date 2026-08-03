export default function PageSkeleton() {
  return (
    <div className="min-h-[70vh] max-w-6xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-8">
      <div className="h-10 w-48 bg-muted/60 rounded-xl" />
      <div className="h-64 w-full bg-muted/40 rounded-3xl" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="h-40 bg-muted/40 rounded-2xl" />
        <div className="h-40 bg-muted/40 rounded-2xl" />
        <div className="h-40 bg-muted/40 rounded-2xl" />
      </div>
    </div>
  );
}
