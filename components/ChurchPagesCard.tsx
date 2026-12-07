"use client";

import { useEffect, useState } from "react";

type AudienceUrlResponse = {
  congregationUrl?: string | null;
  operatorGuideUrl?: string | null;
};

type ChurchPageLink = {
  title: string;
  detail: string;
  url: string;
};

export function ChurchPagesCard() {
  const [pages, setPages] = useState<ChurchPageLink[] | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void fetch("/api/audience-url")
      .then((response) => response.json() as Promise<AudienceUrlResponse>)
      .then((data) => {
        if (cancelled) {
          return;
        }

        const links: ChurchPageLink[] = [];

        if (data.congregationUrl) {
          links.push({
            title: "Listener page",
            detail:
              "QR codes to hear the translation, read the translation, and read what was spoken.",
            url: data.congregationUrl,
          });
        }

        if (data.operatorGuideUrl) {
          links.push({
            title: "Operator setup",
            detail: "Sunday steps for the volunteer who starts translation.",
            url: data.operatorGuideUrl,
          });
        }

        setPages(links);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setPages([]);
          setLoaded(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">Church pages</h2>
        <p className="mt-1 text-sm text-slate-600">
          Bookmark these two addresses, or add them to the church website.
        </p>
      </div>

      {!loaded ? (
        <p className="text-sm text-slate-500">Loading church pages…</p>
      ) : null}

      {loaded && pages && pages.length > 0
        ? pages.map((page) => (
            <div key={page.title} className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">{page.title}</h3>
              <p className="text-sm text-slate-600">{page.detail}</p>
              <a
                href={page.url}
                className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-emerald-800 break-all ring-1 ring-slate-200 hover:bg-emerald-50"
              >
                {page.url}
              </a>
            </div>
          ))
        : null}

      {loaded && pages && pages.length === 0 ? (
        <p className="text-sm text-slate-600">
          Sign in with this church’s account to see the two page addresses.
        </p>
      ) : null}
    </section>
  );
}
