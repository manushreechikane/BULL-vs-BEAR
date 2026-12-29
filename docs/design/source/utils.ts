// Minimal stand-in for Subframe's utils so the exported components compile.
// twClassNames(base, { "classes": condition }, extra) -> joined class string.
type ClassValue = string | undefined | null | false | Record<string, boolean | undefined>;

export function twClassNames(...values: ClassValue[]): string {
  const out: string[] = [];
  for (const v of values) {
    if (!v) continue;
    if (typeof v === "string") out.push(v);
    else for (const [cls, on] of Object.entries(v)) if (on) out.push(cls);
  }
  return out.join(" ");
}
