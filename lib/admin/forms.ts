// Reading and checking admin form fields on the server. A FormError carries a
// message for the admin; the action catches it and hands it back to the form.

export type FormState = { error?: string };

export class FormError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FormError";
  }
}

type TextOptions = { required?: boolean; max?: number; label: string };

export function text(form: FormData, name: string, { required = false, max = 500, label }: TextOptions): string {
  const value = String(form.get(name) ?? "").trim();
  if (required && !value) throw new FormError(`${label} is required.`);
  if (value.length > max) throw new FormError(`${label} is too long (${value.length} of ${max} characters).`);
  return value;
}

/** Lower-case words joined by hyphens, as used in the site's URLs. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    // "What’s next" → "whats-next", as the site's own anchors are written.
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function slug(form: FormData, name: string, fallbackFrom: string, label = "Slug"): string {
  const value = slugify(String(form.get(name) ?? "").trim() || fallbackFrom);
  if (!value) throw new FormError(`${label} is required.`);
  return value;
}

/** A calendar date, YYYY-MM-DD. */
export function date(form: FormData, name: string, { required = true, label }: { required?: boolean; label: string }): string {
  const value = String(form.get(name) ?? "").trim();
  if (!value) {
    if (required) throw new FormError(`${label} is required.`);
    return "";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    throw new FormError(`${label} must be a date.`);
  }
  return value;
}

/** A link: a site path starting with "/" or a full http(s) URL. */
export function link(form: FormData, name: string, { required = false, label }: { required?: boolean; label: string }): string {
  const value = text(form, name, { required, label, max: 1000 });
  if (!value) return "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    // Falls through to the error.
  }
  throw new FormError(`${label} must be a full web address (https://…) or a path on this site (/…).`);
}

/** An image path: a site image, an upload, or nothing. */
export function image(form: FormData, name: string, { required = false, label }: { required?: boolean; label: string }): string {
  const value = String(form.get(name) ?? "").trim();
  if (!value) {
    if (required) throw new FormError(`${label} is required.`);
    return "";
  }
  if (!/^\/(images|media)\/[\w./-]+$/.test(value) || value.includes("..")) throw new FormError(`${label} is not a valid image.`);
  return value;
}

export function choice<T extends string>(form: FormData, name: string, options: readonly T[], label: string): T {
  const value = String(form.get(name) ?? "") as T;
  if (!options.includes(value)) throw new FormError(`Choose a ${label.toLowerCase()}.`);
  return value;
}

export function status(form: FormData): "published" | "draft" {
  return form.get("intent") === "draft" || form.get("status") === "draft" ? "draft" : "published";
}

/** A CSS object-position like "center 40%" or "62% 40%", or nothing. */
export function position(form: FormData, name: string): string | undefined {
  const value = String(form.get(name) ?? "").trim();
  if (!value) return undefined;
  if (!/^((\d{1,3}%|left|right|center|top|bottom)\s*){1,2}$/.test(value)) {
    throw new FormError(`Focus point "${value}" should look like "center 40%" or "62% 40%".`);
  }
  return value;
}

export function version(form: FormData): number {
  const value = Number(form.get("version"));
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

/** Today's date in Dubai, YYYY-MM-DD. */
export function todayInDubai(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date());
}
