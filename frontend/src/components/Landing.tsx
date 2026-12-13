const FEATURES = [
  {
    title: "Выводы с опорой на интервью",
    text: "В карточке видны реплики, на которых основана оценка каждой компетенции.",
  },
  {
    title: "Контекст ответа",
    text: "Отдельно отмечаются ответы после подсказки и опыт, о котором кандидат только рассказал.",
  },
  {
    title: "Что спросить дальше",
    text: "Если данных недостаточно, система предлагает вопросы для следующего этапа.",
  },
];

export default function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-base font-bold tracking-tight text-ink">Interview Copilot</span>
        <button className="btn-ghost" onClick={onStart}>Войти</button>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-20 pt-16 sm:pt-24">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-medium text-brand-700">Разбор интервью</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
            Обратная связь по интервью с проверяемыми основаниями
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
            Добавьте рубрику роли и расшифровку. Система сопоставит ответы с
            компетенциями, покажет основания выводов и вопросы для следующего этапа.
          </p>
          <button className="btn-primary mt-8 px-6 py-3" onClick={onStart}>
            Начать разбор
          </button>
        </div>

        <section className="mt-20 grid gap-4 border-t border-slate-200 pt-8 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="pr-6">
              <h2 className="font-semibold text-ink">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.text}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="mx-auto max-w-5xl border-t border-slate-200 px-6 py-6 text-sm text-slate-500">
        Учебный проект
      </footer>
    </div>
  );
}
