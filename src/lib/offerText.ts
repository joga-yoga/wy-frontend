// A final dot can belong to a Polish abbreviation or an initial, e.g. "2027 r.".
const abbreviation =
  /(?:^|[^\p{L}])(?:\p{L}|m\.in|np|itd|itp|tj|tzn|tzw|godz|min|ok|ul|prof|inż)\.$/iu;

export function withoutFinalPeriod(text: string): string {
  if (!text) return text;
  const end = text.trimEnd();
  if (!/[^\s.!?…]\.$/u.test(end) || abbreviation.test(end)) return text;

  return end.slice(0, -1) + text.slice(end.length);
}
