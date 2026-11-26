import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, CalendarDays, Clock, ArrowRight, Rss } from 'lucide-react';
import { BLOG_POSTS, CATEGORIES } from '../data/blogPosts';
import ImageWithFallback from '../components/media/ImageWithFallback';
import { getPoseImagePosition } from '../utils/imageMap';
import YogaBackground from '../components/ui/YogaBackground';
import EmptyState from '../components/ui/EmptyState';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const fadeInUp = {
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
};

function FeaturedCard({ post }) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-app shadow-app transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated lg:flex-row"
    >
      <ImageWithFallback
        src={post.image}
        alt=""
        fit="cover"
        position={getPoseImagePosition({ imageUrl: post.image })}
        className="aspect-[16/9] w-full lg:aspect-auto lg:w-2/5"
        imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
      />
      <div className="flex flex-1 flex-col justify-center p-6 surface-panel sm:p-8">
        <span className="mb-3 inline-flex w-fit items-center rounded-full bg-primary-100 px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
          {post.category}
        </span>
        <h2 className="heading-display text-xl text-body transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300 sm:text-2xl">
          {post.title}
        </h2>
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">{post.excerpt}</p>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-subtle">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(post.date)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readTime} min read
          </span>
        </div>

        <span className="mt-5 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary-700 dark:text-primary-300">
          Read the article
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function PostCard({ post, index }) {
  return (
    <motion.div {...fadeInUp} transition={{ ...fadeInUp.transition, delay: Math.min(index, 6) * 0.05 }}>
      <Link
        to={`/blog/${post.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-app surface-panel shadow-app transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/40"
      >
        <ImageWithFallback
          src={post.image}
          alt=""
          fit="cover"
          position={getPoseImagePosition({ imageUrl: post.image })}
          className="aspect-[16/10] w-full"
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />

        <div className="flex flex-1 flex-col p-5">
          <span className="mb-2.5 inline-flex w-fit items-center rounded-full bg-primary-100 px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
            {post.category}
          </span>

          <h3 className="text-base font-semibold leading-snug text-body transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300">
            {post.title}
          </h3>

          <p className="mt-2 line-clamp-2 flex-1 text-[0.8125rem] leading-relaxed text-muted">{post.excerpt}</p>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-app pt-3 text-xs text-subtle">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(post.date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {post.readTime} min
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function BlogPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const [featured, ...rest] = BLOG_POSTS;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rest.filter((p) => {
      const matchesCategory = category === 'All' || p.category === category;
      const matchesSearch = !q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [rest, search, category]);

  const showFeatured = !search && category === 'All';

  return (
    <div className="relative">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-app wash-primary">
        <YogaBackground variant="library" />
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-2xl">
            <p className="eyebrow mb-3 inline-flex items-center gap-1.5">
              <Rss className="h-3.5 w-3.5" aria-hidden="true" />
              The Journal
            </p>
            <h1 className="heading-display text-[2rem] text-body sm:text-5xl">Notes on practice</h1>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted sm:text-base">
              Grounded, practical writing on yoga, breath, flexibility and building a practice that
              actually survives a busy week.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="sticky top-16 z-30 border-b border-app glass lg:top-18">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="relative min-w-0 sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles…"
              aria-label="Search articles"
              className="h-10 w-full rounded-xl border border-app surface-panel pl-10 pr-4 text-sm text-body transition-colors focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  category === c
                    ? 'bg-primary-600 text-white dark:bg-primary-300 dark:text-dark-950'
                    : 'border border-app surface-panel text-muted hover:border-primary-300 hover:text-body dark:hover:border-primary-500/50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Posts */}
      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {showFeatured && (
          <div className="mb-10">
            <FeaturedCard post={featured} />
          </div>
        )}

        {filtered.length === 0 && !(showFeatured && filtered.length === rest.length) ? (
          <EmptyState title="No articles match that" message="Try a different search term or category." />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post, i) => (
              <PostCard key={post.slug} post={post} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
