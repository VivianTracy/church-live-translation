import { getTranslationListenPath } from "@/lib/churchSlug";
import { getPhoneTranslationListenPath } from "@/lib/translationPhoneLine";
import { getTranslationCaptionPath } from "@/lib/translationCaptionTrack";
import { getTranslationRelayOrigin } from "@/lib/translationRelayUrl";

function getPublicAudienceUrl(origin: string | undefined, path: string): string {
  const configured = getTranslationRelayOrigin();

  if (configured) {
    return `${configured}${path}`;
  }

  if (origin) {
    return `${origin.replace(/\/$/, "")}${path}`;
  }

  return path;
}

export function getTranslationListenUrl(
  origin: string | undefined,
  churchSlug: string
): string {
  return getPublicAudienceUrl(origin, getTranslationListenPath(churchSlug));
}

export function getPhoneTranslationListenUrl(
  origin: string | undefined,
  churchSlug: string,
  lineId: string
): string {
  return getPublicAudienceUrl(
    origin,
    getPhoneTranslationListenPath(churchSlug, lineId)
  );
}

export function getTranslationCaptionUrl(
  origin: string | undefined,
  churchSlug: string,
  track: string
): string {
  return getPublicAudienceUrl(origin, getTranslationCaptionPath(churchSlug, track));
}

/** Public page with the listen, original, and translation QR codes. */
export function getCongregationPagePath(churchSlug: string): string {
  if (churchSlug === "pvccc") {
    return "/pvccc";
  }

  return `/churches/${churchSlug}`;
}

export function getCongregationPageUrl(
  origin: string | undefined,
  churchSlug: string
): string {
  return getPublicAudienceUrl(origin, getCongregationPagePath(churchSlug));
}

/** Public Sunday setup page for the volunteer who starts translation. */
export function getOperatorGuidePath(churchSlug: string): string {
  if (churchSlug === "pvccc") {
    return "/pvccc/operator";
  }

  return `/churches/${churchSlug}/operator`;
}

export function getOperatorGuideUrl(
  origin: string | undefined,
  churchSlug: string
): string {
  return getPublicAudienceUrl(origin, getOperatorGuidePath(churchSlug));
}
