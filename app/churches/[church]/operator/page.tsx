import { CongregationPublicChrome } from "@/components/CongregationPublicChrome";
import {
  CongregationMessage,
  congregationPageMessage,
} from "@/components/CongregationMessage";
import { OperatorSetupGuide } from "@/components/OperatorSetupGuide";
import { getCongregationPagePath } from "@/lib/audienceUrl";
import { loadPublicChurchPage } from "@/lib/publicChurchPage";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

type OperatorGuidePageProps = {
  params: Promise<{ church: string }>;
};

export async function generateMetadata({
  params,
}: OperatorGuidePageProps): Promise<Metadata> {
  const { church } = await params;
  const result = await loadPublicChurchPage(church, "operator");
  const name = result.status === "ready" ? result.church.name : "";

  return {
    title: name ? `${name} · 同工操作` : "同工操作 · Church Translation",
    description: name
      ? `Sunday setup for the ${name} live translation operator.`
      : "Sunday setup for the live translation operator.",
  };
}

export default async function ChurchOperatorGuidePage({
  params,
}: OperatorGuidePageProps) {
  const { church } = await params;
  const result = await loadPublicChurchPage(church, "operator");

  if (result.status === "redirect") {
    redirect(result.path);
  }

  if (result.status !== "ready") {
    const message = congregationPageMessage(result.status);
    return <CongregationMessage title={message.title} body={message.body} />;
  }

  return (
    <CongregationPublicChrome
      churchName={result.church.name}
      title="同工操作"
      englishTitle="Operator setup"
    >
      <OperatorSetupGuide
        loginUrl={`${result.origin}/login`}
        listenerHref={getCongregationPagePath(result.church.slug)}
      />
    </CongregationPublicChrome>
  );
}
