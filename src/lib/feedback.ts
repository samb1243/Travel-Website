// The Google Form people use to report bugs and share ideas, linked from the
// feedback page (/feedback). Links to that page are hidden until FEEDBACK_URL
// is set. Only a form's public address is accepted: the address of its editor
// (…/edit), easily copied by mistake, won't open for anyone else.
// Pure (unit-tested).

type Env = Record<string, string | undefined>;

export function feedbackFormFrom(env: Env): string | null {
  const raw = env.FEEDBACK_URL?.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const isForm =
    (url.hostname === "forms.gle" && /^\/[\w-]+\/?$/.test(url.pathname)) ||
    (url.hostname === "docs.google.com" && /^\/forms\/.+\/viewform\/?$/.test(url.pathname));
  return isForm ? url.toString() : null;
}
