import type { Scorecard } from "../types";

const SUFFICIENCY = [
  { key: "confirmed", label: "Подтверждено", color: "bg-emerald-500" },
  { key: "partial", label: "Частично", color: "bg-amber-500" },
  { key: "not_demonstrated", label: "Не раскрыто", color: "bg-slate-400" },
  { key: "no_data", label: "Данных нет", color: "bg-sky-500" },
] as const;

export default function ScorecardSummary({ scorecard }: { scorecard: Scorecard }) {
  const rows = scorecard.rows;
  const counts = SUFFICIENCY.map((item) => ({
    ...item,
    value: rows.filter((row) => row.sufficiency === item.key).length,
  }));
  const disputed = rows.filter((row) => row.disputed).length;
  const hinted = rows.filter((row) => row.provenance === "hinted").length;

  return (
    <div className="card p-6">
      <h2 className="text-base font-semibold">Итоги по компетенциям</h2>
      <p className="mt-1 text-sm text-slate-500">Компетенций: {rows.length}</p>
      {rows.length > 0 && (
        <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          {counts.filter((item) => item.value > 0).map((item) => (
            <div key={item.key} className={item.color} style={{ width: `${item.value / rows.length * 100}%` }} />
          ))}
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {counts.map((item) => (
          <div key={item.key} className="flex items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${item.color}`} />
            <span className="text-slate-600">{item.label}</span>
            <span className="font-semibold tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>
      {(hinted > 0 || disputed > 0) && (
        <p className="mt-4 text-xs text-slate-500">
          {hinted > 0 && `После подсказки: ${hinted}`}
          {hinted > 0 && disputed > 0 && " · "}
          {disputed > 0 && `Спорных выводов: ${disputed}`}
        </p>
      )}
    </div>
  );
}
