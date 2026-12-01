export interface PushOrderPayload {
  row: Record<string, string | number | null>;
}

const SHEET_TIMEOUT_MS = 8000;

export async function pushOrderToSheet(payload: PushOrderPayload): Promise<void> {
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEET_SECRET;

  if (!webhookUrl) {
    throw new Error("Missing GOOGLE_SHEET_WEBHOOK_URL environment variable.");
  }
  if (!secret) {
    throw new Error("Missing GOOGLE_SHEET_SECRET environment variable.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SHEET_TIMEOUT_MS);

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        secret,
        row: payload.row,
      }),
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Google Sheet webhook returned HTTP ${response.status}.`);
    }

    const text = await response.text();
    if (text) {
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error("Google Sheet webhook returned invalid JSON.");
      }

      if (
        typeof json === "object" &&
        json !== null &&
        "ok" in json &&
        (json as { ok: unknown }).ok === false
      ) {
        const errMsg =
          "error" in json && typeof (json as { error: unknown }).error === "string"
            ? (json as { error: string }).error
            : "Google Sheet webhook reported ok: false.";
        throw new Error(errMsg);
      }
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Google Sheet webhook request timed out after 8 seconds.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
