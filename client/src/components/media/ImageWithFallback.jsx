import { useState, useRef, useEffect } from 'react';

/**
 * ImageWithFallback — themed image wrapper with skeleton, graceful fallback
 * and an explicit `fit` mode.
 *
 * fit="cover"   → fills the frame (cropping allowed) — good for cards/heroes
 * fit="contain" → the whole subject stays visible — used on pose detail pages
 *                 where cropping a pose would defeat the purpose.
 */
export default function ImageWithFallback({
  src,
  alt = '',
  className = '',
  fit = 'cover',
  position = 'center',
  imgClassName = '',
  sizes,
  eager = false,
  ...props
}) {
  const [status, setStatus] = useState('loading'); // loading | loaded | error
  const imgRef = useRef(null);

  // If the browser already has this image cached (very common for repeated
  // pose photos across cards, or navigating back to a page), the native
  // `load` event can fire before React finishes attaching the `onLoad`
  // handler below. That's a well-known React quirk, and without this check
  // it leaves `status` stuck at 'loading' forever — the image is fully
  // rendered in the DOM but permanently invisible under its own skeleton.
  // Re-running on `src` change also resets state when a component instance
  // is reused for a different image (e.g. paging through session poses).
  useEffect(() => {
    setStatus('loading');
    if (imgRef.current?.complete) {
      setStatus(imgRef.current.naturalWidth > 0 ? 'loaded' : 'error');
    }
  }, [src]);

  // The wrapper needs a positioning context for the absolutely-positioned
  // skeleton and fallback. It must NOT hardcode `relative`, though: callers
  // routinely pass `absolute inset-0` to make the image fill a parent, and
  // because both utilities set `position` the winner would be decided by
  // Tailwind's stylesheet order rather than intent — silently leaving the
  // image in flow. So only add `relative` when no position class was supplied.
  const hasPosition = /(^|\s)(absolute|fixed|sticky|relative)(\s|$)/.test(className);

  const Fallback = (
    <span className="absolute inset-0 flex items-center justify-center bg-surface-100 dark:bg-dark-800">
      <img
        src="/brand/yogara-mark.png"
        alt=""
        aria-hidden="true"
        className="h-1/3 max-h-20 w-auto opacity-25 dark:hidden"
      />
      <img
        src="/brand/yogara-mark-light.png"
        alt=""
        aria-hidden="true"
        className="hidden h-1/3 max-h-20 w-auto opacity-20 dark:block"
      />
    </span>
  );

  return (
    <div
      className={`${hasPosition ? '' : 'relative'} isolate overflow-hidden bg-surface-100 dark:bg-dark-800 ${className}`}
      role={status === 'error' || !src ? 'img' : undefined}
      aria-label={status === 'error' || !src ? alt : undefined}
      {...props}
    >
      {status === 'loading' && src && <span className="absolute inset-0 skeleton" aria-hidden="true" />}

      {(!src || status === 'error') && Fallback}

      {src && status !== 'error' && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          sizes={sizes}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={eager ? 'high' : 'auto'}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`h-full w-full transition-opacity duration-500 ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
          style={{ objectFit: fit, objectPosition: position }}
        />
      )}
    </div>
  );
}
