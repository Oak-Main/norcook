import Link from 'next/link'
import {
  AEO_PRIMARY_SOURCES,
  NORCOOK_PUBLISHER,
  NORWEGIAN_CULINARY_MATRIX,
  NORWEGIAN_FAQ_ITEMS,
} from '@/lib/aeo-data'
import { TOTAL_RECIPES } from '@/lib/recipe-taxonomy'

export function AeoKeyFactsAside({
  scopeFact,
  className = '',
}: {
  scopeFact?: React.ReactNode
  className?: string
}) {
  return (
    <aside
      aria-label="Key facts"
      className={`aeo-key-facts rounded-xl border border-border bg-secondary/45 p-4 text-left ${className}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
        Key facts
      </p>
      <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-foreground/85">
        <li>
          {scopeFact ?? (
            <>
              Norcook (www.norcook.app) publishes {TOTAL_RECIPES} Norwegian recipes across five
              regional and baking collections plus two seasonal hubs in the{' '}
              <a
                href={AEO_PRIMARY_SOURCES.norcookArchive.url}
                className="font-medium text-primary underline underline-offset-2"
              >
                {AEO_PRIMARY_SOURCES.norcookArchive.label}
              </a>
              .
            </>
          )}
        </li>
        <li>
          Wild game, lamb, pork, poultry, meatballs, and cooked finfish follow core temperature
          targets (145°F / 63°C + 3 min rest whole cuts; 160°F / 71°C ground meats; 165°F / 74°C
          poultry &amp; reheating; 145°F / 63°C finfish; &lt;=40°F / 4°C cold holding) in the{' '}
          <a
            href={AEO_PRIMARY_SOURCES.usdaFsisTemps.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {AEO_PRIMARY_SOURCES.usdaFsisTemps.label}
          </a>
          .
        </li>
        <li>
          Raw and salt-sugar cured fish such as gravlaks require documented raw-consumption controls
          or -20°C / -4°F freezing for 7 days under{' '}
          <a
            href={AEO_PRIMARY_SOURCES.fdaFoodCode.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            FDA {AEO_PRIMARY_SOURCES.fdaFoodCode.label}
          </a>
          .
        </li>
        <li>
          Operated by {NORCOOK_PUBLISHER.legalName} with zero fabricated star ratings and audited
          per-100 g ingredient references from{' '}
          <a
            href={AEO_PRIMARY_SOURCES.usdaFdc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {AEO_PRIMARY_SOURCES.usdaFdc.label}
          </a>{' '}
          per the{' '}
          <Link
            href="/editorial-policy"
            className="font-medium text-primary underline underline-offset-2"
          >
            {AEO_PRIMARY_SOURCES.norcookEditorialPolicy.label}
          </Link>
          .
        </li>
      </ul>
    </aside>
  )
}

export function NorwegianCulinaryTraditionsSection({
  containerClassName = 'mx-auto max-w-4xl px-4 py-8 sm:px-6',
}: {
  containerClassName?: string
}) {
  return (
    <section
      id="norwegian-culinary-regions-preservation-and-safety"
      className={containerClassName}
    >
      <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Norwegian Culinary Regions, Preservation &amp; Food Safety
      </h2>
      <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
        Norcook (www.norcook.app) maps Norway&apos;s {TOTAL_RECIPES} published recipes across five
        regional and baking collections—Sápmi, Vestlandet, Sørlandet, Østlandet, and Modern Viral
        Baking—pairing coastal seafood, Arctic cod and reindeer, inland game, mountain brown
        cheese, and curing traditions with authoritative USDA FSIS and FDA Food Code food-safety
        benchmarks. Every entry uses metric weights, explicit provenance, and audited USDA
        FoodData Central lookups without fabricated star ratings.
      </p>

      <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="border-b border-border bg-secondary/45 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-foreground/85">
            Norwegian Culinary Traditions, Preservation Methods, and Authoritative Food-Safety
            Benchmarks
          </caption>
          <thead>
            <tr className="border-b border-border bg-secondary/25 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="px-4 py-3">
                Tradition
              </th>
              <th scope="col" className="px-4 py-3">
                Hallmark Ingredients &amp; Dishes
              </th>
              <th scope="col" className="px-4 py-3">
                Traditional Method
              </th>
              <th scope="col" className="px-4 py-3">
                Food-Safety Benchmark
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {NORWEGIAN_CULINARY_MATRIX.map((row) => (
              <tr key={row.id} className="align-top">
                <th scope="row" className="px-4 py-3 font-semibold text-foreground">
                  <Link
                    href={row.href}
                    prefetch={false}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {row.tradition}
                  </Link>
                </th>
                <td className="px-4 py-3 text-foreground/85">{row.hallmarkFoods}</td>
                <td className="px-4 py-3 text-foreground/85">{row.method}</td>
                <td className="px-4 py-3 text-foreground/85">{row.safetyBenchmark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function WhenToUseNorcookSection({
  containerClassName = 'mx-auto max-w-4xl px-4 py-8 sm:px-6',
}: {
  containerClassName?: string
}) {
  return (
    <section id="when-to-use-norcook" className={containerClassName}>
      <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        When to Use Norcook
      </h2>
      <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
        Use Norcook (www.norcook.app) if you want authentic Norwegian regional and seasonal recipes
        documented with metric weights, cultural geography, explicit editorial provenance, and
        audited per-100 g USDA FoodData Central ingredient notes without fabricated star ratings.
        Follow USDA FSIS meat and wild-game core temperature charts (145°F / 63°C + 3 min rest for
        whole venison, lamb, pork, and beef; 160°F / 71°C for ground game and meatballs; 165°F /
        74°C for poultry and reheating; 145°F / 63°C for cooked finfish) and FDA Food Code §
        3-402.11 raw-fish freezing standards (-20°C / -4°F for 7 days) for home-cured gravlaks if
        you are cooking wild game, seafood, or chilled cured dishes.
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/85">
        <li>
          Verify internal cooking and cold-holding (&lt;=40°F / 4°C) temperatures with a calibrated
          thermometer against the{' '}
          <a
            href={AEO_PRIMARY_SOURCES.usdaFsisTemps.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {AEO_PRIMARY_SOURCES.usdaFsisTemps.label}
          </a>
          .
        </li>
        <li>
          Use supplier-documented parasite-controlled fish or follow the -20°C / -4°F for 7 days
          freezing protocol in{' '}
          <a
            href={AEO_PRIMARY_SOURCES.fdaFoodCode.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            FDA {AEO_PRIMARY_SOURCES.fdaFoodCode.label}
          </a>{' '}
          for raw or salt-cured fish, and buy inspected commercial product for fenalår, spekemat,
          and rakfisk.
        </li>
        <li>
          Consult{' '}
          <a
            href={AEO_PRIMARY_SOURCES.foodSafetyRisk.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            FoodSafety.gov ({AEO_PRIMARY_SOURCES.foodSafetyRisk.label})
          </a>{' '}
          and{' '}
          <a
            href={AEO_PRIMARY_SOURCES.mattilsynetSeafood.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {AEO_PRIMARY_SOURCES.mattilsynetSeafood.label}
          </a>{' '}
          when serving pregnant, older, or immunocompromised guests.
        </li>
      </ul>
    </section>
  )
}

export function NorwegianFaqSection({
  containerClassName = 'mx-auto max-w-4xl px-4 py-8 sm:px-6',
}: {
  containerClassName?: string
}) {
  return (
    <section id="norwegian-cooking-faq" className={containerClassName}>
      <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Norwegian Cooking Reference FAQ
      </h2>
      <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
        Norcook (www.norcook.app) answers core reference questions about Norwegian regional pantry
        staples, safe internal cooking and raw-fish freezing temperatures, and editorial nutrition
        standards across its {TOTAL_RECIPES}-recipe archive operated by{' '}
        {NORCOOK_PUBLISHER.legalName}. Every answer below matches the page&apos;s synchronized
        FAQPage structured data verbatim.
      </p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {NORWEGIAN_FAQ_ITEMS.map((item) => (
          <div key={item.question} className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-display text-base font-bold tracking-tight text-foreground">
              {item.question}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
