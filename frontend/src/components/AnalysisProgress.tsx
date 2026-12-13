import { useEffect, useState } from "react";

export default function AnalysisProgress() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card p-6" role="status">
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
        <div>
          <h2 className="font-semibold">Анализируем интервью</h2>
          <p className="mt-1 text-sm text-slate-500">
            Это может занять несколько минут. Прошло {elapsed} с.
          </p>
        </div>
      </div>
    </div>
  );
}
