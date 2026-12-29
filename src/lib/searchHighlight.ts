const STOP_WORDS = new Set([
  'и',
  'в',
  'во',
  'на',
  'по',
  'для',
  'к',
  'ко',
  'с',
  'со',
  'о',
  'об',
  'от',
  'из',
  'у',
  'а',
  'но',
  'же',
  'ли',
  'бы',
  'не',
  'the',
  'a',
  'an',
  'of',
  'to',
  'in',
]);

function normalize(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е');
}

/** Слова запроса без коротких служебных токенов. */
export function searchQueryTokens(query: string): string[] {
  return normalize(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function stemsMatch(word: string, token: string): boolean {
  if (!word || !token) return false;
  if (word === token) return true;
  if (word.length < 3 || token.length < 3) return false;
  if (word.includes(token)) return true;

  const n = Math.min(word.length, token.length);
  let shared = 0;
  while (shared < n && word[shared] === token[shared]) shared += 1;

  if (n < 4) return false;
  return shared >= 4 && shared >= n - 2;
}

export function wordMatchesQuery(word: string, tokens: string[]): boolean {
  const normalized = normalize(word);
  return tokens.some((token) => stemsMatch(normalized, token));
}

export type HighlightPart = {
  text: string;
  hit: boolean;
};

/** Режет строку на слова и разделители, помечая совпавшие слова. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const tokens = searchQueryTokens(query);
  if (!text || tokens.length === 0) return [{ text, hit: false }];

  return text.split(/([^\p{L}\p{N}]+)/u).filter(Boolean).map((part) => ({
    text: part,
    hit: /[\p{L}\p{N}]/u.test(part) && wordMatchesQuery(part, tokens),
  }));
}
