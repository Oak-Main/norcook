import Link from 'next/link'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export function LegalPage({
  eyebrow,
  title,
  intro,
  articleId,
  lastUpdated,
  bluf,
  keyFacts,
  jsonLd,
  children,
}: {
  eyebrow: string
  title: string
  intro: string
  articleId?: string
  lastUpdated?: string
  bluf?: string
  keyFacts?: React.ReactNode
  jsonLd?: Record<string, unknown>
  children: React.ReactNode
}) {
  const headerContent = (
    <>
      <Link
        href="/"
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        ← Norcook home
      </Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
        {eyebrow}
      </p>
      <h1 className="mt-3 text-balance font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
        {title}
      </h1>
      <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
        {intro}
      </p>
      {bluf ? (
        <p className="aeo-bluf mt-4 text-sm leading-relaxed text-foreground/85">
          {bluf}
        </p>
      ) : null}
      {lastUpdated ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Last updated: <time dateTime={lastUpdated}>{lastUpdated}</time>
        </p>
      ) : null}
      {keyFacts ? <div className="mt-5">{keyFacts}</div> : null}
    </>
  )

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        {jsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
            }}
          />
        ) : null}
        {articleId ? (
          <article id={articleId}>
            <header>{headerContent}</header>
            <div className="mt-12 space-y-10 text-[15px] leading-7 text-foreground/85">
              {children}
            </div>
          </article>
        ) : (
          <>
            {headerContent}
            <div className="mt-12 space-y-10 text-[15px] leading-7 text-foreground/85">
              {children}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  )
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section id={id}>
      <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
        {title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}
