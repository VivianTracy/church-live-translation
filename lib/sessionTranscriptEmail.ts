export function transcriptEmailConfig(): { apiKey: string; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = process.env.TRANSCRIPT_FROM_EMAIL?.trim() ?? "";

  if (!apiKey || !from) {
    return null;
  }

  return { apiKey, from };
}

export async function sendSessionTranscriptEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const config = transcriptEmailConfig();

  if (!config) {
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
      }),
    });

    if (!response.ok) {
      console.error(
        `Transcript email was not sent (${response.status}). Check RESEND_API_KEY and TRANSCRIPT_FROM_EMAIL.`
      );
      return false;
    }

    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Transcript email was not sent (${message}).`);
    return false;
  }
}
