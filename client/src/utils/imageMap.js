/**
 * Pose image resolution.
 *
 * public/images/poses is the source of truth: the `virtual:pose-images` module
 * (see vite-plugins/poseImages.js) lists whatever photos are in that folder and
 * poseImageMatcher.js pairs each pose with ITS photo by name / slug / Sanskrit
 * name. A pose with no matching photo gets no image at all (the UI then shows
 * the neutral Yogara placeholder) — it never borrows another pose's picture.
 */
import poseFiles from 'virtual:pose-images';
import { buildPoseImageIndex, matchPoseImage, normalizeKey } from './poseImageMatcher';

const INDEX = buildPoseImageIndex(poseFiles);

/**
 * Per-photo crop focal point, keyed by file path rather than pose slug —
 * several slugs share one photo, but the *photo's* composition (where the
 * subject actually sits in the frame) is what determines a safe crop.
 *
 * `cover` fit always crops these 3:4 portraits on the vertical axis only
 * (every container here is relatively wider than 3:4), so a single Y-percent
 * is enough: 0% keeps the top of the frame, 100% the bottom. Using one
 * blanket value for every pose is what was cutting off heads on standing
 * poses and floating figures too high in lying-down poses — each entry below
 * was chosen by inspecting where the subject actually sits in that photo.
 */

const IMAGE_FOCAL_POINTS = {
  // [x%, y%] for photos whose subject isn't centred; a bare number is the Y only.
  '/images/poses/seated-meditation.jpg': [57, 55], // small landscape photo, figure right of centre
  '/images/poses/mountain-pose.jpg': 20,
  '/images/poses/tree-pose.jpg': 20,
  '/images/poses/warrior-i.jpg': 18,
  '/images/poses/warrior-ii.jpg': 25,
  '/images/poses/warrior-iii.jpg': 35,
  '/images/poses/chair-pose.jpg': 20,
  '/images/poses/extended-side-angle-pose.jpg': 30,
  '/images/poses/low-lunge-pose.jpg': 30,
  '/images/poses/half-moon-pose.jpg': 30,
  '/images/poses/garland-pose.jpg': 45,
  '/images/poses/downward-facing-dog.jpg': 45,
  '/images/poses/childs-pose.jpg': 55,
  '/images/poses/cobra-pose.jpg': 55,
  '/images/poses/cat-cow-pose.jpg': 45,
  '/images/poses/camel-pose.jpg': 35,
  '/images/poses/bridge-pose.jpg': 60,
  '/images/poses/boat-pose.jpg': 50,
  '/images/poses/deep-breathing.jpg': 35,
  '/images/poses/legs-up-the-wall.jpg': 45,
  '/images/poses/happy-baby-pose.jpg': 55,
  '/images/poses/corpse-pose.jpg': 65,
};
const DEFAULT_FOCAL_Y = 35;

const SESSION_IMAGES = {
  breathing: '/images/poses/deep-breathing.jpg',
  meditation: '/images/poses/deep-breathing.jpg',
  flexibility: '/images/poses/downward-facing-dog.jpg',
  strength: '/images/poses/warrior-ii.jpg',
  mobility: '/images/poses/half-moon-pose.jpg',
  mixed: '/images/poses/tree-pose.jpg',
  relaxation: '/images/poses/legs-up-the-wall.jpg',
};

/** Rotating hero backdrops for the landing page. */
export const HERO_SLIDES = [
  {
    src: '/images/hero/slide-1.jpg',
    srcSet: '/images/hero/optimized/slide-1-800.webp 800w, /images/hero/optimized/slide-1-1280.webp 1280w, /images/hero/optimized/slide-1-1920.webp 1920w',
    alt: 'A woman holding Warrior II in a sunlit studio',
    position: 'center 42%',
  },
  {
    src: '/images/hero/slide-2.jpg',
    srcSet: '/images/hero/optimized/slide-2-800.webp 800w, /images/hero/optimized/slide-2-1280.webp 1280w, /images/hero/optimized/slide-2-1920.webp 1920w',
    alt: 'A woman seated in meditation with her eyes closed',
    position: 'center 38%',
  },
  {
    src: '/images/hero/slide-3.jpg',
    srcSet: '/images/hero/optimized/slide-3-800.webp 800w, /images/hero/optimized/slide-3-1280.webp 1280w, /images/hero/optimized/slide-3-1920.webp 1920w',
    alt: 'A woman in Downward-Facing Dog on a yoga mat',
    position: 'center 50%',
  },
  {
    src: '/images/hero/slide-4.jpg',
    srcSet: '/images/hero/optimized/slide-4-800.webp 800w, /images/hero/optimized/slide-4-1280.webp 1280w, /images/hero/optimized/slide-4-1920.webp 1920w',
    alt: 'A woman balancing in Half Moon pose',
    position: 'center 38%',
  },
];

const DEFAULT_SESSION_IMAGE = '/images/hero/meditation.jpg';
/** No pose photo available -> empty string; ImageWithFallback draws the brand placeholder. */
const DEFAULT_POSE_IMAGE = '';

/**
 * Everything the UI needs to show a pose photo quickly and without distortion:
 *   src      full-size JPEG (fallback / detail pages)
 *   srcSet   WebP at several widths, so a card downloads ~10 KB instead of the full photo
 *   lqip     tiny blurred preview (data URI) shown instantly while the photo loads
 *   ratio    intrinsic width / height, used to avoid cropping photos that don't fit their frame
 * Fields other than `src` are only present for photos the image optimiser has processed.
 */
export function getPoseImageSet(pose) {
  if (!pose) return { src: DEFAULT_POSE_IMAGE };
  const input = typeof pose === 'string' ? { name: pose, slug: pose } : pose;
  const hit = matchPoseImage(input, INDEX);
  if (hit) return { src: hit.url, srcSet: hit.srcSet, lqip: hit.lqip, ratio: hit.w && hit.h ? hit.w / hit.h : undefined };
  const url = typeof input.imageUrl === 'string' ? input.imageUrl.trim() : '';
  return { src: url || DEFAULT_POSE_IMAGE };
}

/** Normalise a pose name into the slug form used for matching. */
export function slugifyPose(value = '') {
  return normalizeKey(value);
}

/**
 * Resolve the photo for a yoga pose.
 * Order: the pose's own photo in /images/poses -> an explicit `imageUrl` stored
 * on the pose (for poses without a photo in the folder, e.g. admin-added) -> ''.
 *
 * The folder wins over `imageUrl` on purpose: stale or wrong URLs left in the
 * database used to override the correct local photo.
 *
 * @param {Object|string} pose Pose object (slug/name/sanskritName/imageUrl) or a name/slug.
 */
export function getPoseImage(pose) {
  if (!pose) return DEFAULT_POSE_IMAGE;
  const input = typeof pose === 'string' ? { name: pose, slug: pose } : pose;

  const hit = matchPoseImage(input, INDEX);
  if (hit) return hit.url;
  if (typeof input.imageUrl === 'string' && input.imageUrl.trim()) return input.imageUrl;
  return DEFAULT_POSE_IMAGE;
}

/**
 * `object-position` tailored to the photo's composition (see IMAGE_FOCAL_POINTS).
 * Accepts the same inputs as getPoseImage.
 */
export function getPoseImagePosition(pose) {
  const src = getPoseImage(pose);
  const focal = IMAGE_FOCAL_POINTS[src] ?? DEFAULT_FOCAL_Y;
  const [x, y] = Array.isArray(focal) ? focal : [50, focal];
  return `${x}% ${y}%`;
}

export function getSessionImage(type) {
  return SESSION_IMAGES[type] || DEFAULT_SESSION_IMAGE;
}

/** For tooling/tests: which photos the folder currently provides. */
export const POSE_IMAGE_FILES = poseFiles;

export { DEFAULT_POSE_IMAGE, DEFAULT_SESSION_IMAGE };

/** Spread onto <ImageWithFallback {...poseImageProps(pose)} /> for srcset, placeholder and focal point. */
export function poseImageProps(pose) {
  const { src, srcSet, lqip, ratio } = getPoseImageSet(pose);
  return { src, srcSet, lqip, ratio, position: getPoseImagePosition(pose) };
}
