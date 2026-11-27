// Pure helpers for the level UI (kept free of imports so they can be unit-tested).

/** Is `key` (beginner/intermediate/advanced) available? Unknown state = only Beginner. */
export const isLevelUnlocked = (progression, key) =>
  key === 'beginner' || Boolean(progression?.tiers?.find((t) => t.key === key)?.unlocked);

/** The highest unlocked key that is not above `wanted` — used for defaults. */
export function clampLevel(progression, wanted) {
  const order = ['beginner', 'intermediate', 'advanced'];
  for (let i = Math.max(0, order.indexOf(wanted)); i >= 0; i--) {
    if (isLevelUnlocked(progression, order[i])) return order[i];
  }
  return 'beginner';
}
