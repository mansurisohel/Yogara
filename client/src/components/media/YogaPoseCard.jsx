import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowUpRight, Bookmark } from 'lucide-react';
import ImageWithFallback from './ImageWithFallback';
import { poseImageProps } from '../../utils/imageMap';
import { useFavoritePoses } from '../../hooks/useFavoritePoses';

export const difficultyStyles = {
  beginner:
    'bg-primary-100 text-primary-800 ring-primary-200/70 dark:bg-primary-500/15 dark:text-primary-200 dark:ring-primary-400/25',
  intermediate:
    'bg-accent-100 text-accent-800 ring-accent-200/70 dark:bg-accent-500/15 dark:text-accent-200 dark:ring-accent-400/25',
  advanced:
    'bg-rose-100 text-rose-800 ring-rose-200/70 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/25',
};

export function DifficultyBadge({ level, className = '' }) {
  if (!level) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold capitalize ring-1 ring-inset ${
        difficultyStyles[level] || difficultyStyles.beginner
      } ${className}`}
    >
      {level}
    </span>
  );
}

/**
 * YogaPoseCard — links through to the pose's detail page.
 *
 * The whole card is clickable via a "stretched link" on the title, while the
 * save button sits above it as a real sibling button (a <button> nested inside
 * an <a> is invalid HTML and breaks keyboard / screen-reader use).
 * The photo sits in a fixed frame so every card in a grid lines up.
 * Saved poses persist (see useFavoritePoses).
 */
export default function YogaPoseCard({ pose, linkTo, compact = false, className = '', showBookmark = true }) {
  const { isFavorite, toggleFavorite } = useFavoritePoses();
  const id = pose?._id || pose?.slug;
  const saved = id ? isFavorite(id) : false;

  const handleBookmark = useCallback(() => {
    if (id) toggleFavorite(id);
  }, [id, toggleFavorite]);

  if (!pose) return null;

  const href = linkTo || `/yoga/${id}`;
  const targets = pose.targetAreas?.slice(0, 2).map((a) => a.replace(/_/g, ' ')) || [];

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-app surface-panel shadow-app transition-all duration-300 focus-within:ring-2 focus-within:ring-primary-500 hover:-translate-y-1 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/50 ${className}`}
    >
      {/* Photo */}
      <div className="relative overflow-hidden">
        {/* The photos are 3:4 portraits, so the frame is 3:4 too: nothing is cropped. Frames that
            don't match the photo's shape (compact cards, landscape photos) show the whole pose on a
            blurred backdrop instead of cutting it off. */}
        <ImageWithFallback
          {...poseImageProps(pose)}
          alt=""
          fit="adaptive"
          frameRatio={compact ? 4 / 3 : 3 / 4}
          className={compact ? 'aspect-[4/3] w-full' : 'aspect-[3/4] w-full'}
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />

        {/* Bottom scrim keeps the badge legible on any photo */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-dark-950/55 to-transparent" aria-hidden="true" />

        <span className="pointer-events-none absolute left-2 top-2 sm:left-3 sm:top-3">
          <DifficultyBadge level={pose.difficulty} />
        </span>

        {pose.defaultDuration && (
          <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-dark-950/55 px-2 py-0.5 sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1 text-[0.6875rem] font-medium text-white backdrop-blur-sm">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {pose.defaultDuration}s hold
          </span>
        )}

        <span className="pointer-events-none absolute bottom-3 right-3 flex h-8 w-8 translate-y-1 items-center justify-center rounded-full bg-white/90 text-primary-700 opacity-0 shadow-sm backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 dark:bg-dark-900/90 dark:text-primary-200">
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      {/* Text */}
      <div className={`flex min-w-0 flex-1 flex-col ${compact ? 'p-3.5' : 'p-3 sm:p-5'}`}>
        <h3 className={`font-semibold leading-snug text-body transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300 ${compact ? 'text-sm' : 'text-sm sm:text-base'}`}>
          <Link to={href} className="line-clamp-2 outline-none after:absolute after:inset-0 after:content-['']">
            {pose.name}
          </Link>
        </h3>

        {pose.sanskritName && (
          <p className="mt-0.5 truncate font-serif text-xs italic text-primary-600 dark:text-primary-300">{pose.sanskritName}</p>
        )}

        {!compact && pose.description && (
          <p className="mt-2 line-clamp-2 hidden text-[0.8125rem] leading-relaxed text-muted sm:block">{pose.description}</p>
        )}

        {targets.length > 0 && (
          <div className="mt-auto hidden flex-wrap gap-1.5 pt-3 sm:flex">
            {targets.map((t) => (
              <span key={t} className="truncate rounded-md bg-surface-100 px-2 py-0.5 text-[0.6875rem] capitalize text-muted dark:bg-dark-800">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Save — a sibling of the link, layered above its stretched hit area */}
      {showBookmark && (
        <button
          type="button"
          onClick={handleBookmark}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${pose.name} from saved poses` : `Save ${pose.name}`}
          className="absolute right-1.5 top-1.5 z-10 flex h-9 w-9 sm:right-3 sm:top-3 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition-all duration-200 hover:scale-110 active:scale-95 dark:bg-dark-900/90"
        >
          <Bookmark
            className={`h-4 w-4 transition-colors ${
              saved ? 'fill-primary-600 text-primary-600 dark:fill-primary-300 dark:text-primary-300' : 'text-dark-500 dark:text-dark-300'
            }`}
            aria-hidden="true"
          />
        </button>
      )}
    </article>
  );
}
