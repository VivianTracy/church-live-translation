import { CongregationPublicChrome } from "@/components/CongregationPublicChrome";
import { CongregationQrCard } from "@/components/CongregationQrCard";
import Link from "next/link";

type CongregationListenPageProps = {
  churchName: string;
  listenUrl: string;
  originalUrl: string;
  translationUrl: string;
  operatorGuidePath: string;
};

export function CongregationListenPage({
  churchName,
  listenUrl,
  originalUrl,
  translationUrl,
  operatorGuidePath,
}: CongregationListenPageProps) {
  return (
    <CongregationPublicChrome
      churchName={churchName}
      title="手机收听"
      englishTitle="Listen on your phone"
    >
        <section className="space-y-3 text-base leading-relaxed" lang="zh-Hans">
          <h2 className="text-2xl font-bold text-slate-900">用二维码收听或阅读</h2>
          <p>
            主日崇拜时，讲道会实时翻译。请用手机相机扫描下面的二维码。不必登录，也可以用自己的手机流量，不必连接教会
            Wi-Fi。
          </p>
          <p>翻译开始之前，页面会显示等待。开始之后，听的页面会显示 LIVE。</p>
        </section>

        <section className="space-y-3 text-base leading-relaxed" lang="en">
          <h2 className="text-2xl font-bold text-slate-900">
            Use a QR code to listen or read
          </h2>
          <p>
            During Sunday worship, the sermon is translated live. Scan a code
            below with your phone camera. You do not sign in, and mobile data
            works. You do not need the church Wi-Fi.
          </p>
          <p>
            Before translation starts, the page waits. When it starts, the
            listen page says LIVE.
          </p>
        </section>

        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["打开相机", "Open the camera"],
            ["对准二维码", "Point at the code"],
            ["点开出现的链接", "Tap the link that appears"],
          ].map(([chinese, english], index) => (
            <li
              key={english}
              className="rounded-2xl bg-white px-4 py-4 text-center ring-1 ring-slate-200"
            >
              <p className="text-sm font-bold text-emerald-800">{index + 1}</p>
              <p className="mt-1 font-semibold" lang="zh-Hans">
                {chinese}
              </p>
              <p lang="en">{english}</p>
            </li>
          ))}
        </ol>

        <CongregationQrCard
          url={listenUrl}
          title="听翻译"
          englishTitle="Hear the translation"
          detail="打开后等到 LIVE，再点 Tap to Listen。iPhone 必须先点一下才会出声。建议戴耳机。"
          englishDetail="Wait until the page says LIVE, then tap Tap to Listen. An iPhone stays silent until that tap. Headphones help."
          prominent
        />

        <div className="grid gap-6 sm:grid-cols-2">
          <CongregationQrCard
            url={translationUrl}
            title="看翻译"
            englishTitle="Read the translation"
            detail="给需要阅读翻译的人。耳机仍会继续播放。"
            englishDetail="For anyone who needs to read the translation. Headsets keep playing."
          />
          <CongregationQrCard
            url={originalUrl}
            title="看原文"
            englishTitle="Read what was spoken"
            detail="讲员正在说的语言，方便对照或帮助听力。"
            englishDetail="The language being spoken, for anyone following along or who needs help hearing."
          />
        </div>

        <p className="text-center text-sm text-slate-600">
          如果本页已经在您的手机上，直接点绿色按钮即可。
          <span lang="en">
            {" "}
            If this page is already on your phone, tap the green button.
          </span>
        </p>

        <p className="text-center text-sm">
          <Link
            href={operatorGuidePath}
            className="font-medium text-emerald-800 hover:underline"
          >
            同工操作说明 Operator setup
          </Link>
        </p>
    </CongregationPublicChrome>
  );
}
