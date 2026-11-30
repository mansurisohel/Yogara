import { useState, useRef, useEffect } from 'react';

/**
 * ImageWithFallback — themed image wrapper with an instant blurred preview,
 * graceful fallback and explicit control over cropping.
 *
 * Loading experience
 *   - `lqip` (a tiny data-URI preview) is painted immediately, blurred, so the frame
 *     is never an empty box; without it a shimmer skeleton is shown instead.
 *   - `srcSet` + `sizes` let the browser fetch a right-sized image; `loading="lazy"`
 *     keeps off-screen images from competing with the ones you can see.
 *
 * Cropping (`fit`)
 *   "cover"    fills the frame (cropping allowed) — heroes, backgrounds
 *   "contain"  the whole picture stays visible; the frame is filled with the blurred preview
 *   "adaptive" cover when the photo's shape matches the frame (`frameRatio` vs `ratio`,
 *              within 12%), otherwise contain — so a landscape photo is never chopped
 *              to fit a portrait card and a portrait pose is never squashed into a banner
 */
const ADAPTIVE_TOLERANCE = 0.12;

export function resolveFit(fit, ratio, frameRatio) {
  if (fit !== 'adaptive') return fit;
  if (!ratio || !frameRatio) return 'cover';
  return Math.abs(ratio / frameRatio - 1) <= ADAPTIVE_TOLERANCE ? 'cover' : 'contain';
}

export default function ImageWithFallback({
  src,
  srcSet,
  alt = '',
  className = '',
  fit = 'cover',
  position = 'center',
  imgClassName = '',
  sizes,
  lqip,
  ratio,
  frameRatio,
  eager = false,
  ...props
}) {
  const [status, setStatus] = useState('loading'); // loading | loaded | error
  const imgRef = useRef(null);
  const effectiveFit = resolveFit(fit, ratio, frameRatio);

  // A cached image can finish loading before React attaches `onLoad`, which would leave it
  // stuck under its placeholder forever. Checking `complete` after mount fixes that, and
  // re-running on `src` resets state when an instance is reused for a different image.
  useEffect(() => {
    setStatus('loading');
    if (imgRef.current?.complete) {
      setStatus(imgRef.current.naturalWidth > 0 ? 'loaded' : 'error');
    }
  }, [src, srcSet]);

  // The wrapper needs a positioning context for the absolutely-positioned layers. It must NOT
  // hardcode `relative`, though: callers routinely pass `absolute inset-0`, and both utilities
  // set `position`, so the winner would depend on stylesheet order. Only add `relative` when
  // no position class was supplied.
  const hasPosition = /(^|\s)(absolute|fixed|sticky|relative)(\s|$)/.test(className);

  const Fallback = (
    <span className="absolute inset-0 flex items-center justify-center bg-surface-100 dark:bg-dark-800">
      <img src="/brand/yogara-mark.png" alt="" aria-hidden="true" width="256" height="206" className="h-1/3 max-h-20 w-auto opacity-25 dark:hidden" />
      <img src="/brand/yogara-mark-light.png" alt="" aria-hidden="true" width="256" height="206" className="hidden h-1/3 max-h-20 w-auto opacity-20 dark:block" />
    </span>
  );

  const showPlaceholder = status === 'loading' && src;
  const blurBackdrop = lqip && (effectiveFit === 'contain' || showPlaceholder);

  return (
    <div
      className={`${hasPosition ? '' : 'relative'} isolate overflow-hidden bg-surface-100 dark:bg-dark-800 ${className}`}
      role={status === 'error' || !src ? 'img' : undefined}
      aria-label={status === 'error' || !src ? alt : undefined}
      {...props}
    >
      {showPlaceholder && !lqip && <span className="absolute inset-0 skeleton" aria-hidden="true" />}

      {blurBackdrop && (
        // Scaled up so the blur's soft edges are cropped away.
        <span
          aria-hidden="true"
          className="absolute inset-0 scale-110 bg-cover bg-center blur-xl"
          style={{ backgroundImage: `url("${lqip}")` }}
        />
      )}

      {(!src || status === 'error') && Fallback}

      {src && status !== 'error' && (
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={eager ? 'high' : 'auto'}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`relative h-full w-full transition-opacity duration-500 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
          style={{ objectFit: effectiveFit, objectPosition: effectiveFit === 'contain' ? 'center' : position }}
        />
      )}
    </div>
  );
}
