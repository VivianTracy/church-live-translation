import { reportTranslationSessionDuration } from "@/lib/translationSessionDuration";
import { afterEach, describe, expect, it, vi } from "vitest";

const sessionEventId = "2f1b7c3a-4d5e-4a67-8b9c-0d1e2f3a4b5c";

describe("session duration reports", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps a live update from closing the sermon", () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    reportTranslationSessionDuration(sessionEventId, 30);

    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit] | undefined)?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({
      sessionEventId,
      durationSeconds: 30,
    });
  });

  it("asks to save the sermon when the session ends", () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    reportTranslationSessionDuration(sessionEventId, 90, {
      ended: true,
      transcriptSessionId: "6b1e0c2a-1d4e-4f67-8a9b-0c1d2e3f4a5b",
      transcriptDurationSeconds: 1500,
    });

    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit] | undefined)?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({
      sessionEventId,
      durationSeconds: 90,
      ended: true,
      transcriptSessionId: "6b1e0c2a-1d4e-4f67-8a9b-0c1d2e3f4a5b",
      transcriptDurationSeconds: 1500,
    });
  });
});
