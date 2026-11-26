/**
 * Pure matching of yoga poses to the photos in public/images/poses.
 *
 * Why this exists: the old lookup was a hand-written slug table that silently
 * fell back to the *Mountain Pose* photo for anything it didn't know — so any
 * pose whose name/slug differed even slightly (older database entries,
 * "Warrior 1", "Downward Dog", an admin-added pose) showed Mountain Pose.
 *
 * Matching order for a pose (first hit wins):
 *   1. exact normalised key   ("Child's Pose" -> "childs"  == file childs-pose.jpg)
 *   2. alias / Sanskrit name  ("Tadasana" -> mountain, "Downward Dog" -> downward-facing-dog)
 *   3. conservative fuzzy     (every word of the shorter name appears in the longer)
 * If nothing matches the result is `null` — callers show a neutral placeholder,
 * never another pose's photo.
 */

const STOP = new Set(['pose', 'stretch', 'asana', 'the', 'of', 'and', 'a']);
const NUMERALS = { 1: 'i', 2: 'ii', 3: 'iii', one: 'i', two: 'ii', three: 'iii' };

/** "Child’s Pose" -> "childs";  "Warrior 2" -> "warrior-ii";  "Cat-Cow Stretch" -> "cat-cow". */
export function normalizeKey(value = '') {
  const tokens = String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`.]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => NUMERALS[t] || t)
    .filter((t) => !STOP.has(t));
  return tokens.join('-');
}

/** Alternative names -> canonical key (the normalised photo filename). */
const ALIASES = {
  // Sanskrit names
  tadasana: 'mountain', vrksasana: 'tree', trikonasana: 'triangle', utkatasana: 'chair',
  'adho-mukha-svanasana': 'downward-facing-dog', bhujangasana: 'cobra', balasana: 'childs',
  'marjaryasana-bitilasana': 'cat-cow', marjaryasana: 'cat-cow', paschimottanasana: 'seated-forward-bend',
  'setu-bandhasana': 'bridge', 'ardha-matsyendrasana': 'seated-spinal-twist', savasana: 'corpse',
  phalakasana: 'plank', anjaneyasana: 'low-lunge', 'eka-pada-rajakapotasana': 'pigeon',
  'ardha-chandrasana': 'half-moon', ustrasana: 'camel', navasana: 'boat',
  'utthita-parsvakonasana': 'extended-side-angle', malasana: 'garland', sarvangasana: 'shoulder-stand',
  'viparita-karani': 'legs-up-wall', 'uttana-shishosana': 'puppy', 'ananda-balasana': 'happy-baby',
  uttanasana: 'standing-forward-bend', 'supta-baddha-konasana': 'reclined-bound-angle',
  pranayama: 'deep-breathing', dhyana: 'seated-meditation',
  'virabhadrasana-i': 'warrior-i', 'virabhadrasana-ii': 'warrior-ii', 'virabhadrasana-iii': 'warrior-iii',
  // Common English variants
  'downward-dog': 'downward-facing-dog', 'down-dog': 'downward-facing-dog', 'adho-mukha': 'downward-facing-dog',
  child: 'childs', 'child-s': 'childs', 'cat-cow-stretch': 'cat-cow', 'cat-and-cow': 'cat-cow',
  'forward-fold': 'standing-forward-bend', 'standing-forward-fold': 'standing-forward-bend',
  'seated-forward-fold': 'seated-forward-bend', 'seated-twist': 'seated-spinal-twist', 'spinal-twist': 'seated-spinal-twist',
  'extended-side-angle': 'extended-side-angle', 'side-angle': 'extended-side-angle',
  'legs-up-wall': 'legs-up-wall', 'legs-up-the-wall': 'legs-up-wall', 'viparita-karani-legs-up': 'legs-up-wall',
  'reclined-butterfly': 'reclined-bound-angle', 'supta-baddha-konasana-reclined': 'reclined-bound-angle',
  'corpse': 'corpse', 'final-relaxation': 'corpse', 'shoulderstand': 'shoulder-stand', 'supported-shoulder-stand': 'shoulder-stand',
  'breathing': 'deep-breathing', 'breathwork': 'deep-breathing', 'diaphragmatic-breathing': 'deep-breathing',
  meditation: 'seated-meditation', 'easy-pose': 'seated-meditation', sukhasana: 'seated-meditation',
  'low-lunge-crescent': 'low-lunge', 'crescent-lunge': 'low-lunge', 'half-moon': 'half-moon',
  'baby-cobra': 'cobra', 'upward-facing-dog': 'cobra',
};

// Alias keys are written naturally ("easy-pose") and normalised here so they
// can never drift out of sync with normalizeKey().
const ALIAS_MAP = new Map(Object.entries(ALIASES).map(([k, v]) => [normalizeKey(k), normalizeKey(v)]));

/** Build a lookup from the photo list [{ file, url }]. */
export function buildPoseImageIndex(files = []) {
  const byKey = new Map();
  for (const f of files) {
    const key = normalizeKey(f.file);
    if (key && !byKey.has(key)) byKey.set(key, f);
  }
  return { byKey, keys: [...byKey.keys()] };
}

const tokensOf = (key) => new Set(key.split('-').filter(Boolean));

function fuzzyMatch(key, index) {
  const t = tokensOf(key);
  if (t.size === 0) return null;
  let best = null;
  let tie = false;
  for (const candidate of index.keys) {
    const c = tokensOf(candidate);
    const [small, large] = t.size <= c.size ? [t, c] : [c, t];
    if (small.size === 0 || ![...small].every((w) => large.has(w))) continue;
    // Never let "warrior" style prefixes cross the I / II / III boundary.
    const roman = (set) => [...set].filter((w) => /^i{1,3}$/.test(w)).sort().join();
    if (roman(t) !== roman(c)) continue;
    const score = small.size / large.size;
    if (score < 0.5) continue;
    if (!best || score > best.score) { best = { candidate, score }; tie = false; }
    else if (score === best.score) tie = true;
  }
  return best && !tie ? best.candidate : null;
}

/**
 * @param {{ slug?: string, name?: string, sanskritName?: string }} pose
 * @returns {{ file: string, url: string, via: 'exact'|'alias'|'fuzzy' } | null}
 */
export function matchPoseImage(pose, index) {
  if (!pose || !index?.byKey?.size) return null;
  const candidates = [pose.slug, pose.name, pose.sanskritName].filter(Boolean).map(normalizeKey).filter(Boolean);
  if (!candidates.length) return null;

  for (const key of candidates) {
    const hit = index.byKey.get(key);
    if (hit) return { ...hit, via: 'exact' };
  }
  for (const key of candidates) {
    const canonical = ALIAS_MAP.get(key);
    const hit = canonical && index.byKey.get(canonical);
    if (hit) return { ...hit, via: 'alias' };
  }
  for (const key of candidates) {
    const canonical = fuzzyMatch(key, index);
    if (canonical) return { ...index.byKey.get(canonical), via: 'fuzzy' };
  }
  return null;
}
