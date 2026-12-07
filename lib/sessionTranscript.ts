import { formatMinutes } from "@/lib/translationUsage";

/** Save and email only when the sermon ran longer than 20 minutes. */
export const MIN_SAVED_TRANSCRIPT_SECONDS = 20 * 60;

/** Phone lines can still post for a moment after Stop. */
export const ACTIVE_TRANSCRIPT_SESSION_HOLD_MS = 3000;

/** Wait for those last lines before reading the transcript. */
export const TRANSCRIPT_LINE_GRACE_MS = 4000;

export type TranscriptLine = {
  track: string;
  languageLabel: string;
  body: string;
};

export type TranscriptTrack = {
  track: string;
  label: string;
  text: string;
};

const TRACK_LABELS: Record<string, string> = {
  original: "Original",
  translation: "Translation",
};

export function shouldSaveSessionTranscript(durationSeconds: number): boolean {
  return durationSeconds > MIN_SAVED_TRANSCRIPT_SECONDS;
}

export function cleanTranscriptLine(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, 4000);
}

export function isTranscriptEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function trackRank(track: string): number {
  if (track === "original") {
    return 0;
  }

  if (track === "translation") {
    return 1;
  }

  return 2;
}

function trackLabel(track: string, languageLabel: string): string {
  const explicit = languageLabel.trim();

  if (explicit) {
    return explicit;
  }

  return TRACK_LABELS[track] ?? track;
}

export function groupTranscriptLines(lines: TranscriptLine[]): TranscriptTrack[] {
  const groups = new Map<string, { label: string; parts: string[] }>();
  const order: string[] = [];

  for (const line of lines) {
    const text = line.body.trim();

    if (!text) {
      continue;
    }

    const existing = groups.get(line.track);

    if (!existing) {
      groups.set(line.track, {
        label: trackLabel(line.track, line.languageLabel),
        parts: [text],
      });
      order.push(line.track);
      continue;
    }

    const explicit = line.languageLabel.trim();

    if (explicit) {
      existing.label = explicit;
    }

    existing.parts.push(text);
  }

  return [...order]
    .sort((left, right) => trackRank(left) - trackRank(right))
    .map((track) => {
      const group = groups.get(track);

      return {
        track,
        label: group?.label ?? track,
        text: group?.parts.join("\n") ?? "",
      };
    })
    .filter((track) => track.text.length > 0);
}

export function readTranscriptTracks(value: unknown): TranscriptTrack[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }

    const track = item as Partial<TranscriptTrack>;

    if (
      typeof track.track !== "string" ||
      typeof track.label !== "string" ||
      typeof track.text !== "string" ||
      !track.text.trim()
    ) {
      return [];
    }

    return [
      {
        track: track.track,
        label: track.label,
        text: track.text,
      },
    ];
  });
}

export function formatTranscriptWhen(
  date: Date,
  timeZone = "America/New_York"
): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

export function formatSessionTranscriptEmail(input: {
  churchName: string;
  whenLabel: string;
  durationSeconds: number;
  tracks: TranscriptTrack[];
}): { subject: string; text: string } {
  const churchName = input.churchName.replace(/[\r\n]/g, " ").trim() || "Church";
  const sections = input.tracks.map((track) => `${track.label}\n${track.text}`);
  let text = [
    churchName,
    input.whenLabel,
    `Length: ${formatMinutes(Math.floor(input.durationSeconds / 60))}`,
    "",
    sections.join("\n\n"),
  ].join("\n");

  if (text.length > 80_000) {
    text = `${text.slice(0, 80_000)}\n\n[The email copy was shortened. The full transcript is saved.]`;
  }

  return {
    subject: `${churchName} sermon transcript`.slice(0, 200),
    text,
  };
}
