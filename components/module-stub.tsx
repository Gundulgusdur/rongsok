export function ModuleStub({
  title,
  phase,
  description,
}: {
  title: string;
  phase?: 1 | 2 | 3;
  description?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 bg-surface p-8 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {phase ? (
        <span className="mt-2 inline-block rounded-lg border-2 border-ink bg-blue-100 px-3 py-1 text-xs font-bold text-ink shadow-sm">
          Implementasi penuh: Fase {phase}
        </span>
      ) : null}
      {description ? (
        <p className="mx-auto mt-3 max-w-md text-sm text-neutral-500">{description}</p>
      ) : null}
      <p className="mt-3 text-xs text-neutral-400">
        Fondasi (Fase 0) sudah siap â€” modul ini dibangun tahap berikutnya.
      </p>
    </div>
  );
}

