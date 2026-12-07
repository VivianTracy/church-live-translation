import type { ReactNode } from "react";

const pageFont =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", var(--font-geist-sans), sans-serif';

type CongregationPublicChromeProps = {
  churchName: string;
  title: string;
  englishTitle: string;
  children: ReactNode;
};

export function CongregationPublicChrome({
  churchName,
  title,
  englishTitle,
  children,
}: CongregationPublicChromeProps) {
  return (
    <div
      className="min-h-screen bg-stone-50 text-slate-900"
      style={{ fontFamily: pageFont }}
    >
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-3xl px-5 py-10 text-center sm:py-14">
          <p className="text-sm font-semibold tracking-wide text-emerald-200">
            {churchName}
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="mt-2 text-2xl text-slate-200">{englishTitle}</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-5 py-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}
