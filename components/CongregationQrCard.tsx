import { LiveUrlQrCode } from "@/components/LiveUrlQrCode";

type CongregationQrCardProps = {
  url: string;
  title: string;
  englishTitle: string;
  detail: string;
  englishDetail: string;
  prominent?: boolean;
};

export function CongregationQrCard({
  url,
  title,
  englishTitle,
  detail,
  englishDetail,
  prominent = false,
}: CongregationQrCardProps) {
  return (
    <article className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
      <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-lg font-semibold text-slate-700">{englishTitle}</p>
      <p className="mt-3 text-base leading-relaxed text-slate-600" lang="zh-Hans">
        {detail}
      </p>
      <p className="mt-1 text-base leading-relaxed text-slate-600" lang="en">
        {englishDetail}
      </p>

      <div className="mt-5">
        <LiveUrlQrCode url={url} size={prominent ? 220 : 180} />
      </div>

      <a
        href={url}
        aria-label={`${title} ${englishTitle}. 在这台手机上打开 Open on this phone`}
        className="mt-5 flex min-h-14 w-full flex-wrap items-center justify-center gap-x-2 rounded-2xl bg-emerald-700 px-5 py-4 text-center text-lg font-bold text-white hover:bg-emerald-800"
      >
        <span lang="zh-Hans">在这台手机上打开</span>
        <span className="font-normal" aria-hidden="true">
          ·
        </span>
        <span lang="en">Open on this phone</span>
      </a>

      <p className="mt-3 break-all text-sm text-emerald-800">
        <a href={url} className="font-medium hover:underline">
          {url}
        </a>
      </p>
    </article>
  );
}
