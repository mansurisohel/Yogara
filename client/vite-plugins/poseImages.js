/**
 * Vite plugin: exposes the contents of public/images/poses as a virtual module.
 *
 *   import poseFiles from 'virtual:pose-images';
 *   // [{ file: 'warrior-ii', url: '/images/poses/warrior-ii.jpg' }, ...]
 *
 * That folder is the single source of truth for pose photos: drop a correctly
 * named image in and it is picked up automatically (dev: instantly, build: at
 * build time) — no hand-maintained slug table to forget to update.
 *
 * `scripts/optimize_images.py` additionally writes `optimized/manifest.json` (intrinsic size,
 * available WebP widths and a tiny blurred placeholder per photo). When present, each entry
 * also carries `w`, `h`, `srcSet` (WebP) and `lqip`, so the UI can load a right-sized image
 * and show an instant blurred preview. Photos without a manifest entry still work, just
 * without those extras.
 */
import fs from 'node:fs';
import path from 'node:path';

const VIRTUAL_ID = 'virtual:pose-images';
const RESOLVED_ID = '\0' + VIRTUAL_ID;
const IMAGE_EXT = /\.(jpe?g|png|webp|avif)$/i;
const URL_BASE = '/images/poses/';

/** Pure: turn a directory listing into the module's data. Exported for tests. */
export function listPoseImages(dir) {
  let names = [];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  return names
    .filter((n) => IMAGE_EXT.test(n) && !n.startsWith('.') && !n.startsWith('_'))
    .sort()
    .map((n) => ({ file: n.replace(IMAGE_EXT, ''), url: URL_BASE + encodeURIComponent(n) }));
}

/** Pure: merge the optimiser's manifest into the plain file list. Exported for tests. */
export function withOptimized(files, manifest = {}) {
  return files.map((f) => {
    const m = manifest[f.file];
    if (!m) return f;
    const srcSet = m.widths.map((w) => `${URL_BASE}optimized/${encodeURIComponent(f.file)}-${w}.webp ${w}w`).join(', ');
    return { ...f, w: m.w, h: m.h, srcSet, lqip: m.lqip };
  });
}

function readManifest(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'optimized', 'manifest.json'), 'utf8'));
  } catch {
    return {};
  }
}

export default function poseImagesPlugin({ dir = 'public/images/poses' } = {}) {
  let absDir;
  return {
    name: 'yogara-pose-images',
    configResolved(config) {
      absDir = path.resolve(config.root, dir);
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      return `export default ${JSON.stringify(withOptimized(listPoseImages(absDir), readManifest(absDir)))};`;
    },
    configureServer(server) {
      server.watcher.add(absDir);
      const refresh = (file) => {
        if (!path.resolve(file).startsWith(absDir) || /optimized[\\/](?!manifest\.json)/.test(file)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}
