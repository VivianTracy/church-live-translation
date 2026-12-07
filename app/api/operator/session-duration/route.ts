import { requiresChurchLogin } from "@/lib/audioTranslationSessionMode";
import { getChurchOperatorForUser } from "@/lib/churchOperatorAccess";
import {
  getActiveOperatorUser,
  operatorAuthErrorResponse,
  touchCurrentOperatorTranslation,
} from "@/lib/operatorLoginAccess";
import { TRANSCRIPT_LINE_GRACE_MS } from "@/lib/sessionTranscript";
import { finishSessionTranscript } from "@/lib/sessionTranscriptStore";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSessionEventId,
  normalizeDurationSeconds,
} from "@/lib/translationUsage";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!requiresChurchLogin()) {
    return NextResponse.json({ ok: true, recorded: false });
  }

  const active = await getActiveOperatorUser();

  if (!active.ok) {
    return operatorAuthErrorResponse(active);
  }

  const operator = await getChurchOperatorForUser(
    active.user.id,
    active.user.email
  );

  if (!operator) {
    return NextResponse.json(
      { error: "This account is not an authorized church operator." },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    sessionEventId?: unknown;
    durationSeconds?: unknown;
    ended?: unknown;
    updateDuration?: unknown;
    transcriptSessionId?: unknown;
    transcriptDurationSeconds?: unknown;
  };
  const sessionEventId = isSessionEventId(body.sessionEventId)
    ? body.sessionEventId
    : null;
  const durationSeconds = normalizeDurationSeconds(body.durationSeconds);

  if (!sessionEventId || durationSeconds === null) {
    return NextResponse.json(
      { error: "sessionEventId and durationSeconds are required." },
      { status: 400 }
    );
  }

  const transcriptSessionId = isSessionEventId(body.transcriptSessionId)
    ? body.transcriptSessionId
    : sessionEventId;
  const transcriptDurationSeconds =
    normalizeDurationSeconds(body.transcriptDurationSeconds) ?? durationSeconds;
  const ended = body.ended === true;
  let recorded = false;

  if (body.updateDuration !== false) {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("translation_session_events")
      .update({ duration_seconds: durationSeconds })
      .eq("id", sessionEventId)
      .eq("church_id", operator.churchId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Translation session duration error:", error);
    } else {
      recorded = Boolean(data?.id);
    }
  }

  await touchCurrentOperatorTranslation();

  if (!ended) {
    return NextResponse.json({
      ok: true,
      recorded,
    });
  }

  await new Promise((resolve) => {
    setTimeout(resolve, TRANSCRIPT_LINE_GRACE_MS);
  });

  try {
    const transcript = await finishSessionTranscript({
      sessionEventId: transcriptSessionId,
      churchId: operator.churchId,
      churchName: operator.churchName,
      durationSeconds: transcriptDurationSeconds,
      email: operator.email,
    });

    return NextResponse.json({
      ok: true,
      recorded,
      transcript,
    });
  } catch (error) {
    console.error("Session transcript error:", error);
    return NextResponse.json({
      ok: true,
      recorded,
      transcript: { saved: false, emailed: false },
    });
  }
}
