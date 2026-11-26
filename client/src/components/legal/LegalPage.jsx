import { motion } from 'framer-motion';

/**
 * LegalPage — shared shell for Privacy Policy / Terms pages so both stay
 * visually identical and neither duplicates the header/section markup.
 * `sections` is an array of { heading, body } where body is an array of
 * paragraph strings.
 */
export default function LegalPage({ title, updated, intro, sections }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-10 border-b border-app pb-8"
      >
        <h1 className="heading-display text-3xl text-body sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-subtle">Last updated {updated}</p>
        {intro && <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">{intro}</p>}
      </motion.header>

      <div className="space-y-9">
        {sections.map(({ heading, body }, i) => (
          <motion.section
            key={heading}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: Math.min(i, 6) * 0.04 }}
          >
            <h2 className="mb-2.5 text-lg font-semibold text-body">{heading}</h2>
            <div className="space-y-3">
              {body.map((p, j) => (
                <p key={j} className="text-[0.9375rem] leading-relaxed text-muted">
                  {p}
                </p>
              ))}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
