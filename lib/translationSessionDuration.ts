export type SessionDurationReport = {
  ended?: boolean;
  updateDuration?: boolean;
  transcriptSessionId?: string;
  transcriptDurationSeconds?: number;
};

export function reportTranslationSessionDuration(
  sessionEventId: string,
  durationSeconds: number,
  report: SessionDurationReport = {}
): void {
  if (!sessionEventId || durationSeconds < 0) {
    return;
  }

  const body: Record<string, unknown> = {
    sessionEventId,
    durationSeconds,
  };

  if (report.ended) {
    body.ended = true;
  }

  if (report.updateDuration === false) {
    body.updateDuration = false;
  }

  if (report.transcriptSessionId) {
    body.transcriptSessionId = report.transcriptSessionId;
  }

  if (typeof report.transcriptDurationSeconds === "number") {
    body.transcriptDurationSeconds = report.transcriptDurationSeconds;
  }

  void fetch("/api/operator/session-duration", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {
    // Duration is best-effort. Headset translation still works.
  });
}
