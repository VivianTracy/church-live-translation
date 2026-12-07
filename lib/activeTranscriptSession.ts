import { ACTIVE_TRANSCRIPT_SESSION_HOLD_MS } from "@/lib/sessionTranscript";
import { isSessionEventId } from "@/lib/translationUsage";

let writeGeneration = 0;

function storageKey(churchSlug: string): string {
  return `church-transcript-session:${churchSlug}`;
}

export function saveActiveTranscriptSession(
  churchSlug: string,
  sessionEventId: string
): void {
  if (typeof window === "undefined" || !isSessionEventId(sessionEventId)) {
    return;
  }

  writeGeneration += 1;
  window.localStorage.setItem(storageKey(churchSlug), sessionEventId);
}

export function readActiveTranscriptSession(churchSlug: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(storageKey(churchSlug));
  return value && isSessionEventId(value) ? value : null;
}

/** Leave the id in place briefly so a phone-language window can finish posting. */
export function clearActiveTranscriptSessionLater(churchSlug: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const generation = writeGeneration;
  const key = storageKey(churchSlug);
  const current = window.localStorage.getItem(key);

  window.setTimeout(() => {
    if (writeGeneration !== generation) {
      return;
    }

    if (window.localStorage.getItem(key) === current) {
      window.localStorage.removeItem(key);
    }
  }, ACTIVE_TRANSCRIPT_SESSION_HOLD_MS);
}
