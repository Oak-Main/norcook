import type { Metadata } from 'next'
import { LegalPage, LegalSection } from '@/components/legal-page'
import { ImageOpsFigure } from '@/components/imageops-visual'
import {
  AeoKeyFactsAside,
  NorwegianCulinaryTraditionsSection,
  WhenToUseNorcookSection,
} from '@/components/aeo-sections'
import {
  AEO_LAST_UPDATED,
  AEO_PRIMARY_SOURCES,
  NORCOOK_PUBLISHER,
} from '@/lib/aeo-data'
import { TOTAL_RECIPES } from '@/lib/recipe-taxonomy'
import { absoluteUrl } from '@/lib/site'
import {
  businessIdentity,
  hasCompleteFoodSafetyReview,
  legalOperator,
  qualifiedFoodSafetyReviews,
} from '@/lib/governance'

export const metadata: Metadata = {
  title: 'Editorial and Food-Safety Policy',
  description: 'Norcook sourcing, correction, and food-safety review standards.',
  alternates: { canonical: '/editorial-policy' },
}

export default function EditorialPolicyPage() {
  const reviewedRecipeCount = new Set(
    qualifiedFoodSafetyReviews.flatMap((review) => review.recipeSlugs),
  ).size

  const policyCitations = [
    AEO_PRIMARY_SOURCES.usdaFsisTemps.url,
    AEO_PRIMARY_SOURCES.fdaFoodCode.url,
    AEO_PRIMARY_SOURCES.usdaFdc.url,
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': absoluteUrl('/#organization'),
        name: NORCOOK_PUBLISHER.legalName,
        url: absoluteUrl('/'),
      },
      {
        '@type': 'WebPage',
        '@id': absoluteUrl('/editorial-policy#webpage'),
        url: absoluteUrl('/editorial-policy'),
        name: 'Editorial and Food-Safety Policy — Norcook',
        description:
          'Norcook sourcing, correction, and food-safety review standards for its 77-recipe Norwegian archive.',
        dateModified: AEO_LAST_UPDATED,
        citation: policyCitations,
        inLanguage: 'en',
        publisher: { '@id': absoluteUrl('/#organization') },
      },
      {
        '@type': 'DefinedTermSet',
        '@id': absoluteUrl('/editorial-policy#standards'),
        url: absoluteUrl('/editorial-policy'),
        name: 'Norcook Editorial and Food-Safety Reference Standards',
        dateModified: AEO_LAST_UPDATED,
        citation: policyCitations,
        isPartOf: { '@id': absoluteUrl('/editorial-policy#webpage') },
      },
    ],
  }

  return (
    <LegalPage
      articleId="norcook-editorial-and-food-safety-policy"
      eyebrow="Editorial standards"
      title="Evidence belongs beside the recipe"
      intro="Norcook separates cultural storytelling from food-safety evidence. Sensitive methods receive visible safeguards, source links, and an honest review status."
      lastUpdated={AEO_LAST_UPDATED}
      bluf={`Norcook (www.norcook.app) is a ${TOTAL_RECIPES}-recipe Norwegian culinary archive operated by ${NORCOOK_PUBLISHER.legalName}. This policy sets out Norcook’s fail-closed governance posture, safety-sensitive seafood and curing callouts referencing USDA FSIS and FDA Food Code § 3-402.11, audited USDA FoodData Central ingredient lookups, and prohibition on fabricated ratings or invented author bylines.`}
      keyFacts={<AeoKeyFactsAside />}
      jsonLd={jsonLd}
    >
      <LegalSection id="current-product-posture" title="Current product posture">
        <p>
          Norcook (www.norcook.app) currently operates strictly as a non-commercial editorial
          recipe archive covering {TOTAL_RECIPES} Norwegian regional and seasonal dishes.
          Newsletter acquisition, advertising, affiliate commerce, and behavioural analytics
          remain dormant by default until their accountable owners, evidence records, and legal
          basis are confirmed and published.
        </p>
      </LegalSection>

      <LegalSection id="safety-sensitive-recipes" title="Safety-sensitive recipes">
        <p>
          Raw cured fish, cold-smoked fish, fermented fish, home curing, ready-to-eat
          cured meat, and refrigerated fish pickles are flagged in structured
          content across Norcook’s six safety-sensitive entries, and their page-level callouts
          link directly to public-health authorities while stating the exact review status and
          safeguard recording date.
        </p>
        <p>
          On July 21, 2026, the unsafe home fenalår procedure was replaced with a
          serving guide for professionally produced meat, and the unsupported
          24-hour parasite-freezing claim on gravlaks was removed.
        </p>
      </LegalSection>

      <ImageOpsFigure id="culture" />
      <LegalSection id="page-provenance" title="Page provenance">
        <p>
          Every recipe carries an evidence block: who stands behind the page,
          when its content was last checked, the sources that back it, and any
          adaptation or uncertainty worth stating. Region and season hubs carry
          the same block in the form of a source panel.
        </p>
        <p>
          “Checked” is not “reviewed”, and the wording is deliberate. A checked
          date means someone read the page against the archive on that date. It
          does not mean a qualified specialist assessed it. Where a recipe has
          no page-level source, the block says so outright rather than implying
          one, and the cultural background is presented as general context.
        </p>
        <p>
          No individual author is named anywhere on the site, and the recipe
          structured data asserts no author either. A byline is a claim about a
          real person or entity; until a legal operator is published there is
          none to name, and inventing one would be a worse defect than the gap
          it fills.
        </p>
      </LegalSection>

      <LegalSection id="review-ownership" title="Review ownership">
        {hasCompleteFoodSafetyReview ? (
          <p>
            The published review register covers all safety-sensitive recipes
            ({reviewedRecipeCount} recipes). Each relevant recipe displays the
            reviewer’s name and credentials, scope, evidence reference, review
            date, decision, and next review date. A review does not convert an
            editorial recipe into a validated commercial process.
          </p>
        ) : (
          <p>
            A qualified food-safety owner has not been named for every
            safety-sensitive recipe. A sensitive page must say “Qualified reviewer
            pending,” and may not say “reviewed,” “safe,” or “validated” until a
            named specialist records scope, evidence, date, decision, and next
            review date for that recipe. The release content check enforces source
            coverage for the current sensitive set.
          </p>
        )}
      </LegalSection>

      <LegalSection id="accountability-and-publication-gate" title="Accountability and publication gate">
        <p>
          {legalOperator ? (
            <>
              The published legal operator is {legalOperator.legalName}. An
              individual byline is still used only when a real author’s role and
              accountability can be stated accurately, and no unverified persona
              or crowd rating is introduced across Norcook’s regional guides or
              individual recipes.
            </>
          ) : businessIdentity ? (
            <>
              Norcook identifies {businessIdentity.legalName} as its legal entity,
              but a complete legal-operator record remains unpublished. The site
              therefore names neither an individual author nor an accountable
              safety reviewer, and it remains an editorial archive rather than a
              commercially launched service.
            </>
          ) : (
            <>
              No legal operator is published. The site therefore names neither an
              individual author nor an accountable safety reviewer, and it remains
              an editorial archive rather than a commercially launched service,
              keeping newsletter capture and optional analytics disabled by default.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="unsupported-social-proof" title="Unsupported social proof">
        <p>
          The Norcook archive no longer contains or displays hard-coded recipe star ratings,
          fabricated review counts, guessed per-serving nutrition totals, or the former
          40,000-reader claim. Those claims may return only when a production system of record,
          verified data source, and transparent calculation method are documented publicly.
        </p>
      </LegalSection>

      <LegalSection id="corrections" title="Corrections">
        <p>
          Corrections should update both the recipe and its evidence panel, add a
          dated note when the safety meaning changes, and pass the same lint,
          type, content, image, build, audit, browser, accessibility, and
          performance gates as code changes.
        </p>
      </LegalSection>

      <NorwegianCulinaryTraditionsSection containerClassName="pt-2" />
      <WhenToUseNorcookSection containerClassName="pt-2" />
    </LegalPage>
  )
}
