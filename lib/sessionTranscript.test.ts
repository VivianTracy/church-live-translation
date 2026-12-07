import {
  formatSessionTranscriptEmail,
  formatTranscriptWhen,
  groupTranscriptLines,
  shouldSaveSessionTranscript,
} from "@/lib/sessionTranscript";
import { describe, expect, it } from "vitest";

describe("session transcripts", () => {
  it("saves a sermon only after it runs longer than 20 minutes", () => {
    expect(shouldSaveSessionTranscript(20 * 60)).toBe(false);
    expect(shouldSaveSessionTranscript(20 * 60 + 1)).toBe(true);
  });

  it("puts the original first, then the headset translation, then other languages", () => {
    const tracks = groupTranscriptLines([
      { track: "spanish", languageLabel: "Spanish", body: "Gracias." },
      { track: "translation", languageLabel: "English", body: "Thank you." },
      { track: "original", languageLabel: "中文", body: "谢谢。" },
      { track: "translation", languageLabel: "English", body: "Amen." },
    ]);

    expect(tracks.map((track) => track.track)).toEqual([
      "original",
      "translation",
      "spanish",
    ]);
    expect(tracks[1]?.text).toBe("Thank you.\nAmen.");
  });

  it("writes an email the operator can read", () => {
    const message = formatSessionTranscriptEmail({
      churchName: "Grace Church",
      whenLabel: "Sunday, December 7, 2026 at 10:00 AM",
      durationSeconds: 42 * 60,
      tracks: [
        { track: "original", label: "中文", text: "谢谢。" },
        { track: "translation", label: "English", text: "Thank you." },
      ],
    });

    expect(message.subject).toBe("Grace Church sermon transcript");
    expect(message.text).toContain("中文\n谢谢。");
    expect(message.text).toContain("English\nThank you.");
    expect(message.text).toContain("Length: 42 min");
  });

  it("formats the sermon time in the church time zone", () => {
    expect(
      formatTranscriptWhen(new Date("2026-12-07T15:00:00.000Z"), "America/New_York")
    ).toContain("December");
    expect(
      formatTranscriptWhen(new Date("2026-12-07T15:00:00.000Z"), "America/New_York")
    ).toContain("10:00");
  });
});
