import type { ApproachMetrics, EvaluationResult, Sufficiency } from "../types";
import { Spinner } from "./ui";

const METRICS: { key: keyof ApproachMetrics; label: string; better: "low" | "high" }[] = [
  { key: "unsupported_conclusions", label: "Компетенции с неподтверждённым выводом", better: "low" },
  { key: "preserved_caveats", label: "Компетенции с учтёнными ограничениями", better: "high" },
];

const STATUS: Record<Sufficiency, string> = {
  confirmed: "Подтверждено",
  partial: "Частично",
  not_demonstrated: "Не раскрыто",
  no_data: "Данных нет",
};

function Bar({ value, max, good }: { value: number; max: number; good: boolean }) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="h-2 w-full rounded-full bg-slate-100">
      <div
        className={`h-2 rounded-full ${good ? "bg-emerald-500" : "bg-rose-400"}`}
        style={{ width: `${Math.max(width, value > 0 ? 8 : 0)}%` }}
      />
    </div>
  );
}

export default function EvaluationView({ result, busy, error, onRun }: {
  result: EvaluationResult | null;
  busy: boolean;
  error: string | null;
  onRun: () => void;
}) {
  const baselineRows = new Map(
    result?.baseline_scorecard.rows.map((row) => [row.competency_id, row]) ?? [],
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Сравнение мультиагентной системы с одним LLM-вызовом на том же интервью и рубрике.
        Результат сохраняется вместе с разбором.
      </p>
      {!result && (
        <button className="btn-primary" onClick={onRun} disabled={busy}>
          {busy ? <Spinner label="Считаем" /> : "Сравнить подходы"}
        </button>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}

      {result && (
        <>
          <div className="card p-5 text-sm text-slate-700">{result.summary}</div>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Проверка</th>
                  <th className="px-5 py-3">Мультиагент ({result.multi_agent.rows})</th>
                  <th className="px-5 py-3">Один вызов ({result.baseline.rows})</th>
                </tr>
              </thead>
              <tbody>
                {METRICS.map((metric) => {
                  const ma = result.multi_agent[metric.key] as number;
                  const base = result.baseline[metric.key] as number;
                  const max = Math.max(ma, base, 1);
                  const maGood =
                    metric.better === "low" ? ma <= base : ma >= base;
                  const baseGood =
                    metric.better === "low" ? base <= ma : base >= ma;
                  return (
                    <tr key={metric.key} className="border-t border-slate-100">
                      <td className="px-5 py-3 font-medium">{metric.label}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 font-bold">{ma}</span>
                          <Bar value={ma} max={max} good={maGood} />
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 font-bold">{base}</span>
                          <Bar value={base} max={max} good={baseGood} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Числа показывают количество компетенций, где сработали проверки по эпизодам
            интервью. Проверки могут пересекаться и не обязаны давать сумму компетенций.
            Спорных выводов отмечено: {result.multi_agent.flagged_disputes} в карточке,
            {" "}{result.baseline.flagged_disputes} в ответе одного вызова.
          </p>
          <div className="card overflow-x-auto">
            <div className="px-5 py-4 font-semibold">По компетенциям</div>
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Компетенция из карточки</th>
                  <th className="px-5 py-3">Мультиагент</th>
                  <th className="px-5 py-3">Один вызов</th>
                </tr>
              </thead>
              <tbody>
                {result.multi_agent_scorecard.rows.map((row) => {
                  const baseline = baselineRows.get(row.competency_id);
                  return (
                    <tr key={row.competency_id} className="border-t border-slate-100">
                      <td className="px-5 py-3 font-medium">{row.name}</td>
                      <td className="px-5 py-3">{STATUS[row.sufficiency]}</td>
                      <td className="px-5 py-3">
                        {baseline ? STATUS[baseline.sufficiency] : "Не оценено"}
                      </td>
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
