/*
 * List fields (experiment materials and procedure) are stored one item per
 * line. Machine translation runs in HTML mode, which collapses line breaks, so
 * each line travels as its own escaped <p> paragraph and is split back after.
 * Pure functions, unit-tested in lines.test.ts.
 */

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** "a\nb" → "<p>a</p><p>b</p>"; null when there are no non-empty lines. */
export function linesToHtml(value: string | null | undefined): string | null {
  const lines = (value ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;
  return lines.map((line) => `<p>${escape(line)}</p>`).join('');
}

/** Inverse of linesToHtml for the translated result. */
export function htmlToLines(value: string | null | undefined): string | null {
  if (!value) return null;
  const lines = value
    .split(/<\/p>/i)
    .map((part) =>
      part
        .replace(/<[^>]*>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .trim(),
    )
    .filter(Boolean);
  return lines.length ? lines.join('\n') : null;
}
