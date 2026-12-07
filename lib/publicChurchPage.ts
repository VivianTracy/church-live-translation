import {
  getCongregationPagePath,
  getOperatorGuidePath,
} from "@/lib/audienceUrl";
import { getActiveChurchBySlug, type ListenChurch } from "@/lib/churchListen";
import { isReservedChurchSlug } from "@/lib/churchRegister";
import { parseChurchSlug } from "@/lib/churchSlug";
import { getPublicPageOrigin } from "@/lib/publicPageOrigin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";

export type PublicChurchPage =
  | { status: "invalid" }
  | { status: "redirect"; path: string }
  | { status: "unavailable" }
  | { status: "unknown" }
  | { status: "ready"; church: ListenChurch; origin: string };

export async function loadPublicChurchPage(
  raw: string,
  page: "listener" | "operator"
): Promise<PublicChurchPage> {
  const slug = parseChurchSlug(raw);

  if (!slug || isReservedChurchSlug(slug)) {
    return { status: "invalid" };
  }

  const path =
    page === "listener" ? getCongregationPagePath(slug) : getOperatorGuidePath(slug);
  const here =
    page === "listener"
      ? `/churches/${slug}`
      : `/churches/${slug}/operator`;

  if (path !== here) {
    return { status: "redirect", path };
  }

  if (!isSupabaseAdminConfigured()) {
    return { status: "unavailable" };
  }

  const church = await getActiveChurchBySlug(slug);

  if (!church) {
    return { status: "unknown" };
  }

  return {
    status: "ready",
    church,
    origin: await getPublicPageOrigin(),
  };
}
