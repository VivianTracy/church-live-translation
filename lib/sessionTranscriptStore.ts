import { sendSessionTranscriptEmail, transcriptEmailConfig } from "@/lib/sessionTranscriptEmail";
import {
  formatSessionTranscriptEmail,
  formatTranscriptWhen,
  groupTranscriptLines,
  isTranscriptEmail,
  readTranscriptTracks,
  shouldSaveSessionTranscript,
  cleanTranscriptLine,
  type TranscriptTrack,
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
  email_sent_at: string | null;
  tracks: unknown;
  duration_seconds: number;
};

export type FinishedSessionTranscript = {
  saved: boolean;
  emailed: boolean;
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
    .select("id, email_sent_at, tracks, duration_seconds")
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

async function emailSavedTranscript(input: {
  saved: SavedTranscript;
  churchName: string;
  email: string;
  whenLabel: string;
  durationSeconds: number;
  tracks: TranscriptTrack[];
}): Promise<boolean> {
  const email = input.email.trim();

  if (!isTranscriptEmail(email)) {
    return false;
  }

  if (!transcriptEmailConfig()) {
    console.error(
      "Transcript saved but email was not sent. Set RESEND_API_KEY and TRANSCRIPT_FROM_EMAIL."
    );
    return false;
  }

  const claimedAt = new Date().toISOString();
  const { data: claimed, error: claimError } = await adminClient()
    .from("translation_session_transcripts")
    .update({ email_sent_at: claimedAt, sent_to_email: email })
    .eq("id", input.saved.id)
    .is("email_sent_at", null)
    .select("id")
    .maybeSingle();

  if (claimError) {
    throw new Error(claimError.message);
  }

  if (!claimed) {
    return true;
  }

  const message = formatSessionTranscriptEmail({
    churchName: input.churchName,
    whenLabel: input.whenLabel,
    durationSeconds: input.durationSeconds,
    tracks: input.tracks,
  });
  const sent = await sendSessionTranscriptEmail({
    to: email,
    subject: message.subject,
    text: message.text,
  });

  if (sent) {
    return true;
  }

  await adminClient()
    .from("translation_session_transcripts")
    .update({ email_sent_at: null, sent_to_email: null })
    .eq("id", input.saved.id)
    .eq("email_sent_at", claimedAt);

  return false;
}

export async function finishSessionTranscript(input: {
  sessionEventId: string;
  churchId: string;
  churchName: string;
  durationSeconds: number;
  email: string | null;
}): Promise<FinishedSessionTranscript> {
  if (!isSupabaseAdminConfigured() || !isSessionEventId(input.sessionEventId)) {
    return { saved: false, emailed: false };
  }

  const startedAt = await sessionStartedAt(input.sessionEventId, input.churchId);

  if (!startedAt) {
    return { saved: false, emailed: false };
  }

  if (!shouldSaveSessionTranscript(input.durationSeconds)) {
    await deleteTranscriptLines(input.sessionEventId, input.churchId);
    return { saved: false, emailed: false };
  }

  let saved = await loadSavedTranscript(input.sessionEventId, input.churchId);
  let tracks = readTranscriptTracks(saved?.tracks);

  if (!saved) {
    const lines = await loadTranscriptLines(input.sessionEventId, input.churchId);
    tracks = groupTranscriptLines(
      lines.map((line) => ({
        track: line.track,
        languageLabel: line.language_label,
        body: line.body,
      }))
    );

    if (tracks.length === 0) {
      return { saved: false, emailed: false };
    }

    const { data, error } = await adminClient()
      .from("translation_session_transcripts")
      .insert({
        session_event_id: input.sessionEventId,
        church_id: input.churchId,
        duration_seconds: input.durationSeconds,
        tracks,
      })
      .select("id, email_sent_at, tracks, duration_seconds")
      .single();

    if (error?.code === "23505") {
      saved = await loadSavedTranscript(input.sessionEventId, input.churchId);
      tracks = readTranscriptTracks(saved?.tracks);
    } else if (error || !data?.id) {
      throw new Error(error?.message ?? "Could not save the transcript.");
    } else {
      saved = data as SavedTranscript;
    }

    await deleteTranscriptLines(input.sessionEventId, input.churchId);
  } else {
    await deleteTranscriptLines(input.sessionEventId, input.churchId);
  }

  if (!saved) {
    return { saved: false, emailed: false };
  }

  if (saved.email_sent_at) {
    return { saved: true, emailed: true };
  }

  const started = new Date(startedAt);
  const whenLabel = Number.isNaN(started.getTime())
    ? ""
    : formatTranscriptWhen(started);
  const emailed = await emailSavedTranscript({
    saved,
    churchName: input.churchName,
    email: input.email ?? "",
    whenLabel,
    durationSeconds: input.durationSeconds,
    tracks,
  });

  return { saved: true, emailed };
}
