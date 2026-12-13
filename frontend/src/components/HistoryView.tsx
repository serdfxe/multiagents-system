import { useEffect, useState } from "react";

import { api } from "../api";
import type { SessionSummary } from "../types";
import { Spinner } from "./ui";

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS: Record<string, string> = {
  ready: "Готово",
  pending: "В работе",
  failed: "Ошибка анализа",
};

export default function HistoryView({
  onOpen,
}: {
  onOpen: (id: number) => Promise<void>;
}) {
  const [items, setItems] = useState<SessionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);

  const load = () => {
    setError(null);
    api
      .listSessions()
      .then(setItems)
      .catch((e) => setError(String(e)));
  };

  useEffect(() => {
    load();
  }, []);

  if (error && !items) return (
    <div className="space-y-3">
      <p className="text-sm text-rose-600">Не удалось загрузить историю: {error}</p>
      <button className="btn-ghost" onClick={load}>Повторить</button>
    </div>
  );
  if (!items) return <Spinner label="Загрузка истории" />;

  if (items.length === 0) {
    return (
      <div className="card p-8 text-center text-sm text-slate-500">
        Разборов пока нет.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">История разборов</h2>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {items.map((item) => (
        <button
          key={item.id}
          onClick={async () => {
            setOpeningId(item.id);
            try {
              await onOpen(item.id);
            } catch (e) {
              setError(e instanceof Error ? e.message : String(e));
            } finally {
              setOpeningId(null);
            }
          }}
          disabled={openingId !== null}
          className="card flex w-full items-center justify-between gap-4 p-5 text-left transition hover:border-brand-500 hover:shadow-md"
        >
          <div>
            <div className="font-bold">
              {item.role || "Без роли"}{" "}
              <span className="font-normal text-slate-400">{item.level}</span>
            </div>
            <div className="text-sm text-slate-500">{item.title || "—"}</div>
            <div className="mt-1 text-xs text-slate-400">
              {item.competencies} компетенций · {formatDate(item.created_at)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`tag ${
                item.status === "ready"
                  ? "bg-emerald-100 text-emerald-700"
                  : item.status === "failed"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {STATUS[item.status] ?? item.status}
            </span>
            {openingId === item.id ? (
              <Spinner />
            ) : (
              <span className="text-brand-600">→</span>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}
