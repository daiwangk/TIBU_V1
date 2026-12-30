import PageHeader from '../../components/ui/PageHeader';

/**
 * Shared layout for the static content pages (About, Privacy, Terms, Help).
 *
 * @param {{
 *   title: string,
 *   intro?: string,
 *   draft?: boolean,
 *   lastUpdated?: string,
 *   sections?: import('../../lib/clientContent.js').ContentSection[],
 *   additions?: import('../../lib/clientContent.js').ContentSection[]|null,
 *   missingMessage?: string,
 *   children?: React.ReactNode,
 * }} props
 */
export default function StaticPage({ title, intro, draft = false, lastUpdated, sections = [], additions, missingMessage, children }) {
  return (
    <main className="flex min-h-svh flex-col bg-bg">
      <PageHeader title={title} fallbackTo="/profile" />

      <div className="mx-auto flex w-full max-w-[70ch] flex-col gap-5 px-screen pt-6 pb-12 md:pt-10">
        {intro && <p className="[overflow-wrap:anywhere] font-editorial text-2xl leading-snug text-primary md:text-3xl">{intro}</p>}

        {draft && (
          <p
            role="note"
            className="rounded-card border border-border bg-lavender px-4 py-3 font-body text-sm font-semibold text-ink"
          >
            Draft — pending publication
          </p>
        )}

        {lastUpdated && (
          <p className="font-body text-sm text-muted">
            Last updated <time dateTime={lastUpdated}>{lastUpdated}</time>
          </p>
        )}

        {missingMessage && <p className="font-body text-base text-body">{missingMessage}</p>}

        {[...sections, ...(Array.isArray(additions) ? additions : [])].map((section, index) => (
          <section key={`${section.heading}-${index}`} className="flex flex-col gap-3 [overflow-wrap:anywhere] rounded-card-lg border border-border bg-surface p-5 shadow-soft md:p-7">
            <h2 className="font-heading text-xl font-bold text-primary">{section.heading}</h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="font-body text-base leading-relaxed text-body">
                {text}
              </p>
            ))}
            {section.list && (
              <ul className="list-disc pl-5 [overflow-wrap:anywhere] font-body text-base leading-relaxed text-body">
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {children}

        {import.meta.env.DEV && additions === null && (
          <p className="font-body text-sm text-muted">Client additions are not configured for this page.</p>
        )}
      </div>
    </main>
  );
}
