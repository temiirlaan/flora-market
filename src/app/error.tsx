"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap flex min-h-[70dvh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-3xl font-extrabold">Что-то пошло не так</h1>
      <p className="text-muted">Мы уже записали ошибку. Попробуйте ещё раз.</p>
      <button className="btn" onClick={reset}>Повторить</button>
    </div>
  );
}
