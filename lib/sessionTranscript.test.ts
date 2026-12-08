import {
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
});
