import { CongregationListenPage } from "@/components/CongregationListenPage";
import {
  CongregationMessage,
  congregationPageMessage,
} from "@/components/CongregationMessage";
import {
  getOperatorGuidePath,
  getTranslationCaptionUrl,
  getTranslationListenUrl,
} from "@/lib/audienceUrl";
import { loadPublicChurchPage } from "@/lib/publicChurchPage";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

type CongregationChurchPageProps = {
  params: Promise<{ church: string }>;
};

export async function generateMetadata({
  params,
}: CongregationChurchPageProps): Promise<Metadata> {
  const { church } = await params;
  const result = await loadPublicChurchPage(church, "listener");
  const name = result.status === "ready" ? result.church.name : "";

  return {
    title: name ? `${name} · 手机收听` : "手机收听 · Church Translation",
    description: name
      ? `Scan a QR code to hear or read live translation at ${name}.`
      : "Scan a QR code to hear or read live translation.",
  };
}

export default async function CongregationChurchPage({
  params,
}: CongregationChurchPageProps) {
  const { church } = await params;
  const result = await loadPublicChurchPage(church, "listener");

  if (result.status === "redirect") {
    redirect(result.path);
  }

  if (result.status !== "ready") {
    const message = congregationPageMessage(result.status);
    return <CongregationMessage title={message.title} body={message.body} />;
  }

  return (
    <CongregationListenPage
      churchName={result.church.name}
      listenUrl={getTranslationListenUrl(result.origin, result.church.slug)}
      originalUrl={getTranslationCaptionUrl(
        result.origin,
        result.church.slug,
        "original"
      )}
      translationUrl={getTranslationCaptionUrl(
        result.origin,
        result.church.slug,
        "translation"
      )}
      operatorGuidePath={getOperatorGuidePath(result.church.slug)}
    />
  );
}
