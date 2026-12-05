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
    <main className="flex min-h-full flex-col bg-surface">
      <PageHeader title={title} fallbackTo="/profile" />

      <div className="mx-auto flex w-full max-w-[70ch] flex-col gap-6 px-screen py-6">
        {intro && <p className="font-body text-base text-body">{intro}</p>}

        {draft && (
          <p
            role="note"
            className="rounded-card bg-lavender px-3 py-2 font-body text-sm font-semibold text-ink"
          >
            Draft — final text from Tibu
          </p>
        )}

        {lastUpdated && (
          <p className="font-body text-sm text-muted">
            Last updated <time dateTime={lastUpdated}>{lastUpdated}</time>
          </p>
        )}

        {missingMessage && <p className="font-body text-base text-body">{missingMessage}</p>}

        {[...sections, ...(Array.isArray(additions) ? additions : [])].map((section, index) => (
          <section key={`${section.heading}-${index}`} className="flex flex-col gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">{section.heading}</h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="font-body text-sm leading-relaxed text-body">
                {text}
              </p>
            ))}
            {section.list && (
              <ul className="list-disc pl-5 font-body text-sm leading-relaxed text-body">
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
