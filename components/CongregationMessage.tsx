const pageFont =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", var(--font-geist-sans), sans-serif';

type CongregationMessageProps = {
  title: string;
  body: string;
};

export function CongregationMessage({ title, body }: CongregationMessageProps) {
  return (
    <main
      className="min-h-screen bg-stone-50 px-5 py-10 text-slate-900"
      style={{ fontFamily: pageFont }}
    >
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md flex-col justify-center gap-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
          Church Translation
        </p>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-slate-600">{body}</p>
      </div>
    </main>
  );
}

export function congregationPageMessage(status: "invalid" | "unavailable" | "unknown") {
  if (status === "invalid") {
    return {
      title: "This church page is not valid.",
      body: "Use the link from the operator screen. It includes this church’s brief name.",
    };
  }

  if (status === "unavailable") {
    return {
      title: "Church pages are unavailable.",
      body: "The church list is not configured on this server.",
    };
  }

  return {
    title: "This page is not for a known church.",
    body: "Check the brief name in the link, or ask the operator for this church’s page.",
  };
}
