import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import type { Scorecard } from "../types";

const SUFFICIENCY = [
  { key: "confirmed", label: "Подтверждено", color: "#10b981" },
  { key: "partial", label: "Частично", color: "#f59e0b" },
  { key: "not_demonstrated", label: "Не раскрыто", color: "#94a3b8" },
  { key: "no_data", label: "Данных нет", color: "#38bdf8" },
];

function Stat({ value, label, tone }: { value: number; label: string; tone: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <div className={`text-2xl font-black ${tone}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

export default function ScorecardSummary({ scorecard }: { scorecard: Scorecard }) {
  const rows = scorecard.rows;
  const counts = SUFFICIENCY.map((s) => ({
    ...s,
    value: rows.filter((r) => r.sufficiency === s.key).length,
  }));
  const data = counts.filter((c) => c.value > 0);
  const disputed = rows.filter((r) => r.disputed).length;
  const hinted = rows.filter((r) => r.provenance === "hinted").length;

  return (
    <div className="card p-6">
      <div className="grid items-center gap-6 md:grid-cols-[180px_1fr]">
        <div className="relative h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                innerRadius={52}
                outerRadius={74}
                paddingAngle={2}
                stroke="none"
              >
                {data.map((d) => (
                  <Cell key={d.key} fill={d.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-black">{rows.length}</span>
            <span className="text-xs text-slate-400">компетенций</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat value={counts[0].value} label="Подтверждено" tone="text-emerald-600" />
            <Stat value={counts[1].value} label="Частично" tone="text-amber-600" />
            <Stat value={counts[2].value} label="Не раскрыто" tone="text-slate-500" />
            <Stat value={counts[3].value} label="Данных нет" tone="text-sky-600" />
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            <span>Из них после подсказки: {hinted}</span>
            <span>Помечено спорными: {disputed}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
