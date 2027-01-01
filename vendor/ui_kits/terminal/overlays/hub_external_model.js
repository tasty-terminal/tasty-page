// Parse without a base so a relative path can never inherit the gallery's origin.
export function readExternalUrl(value) {
  if (value == null || value === "") return { ok: false, why: "missing" };
  const malformed = { ok: false, why: "malformed" };
  if (typeof value !== "string") return malformed;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return { ok: false, why: "not-https" };
    // URL also repairs missing slashes and backslashes. Require an explicit authority.
    if (!/^https:\/\/[^/\\\s]/i.test(value) || /[\\\t\r\n]/.test(value)) return malformed;
    return { ok: true, host: url.hostname, href: url.href };
  } catch {
    return malformed;
  }
}
