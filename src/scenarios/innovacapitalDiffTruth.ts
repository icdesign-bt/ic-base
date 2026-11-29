/** Выбор «источника истины» по полям сверки ИС (мок-сессия). */

export type DiffTruthPicks = Record<string, string>; // fieldId → documentId

let picks: DiffTruthPicks = {};

export function getDiffTruthPicks(): DiffTruthPicks {
  return { ...picks };
}

export function setDiffTruthPick(fieldId: string, documentId: string) {
  picks = { ...picks, [fieldId]: documentId };
}

export function setDiffTruthPicks(next: DiffTruthPicks) {
  picks = { ...next };
}

export function clearDiffTruthPicks() {
  picks = {};
}

export function hasCompleteDiffTruth(fieldIds: string[]): boolean {
  return fieldIds.every((id) => Boolean(picks[id]));
}
