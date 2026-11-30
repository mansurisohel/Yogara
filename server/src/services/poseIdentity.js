/**
 * Pose identity — decides when two library entries are the SAME pose.
 *
 * Pure (no database), shared by the read path, the seed, the admin tools and the cleanup.
 *
 * Why it exists: pose rows carried near-duplicate names ("Happy Baby Pose (60 seconds)",
 * "Seated Cat-Cow", "Cat-Cow Stretch", "Equal Breathing"…). A unique index on `name`/`slug`
 * cannot catch those, so the same pose showed up several times in the library and could even
 * be chosen twice in one generated session.
 *
 *   "Happy Baby Pose (60 seconds)"  ─┐
 *   "Happy Baby Pose"                ├─> key "happy-baby"
 *   "happy baby"                    ─┘
 */

const STOP = new Set(['pose', 'stretch', 'asana', 'the', 'of', 'and', 'a', 'with']);
const NUMERALS = { 1: 'i', 2: 'ii', 3: 'iii', one: 'i', two: 'ii', three: 'iii' };

/** "Happy Baby Pose (60 seconds)" -> "happy-baby". */
export function normalizeName(value = '') {
  const tokens = String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ') // "(60 seconds)", "(seated)"
    .replace(/\b\d+\s*(seconds?|secs?|minutes?|mins?|s|m)\b/g, ' ') // "- 120s", "2 min"
    .replace(/['’`.]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => NUMERALS[t] || t)
    .filter((t) => !STOP.has(t));
  return tokens.join('-');
}

/**
 * Other names for a pose already in the library -> its canonical key.
 * Keys are written naturally and normalised below, so they can't drift from normalizeName().
 */
const ALIAS_SOURCE = {
  'cat-cow': ['Seated Cat-Cow', 'Chair Cat-Cow', 'Cat and Cow', 'Cat Cow Stretch', 'Marjaryasana-Bitilasana', 'Cow Cat'],
  'seated-forward-bend': ['Chair Forward Fold', 'Seated Forward Fold', 'Paschimottanasana'],
  'standing-forward-bend': ['Standing Forward Fold', 'Forward Fold', 'Uttanasana', 'Rag Doll'],
  'seated-meditation': ['Breath-Focus Meditation', 'Breath Focus', 'Easy Pose', 'Sukhasana', 'Meditation', 'Mindful Sitting'],
  'deep-breathing': ['Seated Breath Awareness', 'Breath Awareness', 'Equal Breathing', 'Sama Vritti', 'Belly Breathing', 'Diaphragmatic Breathing', 'Pranayama'],
  'seated-spinal-twist': ['Reclined Spinal Twist', 'Supine Spinal Twist', 'Supine Twist', 'Spinal Twist', 'Seated Twist', 'Ardha Matsyendrasana'],
  'happy-baby': ['Happy Baby', 'Ananda Balasana'],
  'legs-up-wall': ['Legs Up the Wall', 'Viparita Karani'],
  childs: ['Child Pose', 'Balasana'],
  corpse: ['Savasana', 'Final Relaxation'],
  'downward-facing-dog': ['Downward Dog', 'Adho Mukha Svanasana'],
  mountain: ['Tadasana'],
  tree: ['Vrksasana'],
  triangle: ['Trikonasana'],
  chair: ['Utkatasana'],
  cobra: ['Bhujangasana', 'Baby Cobra'],
  bridge: ['Setu Bandhasana'],
  plank: ['Phalakasana'],
  'shoulder-stand': ['Shoulderstand', 'Sarvangasana'],
  'reclined-bound-angle': ['Reclined Butterfly', 'Supta Baddha Konasana'],
  'warrior-i': ['Warrior One', 'Virabhadrasana I'],
  'warrior-ii': ['Warrior Two', 'Virabhadrasana II'],
  'warrior-iii': ['Warrior Three', 'Virabhadrasana III'],
};

const ALIASES = new Map();
for (const [canonical, names] of Object.entries(ALIAS_SOURCE)) {
  for (const n of names) ALIASES.set(normalizeName(n), canonical);
}

/** The canonical key of a pose (or a bare name). Two entries with the same key are the same pose. */
export function canonicalKey(poseOrName) {
  const name = typeof poseOrName === 'string' ? poseOrName : poseOrName?.name || poseOrName?.slug || '';
  const key = normalizeName(name);
  return ALIASES.get(key) || key;
}

/**
 * Which entry of a duplicate group to keep (higher is better):
 *   1. a pose that exists under its official catalogue name,
 *   2. one that is active,
 *   3. the most complete one (description, instructions, categories, benefits…),
 *   4. the oldest (stable tie-break).
 */
export function keeperScore(pose, officialNames = new Set()) {
  const completeness =
    Math.min(String(pose.description || '').length, 400) / 400 +
    Math.min((pose.instructions || []).length, 8) / 8 +
    Math.min((pose.categories || []).length, 3) / 3 +
    Math.min((pose.benefits || []).length, 4) / 4 +
    (pose.breathingGuidance ? 0.5 : 0);
  return (officialNames.has(pose.name) ? 100 : 0) + (pose.isActive === false ? 0 : 10) + completeness;
}

const idString = (p) => String(p._id ?? p.id ?? '');

/**
 * Groups of poses that are the same pose. Only groups with more than one member are returned.
 * @returns {{ key: string, keeper: object, duplicates: object[] }[]}
 */
export function findDuplicateGroups(poses, { officialNames = new Set() } = {}) {
  const buckets = new Map();
  for (const p of poses) {
    const key = canonicalKey(p);
    if (!key) continue;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(p);
  }
  const groups = [];
  for (const [key, members] of buckets) {
    if (members.length < 2) continue;
    const ranked = [...members].sort((a, b) => keeperScore(b, officialNames) - keeperScore(a, officialNames) || idString(a).localeCompare(idString(b)));
    groups.push({ key, keeper: ranked[0], duplicates: ranked.slice(1) });
  }
  return groups;
}

/** The list with every pose appearing exactly once (the keeper of each group), original order kept. */
export function dedupePoses(poses, options = {}) {
  const drop = new Set();
  for (const g of findDuplicateGroups(poses, options)) for (const d of g.duplicates) drop.add(d);
  return poses.filter((p) => !drop.has(p));
}
