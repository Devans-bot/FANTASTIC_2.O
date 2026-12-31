/**
 * Client-side fire-and-forget trigger. The server route loads the full order
 * (including buyer contact details) and posts it to the Google Sheet, so
 * Employees never receive buyer contact data in the browser.
 */
export function triggerSheetSync(orderId: string, event: string): void {
  void fetch(`/api/sheet-sync/${orderId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event }),
    keepalive: true,
  }).catch(() => {});
}
