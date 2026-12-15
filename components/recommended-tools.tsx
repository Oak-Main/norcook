import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { affiliatePublicationDisclosure } from '@/lib/governance'

type Tool = { name: string; note: string; href?: string }

/**
 * Editorial tool references. A tool becomes a paid link only when it carries an
 * `href`, and no tool carries one today.
 *
 * Do NOT add an href until the legal operator, jurisdiction, partner terms and
 * consumer disclosures on /affiliate-disclosure are approved. Even then, the
 * link stays inert unless the approved affiliate disclosure record is present;
 * an active link renders as `rel="sponsored nofollow noopener"` with a visible
 * label and a link to that disclosure.
 */
export function RecommendedTools({ tools }: { tools: Tool[] }) {
  const hasAffiliateLinks = Boolean(affiliatePublicationDisclosure) && tools.some(
    (tool) => Boolean(tool.href),
  )

  return (
    <div
      role="region"
      aria-label="Recommended tools"
      className="rounded-xl border border-border bg-card p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
          Recommended Tools
        </h3>
        {hasAffiliateLinks && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
            Affiliate links
          </span>
        )}
      </div>

      <ul className="flex flex-col divide-y divide-border">
        {tools.map((tool) => (
          <li key={tool.name} className="py-3 first:pt-0 last:pb-0">
            {hasAffiliateLinks && tool.href ? (
              <a
                href={tool.href}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="group flex items-start gap-3"
              >
                <ToolContent tool={tool} linked />
              </a>
            ) : (
              <div className="flex items-start gap-3">
                <ToolContent tool={tool} />
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        {hasAffiliateLinks ? (
          <>
            Affiliate links are marked. Norcook may earn a commission at no
            extra cost to you. See our{' '}
            <Link
              href="/affiliate-disclosure"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              affiliate disclosure
            </Link>
            .
          </>
        ) : (
          'Product suggestions are editorial references only; no purchase or affiliate links are currently configured.'
        )}
      </p>
    </div>
  )
}

function ToolContent({ tool, linked = false }: { tool: Tool; linked?: boolean }) {
  return (
    <>
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-accent" />
              <span className="flex-1">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                  {tool.name}
                  {linked && (
                    <ExternalLink className="size-3 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  )}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {tool.note}
                </span>
              </span>
    </>
  )
}
