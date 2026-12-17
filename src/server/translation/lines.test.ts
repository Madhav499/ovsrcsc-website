import { describe, expect, it } from 'vitest';
import { htmlToLines, linesToHtml } from './lines';

describe('list fields for machine translation', () => {
  it('wraps each non-empty line in an escaped paragraph', () => {
    expect(linesToHtml('Stand & clamp\n\n  Bob < 50 g \r\nStopwatch')).toBe(
      '<p>Stand &amp; clamp</p><p>Bob &lt; 50 g</p><p>Stopwatch</p>',
    );
  });

  it('returns null for empty input', () => {
    expect(linesToHtml('')).toBeNull();
    expect(linesToHtml(' \n ')).toBeNull();
    expect(linesToHtml(null)).toBeNull();
    expect(htmlToLines('')).toBeNull();
  });

  it('round-trips, including provider spacing and entities', () => {
    const source = 'Stand & clamp\nBob < 50 g\nStopwatch';
    expect(htmlToLines(linesToHtml(source))).toBe(source);
    expect(htmlToLines('<p> સ્ટેન્ડ &amp; ક્લેમ્પ </p>\n<p>સ્ટોપવૉચ</p>')).toBe('સ્ટેન્ડ & ક્લેમ્પ\nસ્ટોપવૉચ');
  });
});
