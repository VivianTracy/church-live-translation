import {
  groupTranscriptLines,
  shouldSaveSessionTranscript,
  cleanTranscriptLine,
} from "@/lib/sessionTranscript";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { isSessionEventId } from "@/lib/translationUsage";

const sessionChurchCache = new Map<string, string>();

type LineRow = {
  track: string;
  language_label: string;
  body: string;
};

type SavedTranscript = {
  id: string;
};

export type FinishedSessionTranscript = {
  saved: boolean;
};

function adminClient() {
  return createSupabaseAdminClient();
}

async function sessionBelongsToChurch(
  sessionEventId: string,
  churchId: string
): Promise<boolean> {
  const cached = sessionChurchCache.get(sessionEventId);

  if (cached) {
    return cached === churchId;
  }

  const { data, error } = await adminClient()
    .from("translation_session_events")
    .select("church_id")
    .eq("id", sessionEventId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (data?.church_id !== churchId) {
    return false;
  }

  if (sessionChurchCache.size > 100) {
    sessionChurchCache.clear();
  }

  sessionChurchCache.set(sessionEventId, churchId);
  return true;
}

export async function appendSessionTranscriptLine(input: {
  churchId: string;
  sessionEventId: string;
  track: string;
  languageLabel: string;
  text: string;
}): Promise<void> {
  if (!isSupabaseAdminConfigured() || !isSessionEventId(input.sessionEventId)) {
    return;
  }

  const body = cleanTranscriptLine(input.text);

  if (!body || !(await sessionBelongsToChurch(input.sessionEventId, input.churchId))) {
    return;
  }

  const { error } = await adminClient().from("translation_transcript_lines").insert({
    session_event_id: input.sessionEventId,
    church_id: input.churchId,
    track: input.track.slice(0, 40),
    language_label: input.languageLabel.trim().slice(0, 40),
    body,
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function deleteTranscriptLines(
  sessionEventId: string,
  churchId: string
): Promise<void> {
  const { error } = await adminClient()
    .from("translation_transcript_lines")
    .delete()
    .eq("session_event_id", sessionEventId)
    .eq("church_id", churchId);

  if (error) {
    throw new Error(error.message);
  }
}

async function loadTranscriptLines(
  sessionEventId: string,
  churchId: string
): Promise<LineRow[]> {
  const rows: LineRow[] = [];
  const pageSize = 1000;

  for (let from = 0; from < 20_000; from += pageSize) {
    const { data, error } = await adminClient()
      .from("translation_transcript_lines")
      .select("track, language_label, body")
      .eq("session_event_id", sessionEventId)
      .eq("church_id", churchId)
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(error.message);
    }

    const page = (data ?? []) as LineRow[];
    rows.push(...page);

    if (page.length < pageSize) {
      break;
    }
  }

  return rows;
}

async function loadSavedTranscript(
  sessionEventId: string,
  churchId: string
): Promise<SavedTranscript | null> {
  const { data, error } = await adminClient()
    .from("translation_session_transcripts")
    .select("id")
    .eq("session_event_id", sessionEventId)
    .eq("church_id", churchId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.id) {
    return null;
  }

  return data as SavedTranscript;
}

async function sessionStartedAt(
  sessionEventId: string,
  churchId: string
): Promise<string | null> {
  const { data, error } = await adminClient()
    .from("translation_session_events")
    .select("created_at")
    .eq("id", sessionEventId)
    .eq("church_id", churchId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return typeof data?.created_at === "string" ? data.created_at : null;
}

export async function finishSessionTranscript(input: {
  sessionEventId: string;
  churchId: string;
  durationSeconds: number;
}): Promise<FinishedSessionTranscript> {
  if (!isSupabaseAdminConfigured() || !isSessionEventId(input.sessionEventId)) {
    return { saved: false };
  }

  const startedAt = await sessionStartedAt(input.sessionEventId, input.churchId);

  if (!startedAt) {
    return { saved: false };
  }

  if (!shouldSaveSessionTranscript(input.durationSeconds)) {
    await deleteTranscriptLines(input.sessionEventId, input.churchId);
    return { saved: false };
  }

  const saved = await loadSavedTranscript(input.sessionEventId, input.churchId);

  if (!saved) {
    const lines = await loadTranscriptLines(input.sessionEventId, input.churchId);
    const tracks = groupTranscriptLines(
      lines.map((line) => ({
        track: line.track,
        languageLabel: line.language_label,
        body: line.body,
      }))
    );

    if (tracks.length === 0) {
      return { saved: false };
    }

    const { data, error } = await adminClient()
      .from("translation_session_transcripts")
      .insert({
        session_event_id: input.sessionEventId,
        church_id: input.churchId,
        duration_seconds: input.durationSeconds,
        tracks,
      })
      .select("id")
      .single();

    if (error?.code === "23505") {
      const existing = await loadSavedTranscript(input.sessionEventId, input.churchId);

      if (!existing) {
        throw new Error(error.message);
      }
    } else if (error || !data?.id) {
      throw new Error(error?.message ?? "Could not save the transcript.");
    }
  }

  await deleteTranscriptLines(input.sessionEventId, input.churchId);
  return { saved: true };
}
