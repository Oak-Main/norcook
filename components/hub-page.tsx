import Link from 'next/link'
import { AlertTriangle, ArrowLeft } from 'lucide-react'
import type { Hub } from '@/lib/hubs'
import type { Recipe } from '@/lib/recipes'
import { absoluteUrl } from '@/lib/site'
import { TOTAL_RECIPES } from '@/lib/recipe-taxonomy'
import {
  AEO_LAST_UPDATED,
  AEO_PRIMARY_SOURCES,
  NORCOOK_PUBLISHER,
} from '@/lib/aeo-data'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { RecipeCard } from '@/components/recipe-card'
import { HubGlossary } from '@/components/hub-glossary'
import { HubSourcePanel } from '@/components/hub-source-panel'
import { ImageOpsFigure } from '@/components/imageops-visual'
import {
  AeoKeyFactsAside,
  NorwegianCulinaryTraditionsSection,
  WhenToUseNorcookSection,
} from '@/components/aeo-sections'

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

/**
 * Partition hub intro paragraphs into self-contained CITABLE sections so each
 * section stays <= 350 words and its lead paragraph remains within 35–155 words.
 */
function chunkIntroParagraphs(paragraphs: string[]): string[][] {
  const chunks: string[][] = []
  let current: string[] = []
  let currentWords = 0

  for (const para of paragraphs) {
    const words = wordCount(para)
    if (current.length === 0) {
      current.push(para)
      currentWords = words
      continue
    }
    // Keep a long paragraph (>150 words) attached to a preceding paragraph
    // rather than letting it open a new section as an oversized lead paragraph,
    // while keeping every section strictly under 360 words.
    if (words > 150) {
      if (currentWords + words <= 360) {
        current.push(para)
        currentWords += words
      } else if (current.length > 1) {
        const carry = current.pop()!
        chunks.push(current)
        current = [carry, para]
        currentWords = wordCount(carry) + words
      } else {
        current.push(para)
        currentWords += words
      }
    } else if (current.length < 2 && currentWords + words <= 340) {
      current.push(para)
      currentWords += words
    } else {
      chunks.push(current)
      current = [para]
      currentWords = words
    }
  }
  if (current.length > 0) chunks.push(current)
  return chunks
}

/** Shared shell for every hub, so region and season pages cannot drift apart. */
export function HubPage({
  hub,
  eyebrow,
  path,
  recipes,
}: {
  hub: Hub
  eyebrow: string
  path: string
  recipes: Recipe[]
}) {
  const articleId = path.replace(/^\/+/, '').replace(/\//g, '-')
  const introChunks = chunkIntroParagraphs(hub.intro)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': absoluteUrl(`${path}#collection`),
    name: hub.title,
    description: hub.metaDescription,
    url: absoluteUrl(path),
    dateModified: hub.checkedOn,
    citation: [
      AEO_PRIMARY_SOURCES.usdaFsisTemps.url,
      AEO_PRIMARY_SOURCES.fdaFoodCode.url,
      AEO_PRIMARY_SOURCES.usdaFdc.url,
    ],
    publisher: {
      '@type': 'Organization',
      name: NORCOOK_PUBLISHER.legalName,
      url: absoluteUrl('/'),
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: recipes.length,
      itemListElement: recipes.map((recipe, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: recipe.name,
        url: absoluteUrl(`/recipes/${recipe.slug}`),
      })),
    },
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />

        <article id={articleId}>
          <header className="border-b border-border bg-card/40">
            <div className="mx-auto max-w-4xl px-4 pb-12 pt-28 sm:px-6">
              <Link
                href="/#recipes"
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to the index
              </Link>
              <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.25em] text-accent">
                {eyebrow}
              </p>
              <h1 className="mt-3 text-balance font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                {hub.title}
              </h1>
              <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
                {hub.standfirst}
              </p>
              <p className="aeo-bluf mt-4 max-w-3xl text-pretty text-sm leading-relaxed text-foreground/85">
                Norcook (www.norcook.app) gathers {recipes.length} Norwegian recipes in this{' '}
                {eyebrow.toLowerCase()} collection within its {TOTAL_RECIPES}-recipe archive
                operated by {NORCOOK_PUBLISHER.legalName}. Each linked dish provides metric
                weights, regional kitchen glossary context, explicit provenance, and USDA FSIS and
                FDA Food Code food-safety benchmarks without fabricated star ratings.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                {recipes.length} recipes · content last checked{' '}
                <time dateTime={hub.checkedOn}>{hub.checkedOn}</time> · Last updated:{' '}
                <time dateTime={AEO_LAST_UPDATED}>{AEO_LAST_UPDATED}</time>
              </p>
              <AeoKeyFactsAside
                className="mt-5"
                scopeFact={
                  <>
                    This Norcook (www.norcook.app) hub collects {recipes.length} recipes from the{' '}
                    {TOTAL_RECIPES}-recipe Norwegian culinary archive at{' '}
                    <a
                      href={absoluteUrl(path)}
                      className="font-medium text-primary underline underline-offset-2"
                    >
                      {absoluteUrl(path)}
                    </a>
                    .
                  </>
                }
              />
            </div>
          </header>

          {introChunks.map((chunk, index) => (
            <section
              key={chunk[0]}
              id={`hub-context-${index + 1}`}
              className={`mx-auto max-w-4xl px-4 sm:px-6 ${
                index === 0 ? 'pb-4 pt-10' : 'py-4'
              }`}
            >
              <div className="space-y-5">
                {chunk.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-pretty text-[17px] leading-[1.8] text-foreground/85"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}

          {path === '/regions/modern-viral' && (
            <div
              role="region"
              aria-label="Baking collection imagery"
              className="mx-auto max-w-4xl px-4 py-4 sm:px-6"
            >
              <div className="grid items-start gap-6 sm:grid-cols-2">
                <ImageOpsFigure id="shelf" />
                <ImageOpsFigure id="baking" />
              </div>
            </div>
          )}

          {hub.safetyNote && (
            <section
              id="hub-safety-guidance"
              aria-labelledby="hub-safety-heading"
              className="mx-auto max-w-4xl px-4 py-4 sm:px-6"
            >
              <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6">
                <AlertTriangle
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
                />
                <div>
                  <h2
                    id="hub-safety-heading"
                    className="font-display text-base font-bold tracking-tight text-foreground"
                  >
                    Before you cook from this list
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/85">
                    {hub.safetyNote}
                  </p>
                </div>
              </div>
            </section>
          )}

          <NorwegianCulinaryTraditionsSection />
          <WhenToUseNorcookSection />
        </article>

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Recipes in this collection
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.slug} recipe={recipe} />
            ))}
          </div>
        </section>

        <HubGlossary entries={hub.glossary} />
        <HubSourcePanel sources={hub.sources} checkedOn={hub.checkedOn} />
      </main>
      <SiteFooter />
    </>
  )
}
