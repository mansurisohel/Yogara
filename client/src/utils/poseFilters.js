/**
 * Pure filtering / sorting for the Yoga Library (no React, easy to test).
 */
export const DIFF_RANK = { beginner: 0, intermediate: 1, advanced: 2 };

/** Goal shortcuts. Each maps to REAL pose categories, so every one returns results. */
export const COLLECTIONS = [
  { id: 'stress', label: 'Stress relief', hint: 'Calm the nervous system', categories: ['restorative', 'breathing', 'meditation'] },
  { id: 'flexibility', label: 'Flexibility', hint: 'Lengthen and open up', categories: ['forward_bend', 'hip_opener', 'twist'] },
  { id: 'strength', label: 'Strength', hint: 'Build steady power', categories: ['standing', 'arm_balance', 'backbend'] },
  { id: 'balance', label: 'Balance', hint: 'Find your centre', categories: ['balance'] },
  { id: 'sleep', label: 'Better sleep', hint: 'Wind down for rest', categories: ['restorative', 'supine', 'breathing'] },
  { id: 'mindful', label: 'Mindfulness', hint: 'Breath and stillness', categories: ['meditation', 'breathing', 'seated'] },
];

/** A pose counts as saved if its id, or the id of a duplicate that was merged into it, was saved. */
export const isSaved = (p, savedIds = []) =>
  savedIds.includes(String(p._id)) || (p.mergedIds || []).some((id) => savedIds.includes(String(id)));

const searchText = (p) =>
  [p.name, p.sanskritName, p.description, ...(p.categories || []), ...(p.targetAreas || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/_/g, ' ');

const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name),
  difficulty: (a, b) => (DIFF_RANK[a.difficulty] ?? 9) - (DIFF_RANK[b.difficulty] ?? 9) || a.name.localeCompare(b.name),
  duration: (a, b) => (a.defaultDuration || 0) - (b.defaultDuration || 0) || a.name.localeCompare(b.name),
};

/**
 * @param {object[]} poses
 * @param {{ query?: string, level?: string, cats?: string[], area?: string, savedOnly?: boolean, savedIds?: string[], sort?: string }} f
 */
export function filterPoses(poses, { query = '', level = '', cats = [], area = '', savedOnly = false, savedIds = [], sort = 'name' } = {}) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = poses.filter((p) => {
    if (level && p.difficulty !== level) return false;
    if (cats.length && !cats.some((c) => p.categories?.includes(c))) return false;
    if (area && !p.targetAreas?.includes(area)) return false;
    if (savedOnly && !isSaved(p, savedIds)) return false;
    if (words.length) {
      const hay = searchText(p);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  return [...list].sort(SORTERS[sort] || SORTERS.name);
}
