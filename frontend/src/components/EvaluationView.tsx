import type { ApproachMetrics, EvaluationResult, Sufficiency } from "../types";
import { Spinner } from "./ui";

const METRICS: { key: keyof ApproachMetrics; label: string }[] = [
  { key: "unsupported_conclusions", label: "Выводы без достаточных оснований" },
  { key: "preserved_caveats", label: "Учтённые ограничения ответа" },
  { key: "flagged_disputes", label: "Помеченные спорные выводы" },
];

const STATUS: Record<Sufficiency, string> = {
  confirmed: "Подтверждено",
  partial: "Частично",
  not_demonstrated: "Не раскрыто",
  no_data: "Данных нет",
};

export default function EvaluationView({ result, busy, error, onRun }: {
  result: EvaluationResult | null;
  busy: boolean;
  error: string | null;
  onRun: () => void;
}) {
  const baselineRows = new Map(
    result?.baseline_scorecard.rows.map((row) => [row.competency_id, row]) ?? [],
  );
  const changed = result?.multi_agent_scorecard.rows.filter((row) =>
    baselineRows.get(row.competency_id)?.sufficiency !== row.sufficiency,
  ).length ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Сравнение подходов</h2>
        <p className="mt-1 text-sm text-slate-500">
          Агентный разбор и один запрос к модели на одном интервью и одной рубрике.
        </p>
      </div>
      {!result && (
        <button className="btn-primary" onClick={onRun} disabled={busy}>
          {busy ? <Spinner label="Сравниваем" /> : "Запустить сравнение"}
        </button>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}

      {result && (
        <>
          <div className="card p-5">
            <p className="font-medium">Различаются оценки: {changed} из {result.multi_agent_scorecard.rows.length}</p>
            <p className="mt-1 text-sm text-slate-500">
              Разница в оценках сама по себе не означает, что один подход точнее.
            </p>
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Автоматическая проверка</th>
                  <th className="px-5 py-3">Агенты</th>
                  <th className="px-5 py-3">Один запрос</th>
                </tr>
              </thead>
              <tbody>
                {METRICS.map((metric) => (
                  <tr key={metric.key} className="border-t border-slate-100">
                    <td className="px-5 py-3">{metric.label}</td>
                    <td className="px-5 py-3 font-semibold tabular-nums">{result.multi_agent[metric.key] as number}</td>
                    <td className="px-5 py-3 font-semibold tabular-nums">{result.baseline[metric.key] as number}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            Проверка основана на ссылках на реплики и признаках в тексте. Числа не заменяют
            оценку интервьюером и не складываются в общее количество компетенций.
          </p>
          <div className="card overflow-x-auto">
            <h3 className="px-5 py-4 font-semibold">Оценки по компетенциям</h3>
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Компетенция</th>
                  <th className="px-5 py-3">Агенты</th>
                  <th className="px-5 py-3">Один запрос</th>
                </tr>
              </thead>
              <tbody>
                {result.multi_agent_scorecard.rows.map((row) => {
                  const baseline = baselineRows.get(row.competency_id);
                  const differs = baseline?.sufficiency !== row.sufficiency;
                  return (
                    <tr key={row.competency_id} className={`border-t border-slate-100 ${differs ? "bg-amber-50/50" : ""}`}>
                      <td className="px-5 py-3 font-medium">{row.name}</td>
                      <td className="px-5 py-3">{STATUS[row.sufficiency]}</td>
                      <td className="px-5 py-3">{baseline ? STATUS[baseline.sufficiency] : "Нет оценки"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
