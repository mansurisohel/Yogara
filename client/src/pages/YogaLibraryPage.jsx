import { useState, useEffect, useMemo, useCallback, useDeferredValue, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X, ArrowRight, Sparkles, Bookmark, SlidersHorizontal, ArrowDownAZ, Check } from 'lucide-react';
import api, { errorMessage } from '../services/api';
import YogaPoseCard, { DifficultyBadge } from '../components/media/YogaPoseCard';
import ImageWithFallback from '../components/media/ImageWithFallback';
import YogaBackground from '../components/ui/YogaBackground';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { getPoseImage, getPoseImagePosition } from '../utils/imageMap';
import { useFavoritePoses } from '../hooks/useFavoritePoses';
import { filterPoses, COLLECTIONS } from '../utils/poseFilters';

const PAGE_SIZE = 24;

const DIFFICULTIES = [
  { value: '', label: 'All levels' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const CATEGORIES = [
  { value: 'standing', label: 'Standing' },
  { value: 'seated', label: 'Seated' },
  { value: 'balance', label: 'Balance' },
  { value: 'backbend', label: 'Backbends' },
  { value: 'forward_bend', label: 'Forward bends' },
  { value: 'hip_opener', label: 'Hip openers' },
  { value: 'twist', label: 'Twists' },
  { value: 'inversion', label: 'Inversions' },
  { value: 'supine', label: 'Lying down' },
  { value: 'arm_balance', label: 'Arm balances' },
  { value: 'restorative', label: 'Restorative' },
  { value: 'breathing', label: 'Breathing' },
  { value: 'meditation', label: 'Meditation' },
];

const SORTS = [
  { value: 'name', label: 'A – Z' },
  { value: 'difficulty', label: 'Easiest first' },
  { value: 'duration', label: 'Shortest hold' },
];

const selectClass =
  'h-10 min-w-0 appearance-none rounded-xl border border-app surface-panel bg-no-repeat pl-3.5 pr-9 text-sm text-body ' +
  'transition-colors focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15';
const chevron = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%239c9382' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")",
  backgroundPosition: 'right 0.75rem center',
  backgroundSize: '1rem',
};

const labelFor = (list, value) => list.find((o) => o.value === value)?.label || value;
const pretty = (s) => s.replace(/_/g, ' ');

/** Same featured pose all day. */
function pickFeatured(poses) {
  if (!poses.length) return null;
  return poses[Math.floor(Date.now() / 86400000) % poses.length];
}

function Chip({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'border-primary-600 bg-primary-600 text-white dark:border-primary-300 dark:bg-primary-300 dark:text-dark-950'
          : 'border-app text-muted hover:border-primary-300 hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800'
      }`}
    >
      {children}
      {count != null && <span className={`text-xs ${active ? 'opacity-80' : 'text-subtle'}`}>{count}</span>}
    </button>
  );
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-app surface-panel" aria-hidden="true">
      <div className="aspect-[4/5] animate-pulse bg-surface-200 dark:bg-dark-800" />
      <div className="space-y-2.5 p-3 sm:p-5">
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-200 dark:bg-dark-800" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-surface-200 dark:bg-dark-800" />
        <div className="h-3 w-full animate-pulse rounded bg-surface-200 dark:bg-dark-800" />
      </div>
    </div>
  );
}

export default function YogaLibraryPage() {
  const [poses, setPoses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [sheetOpen, setSheetOpen] = useState(false);
  const searchRef = useRef(null);
  const { favorites } = useFavoritePoses();

  // All filter state lives in the URL: it survives refresh, can be shared, and
  // the back button steps through filter changes.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const level = params.get('level') || '';
  const area = params.get('area') || '';
  const sort = SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'name';
  const savedOnly = params.get('saved') === '1';
  const cats = useMemo(() => (params.get('cat') || '').split(',').filter(Boolean), [params]);
  const collectionId = params.get('collection') || '';

  const update = useCallback(
    (changes) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(changes)) {
            if (v === '' || v == null || v === false || (Array.isArray(v) && !v.length)) next.delete(k);
            else next.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : v);
          }
          return next;
        },
        { replace: true }
      );
      setVisible(PAGE_SIZE);
    },
    [setParams]
  );

  const fetchPoses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/api/yoga/poses');
      setPoses(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setError(errorMessage(err, 'We could not load the pose library.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPoses();
  }, [fetchPoses]);

  // "/" focuses the search box (like most docs/catalog sites); Escape inside it clears.
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (e.key === '/' && !['input', 'textarea', 'select'].includes(tag) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setSheetOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [sheetOpen]);

  const deferredQuery = useDeferredValue(q);

  const areas = useMemo(() => {
    const set = new Set();
    poses.forEach((p) => p.targetAreas?.forEach((a) => set.add(a)));
    return [...set].sort();
  }, [poses]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    poses.forEach((p) => p.categories?.forEach((c) => (counts[c] = (counts[c] || 0) + 1)));
    return counts;
  }, [poses]);

  const results = useMemo(
    () => filterPoses(poses, { query: deferredQuery, level, cats, area, savedOnly, savedIds: favorites, sort }),
    [poses, deferredQuery, level, cats, area, savedOnly, favorites, sort]
  );

  const activeFilters = [
    ...(q ? [{ key: 'q', label: `“${q}”`, clear: { q: '' } }] : []),
    ...(level ? [{ key: 'level', label: labelFor(DIFFICULTIES, level), clear: { level: '' } }] : []),
    ...(collectionId
      ? [{ key: 'collection', label: COLLECTIONS.find((c) => c.id === collectionId)?.label || 'Collection', clear: { collection: '', cat: '' } }]
      : cats.map((c) => ({ key: `cat-${c}`, label: labelFor(CATEGORIES, c), clear: { cat: cats.filter((x) => x !== c) } }))),
    ...(area ? [{ key: 'area', label: pretty(area), clear: { area: '' } }] : []),
    ...(savedOnly ? [{ key: 'saved', label: 'Saved', clear: { saved: false } }] : []),
  ];
  const hasFilters = activeFilters.length > 0;
  const clearAll = () => update({ q: '', level: '', cat: '', area: '', saved: false, collection: '' });

  const toggleCategory = (value) => {
    const next = cats.includes(value) ? cats.filter((c) => c !== value) : [...cats, value];
    update({ cat: next, collection: '' });
  };
  const pickCollection = (c) => {
    if (collectionId === c.id) update({ collection: '', cat: '' });
    else update({ collection: c.id, cat: c.categories });
  };

  const featured = useMemo(() => pickFeatured(poses), [poses]);
  const shown = results.slice(0, visible);

  const levelChips = DIFFICULTIES.map((d) => (
    <Chip key={d.value || 'all'} active={level === d.value} onClick={() => update({ level: d.value })}>{d.label}</Chip>
  ));
  const savedChip = (
    <Chip active={savedOnly} onClick={() => update({ saved: !savedOnly })} count={favorites.length}>
      <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} aria-hidden="true" /> Saved
    </Chip>
  );
  const categoryChips = CATEGORIES.filter((c) => categoryCounts[c.value]).map((c) => (
    <Chip key={c.value} active={cats.includes(c.value)} onClick={() => toggleCategory(c.value)} count={categoryCounts[c.value]}>{c.label}</Chip>
  ));

  return (
    <div className="relative">
      {/* ------------------------------ Header ------------------------------ */}
      <section className="relative overflow-hidden border-b border-app wash-primary">
        <YogaBackground variant="library" />
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="enter max-w-2xl">
            <p className="eyebrow mb-3">The library</p>
            <h1 className="heading-display text-[2rem] text-body sm:text-5xl">Yoga pose library</h1>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted sm:text-base">
              Every pose Yogara draws from, with step-by-step instructions, breath guidance, benefits, and the
              common mistakes worth avoiding.
            </p>
          </div>

          {/* Search */}
          <div className="enter enter-1 mt-8 max-w-xl">
            <label htmlFor="pose-search" className="sr-only">Search poses</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" aria-hidden="true" />
              <input
                id="pose-search"
                ref={searchRef}
                type="search"
                value={q}
                onChange={(e) => update({ q: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.preventDefault(); update({ q: '' }); } }}
                placeholder="Search poses, Sanskrit names or body areas…"
                autoComplete="off"
                className="h-12 w-full rounded-2xl border border-app bg-white pl-11 pr-11 text-sm text-body shadow-app transition-colors placeholder:text-subtle focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15 dark:bg-dark-800 [&::-webkit-search-cancel-button]:hidden"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => update({ q: '' })}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-subtle transition-colors hover:bg-surface-100 hover:text-body dark:hover:bg-dark-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------- Browse by goal -------------------------- */}
      {!loading && !error && poses.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8" aria-labelledby="goal-heading">
          <h2 id="goal-heading" className="mb-3 text-sm font-semibold text-body">Browse by goal</h2>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
            {COLLECTIONS.map((c) => {
              const active = collectionId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickCollection(c)}
                  className={`min-w-[9.5rem] shrink-0 rounded-2xl border p-4 text-left transition-all sm:min-w-0 ${
                    active
                      ? 'border-primary-500 bg-primary-50 shadow-app dark:border-primary-400 dark:bg-primary-500/10'
                      : 'border-app surface-panel hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-app dark:hover:border-primary-500/50'
                  }`}
                >
                  <span className="block text-sm font-semibold text-body">{c.label}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted">{c.hint}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ----------------------- Featured pose (no filters) ---------------- */}
      {featured && !hasFilters && !loading && !error && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8" aria-label="Featured pose">
          <Link
            to={`/yoga/${featured._id || featured.slug}`}
            className="group relative block overflow-hidden rounded-2xl border border-app shadow-app transition-all duration-300 hover:shadow-elevated"
          >
            <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
              <div className="relative overflow-hidden">
                <ImageWithFallback
                  src={getPoseImage(featured)}
                  alt=""
                  fit="cover"
                  position={getPoseImagePosition(featured)}
                  className="aspect-[16/10] w-full lg:h-full lg:aspect-auto lg:min-h-[19rem]"
                  imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  sizes="(max-width: 1024px) 100vw, 60vw"
                />
              </div>
              <div className="flex flex-col justify-center p-6 surface-panel sm:p-8">
                <div className="mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent-500 dark:text-accent-300" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-600 dark:text-accent-300">Pose of the day</span>
                </div>
                <h2 className="heading-display text-2xl text-body">{featured.name}</h2>
                {featured.sanskritName && (
                  <p className="mt-1 font-serif text-sm italic text-primary-600 dark:text-primary-300">{featured.sanskritName}</p>
                )}
                {featured.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{featured.description}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <DifficultyBadge level={featured.difficulty} />
                  {featured.targetAreas?.slice(0, 3).map((a) => (
                    <span key={a} className="rounded-md bg-surface-100 px-2 py-0.5 text-[0.6875rem] capitalize text-muted dark:bg-dark-800">{pretty(a)}</span>
                  ))}
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary-700 transition-colors group-hover:text-primary-600 dark:text-primary-300">
                  Learn this pose <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* ---------------------------- Filters ------------------------------ */}
      <section className="sticky top-16 z-20 mt-8 border-y border-app bg-white/90 backdrop-blur-md dark:bg-dark-900/90 lg:top-18" aria-label="Filter poses">
        <div className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          {/* Phones: one compact row; everything else lives in the sheet. */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-app px-3.5 text-sm font-medium text-body transition-colors hover:bg-surface-100 dark:hover:bg-dark-800"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
              {activeFilters.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-600 px-1.5 text-[0.6875rem] font-semibold text-white dark:bg-primary-300 dark:text-dark-950">
                  {activeFilters.length}
                </span>
              )}
            </button>
            <label htmlFor="sort-poses-m" className="sr-only">Sort poses</label>
            <select id="sort-poses-m" value={sort} onChange={(e) => update({ sort: e.target.value === 'name' ? '' : e.target.value })} className={`${selectClass} flex-1`} style={chevron}>
              {SORTS.map((s2) => <option key={s2.value} value={s2.value}>{s2.label}</option>)}
            </select>
            <p className="shrink-0 text-xs text-muted" role="status" aria-live="polite">{loading ? '…' : results.length}</p>
          </div>

          {/* Tablet / desktop: full controls inline. */}
          <div className="hidden space-y-3 md:block">
            <div className="flex flex-wrap items-center gap-2">{levelChips}{savedChip}</div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-wrap lg:overflow-visible">{categoryChips}</div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-subtle" aria-hidden="true" />
                <label htmlFor="area-filter" className="sr-only">Body area</label>
                <select id="area-filter" value={area} onChange={(e) => update({ area: e.target.value })} className={selectClass} style={chevron}>
                  <option value="">Any body area</option>
                  {areas.map((a2) => <option key={a2} value={a2}>{pretty(a2)}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <ArrowDownAZ className="h-4 w-4 text-subtle" aria-hidden="true" />
                <label htmlFor="sort-poses" className="sr-only">Sort poses</label>
                <select id="sort-poses" value={sort} onChange={(e) => update({ sort: e.target.value === 'name' ? '' : e.target.value })} className={selectClass} style={chevron}>
                  {SORTS.map((s2) => <option key={s2.value} value={s2.value}>{s2.label}</option>)}
                </select>
              </div>
              <p className="ml-auto text-sm text-muted" role="status" aria-live="polite">
                {loading ? 'Loading…' : `${results.length} ${results.length === 1 ? 'pose' : 'poses'}`}
              </p>
            </div>
          </div>

          {hasFilters && (
            <div className="no-scrollbar -mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => update(f.clear)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-50 py-1 pl-3 pr-2 text-xs font-medium capitalize text-primary-800 transition-colors hover:bg-primary-100 dark:bg-primary-500/15 dark:text-primary-200"
                  aria-label={`Remove filter ${f.label}`}
                >
                  {f.label}
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={clearAll} className="shrink-0 px-1 text-xs font-semibold text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
                Clear all
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Mobile filter sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filter poses">
          <button type="button" aria-label="Close filters" onClick={() => setSheetOpen(false)} className="absolute inset-0 bg-dark-950/55 backdrop-blur-sm" />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl border-t border-app shadow-elevated" style={{ backgroundColor: 'var(--app-panel)' }}>
            <div className="flex items-center justify-between border-b border-app px-5 py-4">
              <h2 className="text-base font-semibold text-body">Filters</h2>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-100 hover:text-body dark:hover:bg-dark-800">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-6 overflow-y-auto px-5 py-5">
              <div><h3 className="mb-2.5 text-sm font-medium text-body">Level</h3><div className="flex flex-wrap gap-2">{levelChips}</div></div>
              <div><h3 className="mb-2.5 text-sm font-medium text-body">Type of pose</h3><div className="flex flex-wrap gap-2">{categoryChips}</div></div>
              <div>
                <h3 className="mb-2.5 text-sm font-medium text-body">Body area</h3>
                <select value={area} onChange={(e) => update({ area: e.target.value })} className={`${selectClass} w-full`} style={chevron} aria-label="Body area">
                  <option value="">Any body area</option>
                  {areas.map((a2) => <option key={a2} value={a2}>{pretty(a2)}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">{savedChip}</div>
            </div>
            <div className="flex gap-3 border-t border-app px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button variant="ghost" className="flex-1" onClick={clearAll} disabled={!hasFilters}>Clear all</Button>
              <Button className="flex-1" icon={Check} onClick={() => setSheetOpen(false)}>Show {results.length} {results.length === 1 ? 'pose' : 'poses'}</Button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------ Grid ------------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : error ? (
          <ErrorState title="We couldn't load the library" message={error} onRetry={fetchPoses} />
        ) : results.length === 0 ? (
          savedOnly && !favorites.length ? (
            <EmptyState
              icon={Bookmark}
              title="No saved poses yet"
              message="Tap the bookmark on any pose to keep it here for quick access."
              action={<Button variant="secondary" size="sm" onClick={() => update({ saved: false })}>Browse all poses</Button>}
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No poses match your filters"
              message="Try a different search, or remove a filter to see more."
              action={hasFilters && <Button variant="secondary" size="sm" onClick={clearAll}>Clear all filters</Button>}
            />
          )
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {shown.map((pose) => <YogaPoseCard key={pose._id} pose={pose} />)}
            </div>
            {visible < results.length && (
              <div className="mt-10 flex flex-col items-center gap-2">
                <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>Show more poses</Button>
                <p className="text-xs text-subtle">Showing {shown.length} of {results.length}</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
