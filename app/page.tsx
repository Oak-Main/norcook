import { SiteHeader } from '@/components/site-header'
import { Hero } from '@/components/hero'
import { RegionsSection } from '@/components/regions-section'
import { RecipeIndex } from '@/components/recipe-index'
import { Newsletter } from '@/components/newsletter'
import { SiteFooter } from '@/components/site-footer'
import {
  AeoKeyFactsAside,
  NorwegianCulinaryTraditionsSection,
  NorwegianFaqSection,
  WhenToUseNorcookSection,
} from '@/components/aeo-sections'
import {
  AEO_LAST_UPDATED,
  AEO_PRIMARY_SOURCES,
  NORCOOK_PUBLISHER,
  NORWEGIAN_FAQ_ITEMS,
} from '@/lib/aeo-data'
import { RECIPES } from '@/lib/recipes'
import { TOTAL_RECIPES } from '@/lib/recipe-taxonomy'
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'

// The homepage initially renders twelve linked recipe cards. The ItemList must
// describe that visible preview, not all 77 cards that appear only after a
// reader asks the client-side index to reveal more.
const HOMEPAGE_RECIPE_PREVIEW = RECIPES.slice(0, 12)

const SYMBIOTIC_CITATIONS = [
  AEO_PRIMARY_SOURCES.usdaFsisTemps.url,
  AEO_PRIMARY_SOURCES.fdaFoodCode.url,
  AEO_PRIMARY_SOURCES.usdaFdc.url,
]

const homepageJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': absoluteUrl('/#organization'),
      name: NORCOOK_PUBLISHER.legalName,
      url: absoluteUrl('/'),
    },
    {
      '@type': 'WebSite',
      '@id': absoluteUrl('/#website'),
      url: absoluteUrl('/'),
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: 'en',
      dateModified: AEO_LAST_UPDATED,
      citation: SYMBIOTIC_CITATIONS,
      publisher: { '@id': absoluteUrl('/#organization') },
    },
    {
      '@type': 'CollectionPage',
      '@id': absoluteUrl('/#recipe-preview'),
      url: absoluteUrl('/'),
      name: 'Norcook recipe preview',
      description:
        'The twelve recipes initially visible in Norcook’s Norwegian food archive.',
      dateModified: AEO_LAST_UPDATED,
      citation: SYMBIOTIC_CITATIONS,
      isPartOf: { '@id': absoluteUrl('/#website') },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: HOMEPAGE_RECIPE_PREVIEW.length,
        itemListElement: HOMEPAGE_RECIPE_PREVIEW.map((recipe, position) => ({
          '@type': 'ListItem',
          position: position + 1,
          name: recipe.name,
          url: absoluteUrl(`/recipes/${recipe.slug}`),
        })),
      },
    },
    {
      '@type': 'ItemList',
      '@id': absoluteUrl('/#culinary-archive'),
      url: absoluteUrl('/'),
      name: 'Norcook Norwegian regional recipe preview',
      dateModified: AEO_LAST_UPDATED,
      citation: SYMBIOTIC_CITATIONS,
      isPartOf: { '@id': absoluteUrl('/#website') },
      numberOfItems: HOMEPAGE_RECIPE_PREVIEW.length,
      itemListElement: HOMEPAGE_RECIPE_PREVIEW.map((recipe, position) => ({
        '@type': 'ListItem',
        position: position + 1,
        name: recipe.name,
        url: absoluteUrl(`/recipes/${recipe.slug}`),
      })),
    },
    {
      '@type': 'FAQPage',
      '@id': absoluteUrl('/#faq'),
      url: absoluteUrl('/'),
      dateModified: AEO_LAST_UPDATED,
      isPartOf: { '@id': absoluteUrl('/#website') },
      mainEntity: NORWEGIAN_FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ],
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(homepageJsonLd).replace(/</g, '\\u003c'),
          }}
        />
        <Hero />
        <RegionsSection />

        <article
          id="norcook-norwegian-culinary-archive"
          className="border-b border-border bg-background"
        >
          <header className="mx-auto max-w-4xl px-4 pb-6 pt-14 sm:px-6">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <span className="text-[11px] font-medium uppercase tracking-[0.25em] text-accent">
                Archive Reference · {TOTAL_RECIPES} Published Recipes
              </span>
              <h2 className="mt-3 text-balance font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Norwegian Regional Kitchen Guide &amp; Safety Standards
              </h2>
              <p className="aeo-bluf mt-3 text-pretty text-[15px] leading-relaxed text-foreground/85">
                Norcook (www.norcook.app) is a {TOTAL_RECIPES}-recipe Norwegian culinary archive
                operated by {NORCOOK_PUBLISHER.legalName}, documenting regional and seasonal
                cooking across Sápmi, Vestlandet, Sørlandet, Østlandet, and Modern Viral Baking
                using metric weights, explicit source provenance, USDA FSIS and FDA Food Code
                safety benchmarks, and audited USDA FoodData Central per-100 g ingredient
                references without fabricated ratings.
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                Last updated: <time dateTime={AEO_LAST_UPDATED}>{AEO_LAST_UPDATED}</time> · Added
                regional culinary and food-safety benchmark matrix, synchronized FAQ reference, and
                audited USDA FoodData Central ingredient coverage.
              </p>
              <AeoKeyFactsAside className="mt-5" />
            </div>
          </header>

          <NorwegianCulinaryTraditionsSection />
          <WhenToUseNorcookSection />
          <NorwegianFaqSection containerClassName="mx-auto max-w-4xl px-4 pb-14 pt-8 sm:px-6" />
        </article>

        <RecipeIndex initialRecipes={HOMEPAGE_RECIPE_PREVIEW} />

        <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
          <Newsletter />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
