import { useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarDays, Clock, Quote, ChevronRight } from 'lucide-react';
import { getPostBySlug, getRelatedPosts } from '../data/blogPosts';
import ImageWithFallback from '../components/media/ImageWithFallback';
import { getPoseImagePosition } from '../utils/imageMap';
import NewsletterSignup from '../components/marketing/NewsletterSignup';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

function Block({ block }) {
  switch (block.type) {
    case 'h2':
      return <h2 className="heading-display mb-3 mt-9 text-xl text-body sm:text-2xl">{block.text}</h2>;
    case 'quote':
      return (
        <blockquote className="my-7 flex gap-3 border-l-2 border-accent-400 pl-5 italic text-body/90">
          <Quote className="mt-1 h-5 w-5 shrink-0 text-accent-500/70" aria-hidden="true" />
          <span className="font-serif text-lg leading-relaxed sm:text-xl">{block.text}</span>
        </blockquote>
      );
    case 'list':
      return (
        <ul className="my-5 space-y-2.5">
          {block.items.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-muted">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" aria-hidden="true" />
              <span className="min-w-0">{item}</span>
            </li>
          ))}
        </ul>
      );
    default:
      return <p className="my-4 text-[0.9375rem] leading-[1.8] text-muted sm:text-base">{block.text}</p>;
  }
}

export default function BlogPostPage() {
  const { slug } = useParams();
  const post = getPostBySlug(slug);
  const related = getRelatedPosts(post, 3);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!post) return <Navigate to="/blog" replace />;

  return (
    <article className="relative">
      {/* Hero */}
      <div className="relative isolate overflow-hidden">
        <ImageWithFallback src={post.image} alt="" fit="cover" position={getPoseImagePosition({ imageUrl: post.image })} className="absolute inset-0 h-full w-full" />
        <span className="absolute inset-0 bg-gradient-to-t from-dark-950/92 via-dark-950/60 to-dark-950/35" aria-hidden="true" />
        <span className="absolute inset-0 bg-dark-950/25" aria-hidden="true" />

        <div className="relative mx-auto flex min-h-[22rem] w-full max-w-3xl flex-col justify-end px-4 pb-10 pt-28 sm:px-6 sm:pb-14 lg:px-8">
          <Link
            to="/blog"
            className="mb-6 inline-flex w-fit items-center gap-1.5 rounded-lg text-sm font-medium text-white/80 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to journal
          </Link>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="mb-3 inline-flex w-fit items-center rounded-full bg-white/10 px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-accent-300 backdrop-blur-sm">
              {post.category}
            </span>
            <h1 className="heading-display text-[1.75rem] leading-tight text-white sm:text-4xl">{post.title}</h1>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
              <span className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500/80 text-xs font-semibold text-white">
                  {post.author.name.charAt(0)}
                </span>
                {post.author.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDate(post.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {post.readTime} min read
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <p className="text-lg leading-relaxed text-body/90 sm:text-xl">{post.excerpt}</p>

        <div>
          {post.content.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </div>

        <div className="mt-10 flex items-center gap-4 rounded-2xl border border-app surface-muted p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-600 text-base font-semibold text-white dark:bg-primary-300 dark:text-dark-950">
            {post.author.name.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-body">{post.author.name}</p>
            <p className="text-xs text-subtle">{post.author.role}</p>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-app p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-body">Stay in the loop</h2>
          <p className="mt-1.5 text-sm text-muted">New articles on practice, breath and building a routine that lasts.</p>
          <NewsletterSignup className="mt-5" tone="light" />
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="border-t border-app py-12 sm:py-16">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="heading-display text-2xl text-body">More from the journal</h2>
              <Link
                to="/blog"
                className="inline-flex shrink-0 items-center gap-1 rounded text-sm font-medium text-primary-700 transition-colors hover:underline dark:text-primary-300"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {related.map((p) => (
                <Link
                  key={p.slug}
                  to={`/blog/${p.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-app surface-panel shadow-app transition-all duration-300 hover:-translate-y-1 hover:border-primary-300 hover:shadow-elevated dark:hover:border-primary-500/40"
                >
                  <ImageWithFallback
                    src={p.image}
                    alt=""
                    fit="cover"
                    position={getPoseImagePosition({ imageUrl: p.image })}
                    className="aspect-[16/10] w-full"
                    imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="p-4">
                    <span className="mb-1.5 inline-flex text-[0.6875rem] font-semibold uppercase tracking-wide text-primary-700 dark:text-primary-300">
                      {p.category}
                    </span>
                    <h3 className="text-sm font-semibold leading-snug text-body transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300">
                      {p.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
