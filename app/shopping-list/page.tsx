import { Suspense, type ReactNode } from 'react'
import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ShoppingList } from '@/components/shopping-list'

export const metadata: Metadata = {
  title: 'Shopping List',
  description:
    'The ingredients of the Norwegian recipes you’ve saved on this device, as one list to take to the shop.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/shopping-list' },
}

/**
 * Like /saved, this page is whatever the visitor's browser has ticked, so it is
 * noindex and absent from the sitemap. The wrapper attribute scopes the print
 * rules in globals.css to this page alone.
 *
 * The list reads the address (useSearchParams, for ?r=<slug>), which on a static
 * route has to sit inside Suspense: the prerendered HTML carries the placeholder
 * — the same one the list shows until browser storage has been read — and the
 * list itself renders on the client.
 */
export default function ShoppingListPage() {
  return (
    <div data-shopping-page="">
      <SiteHeader />
      <main id="main-content">
        <Suspense fallback={<ShoppingListPlaceholder />}>
          <ShoppingList />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  )
}

export function ShoppingListPlaceholder(): ReactNode {
  return (
    <section className="mx-auto min-h-[60vh] max-w-4xl px-4 pb-24 pt-28 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Shopping list
      </h1>
      <div className="mt-10 rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center text-sm text-muted-foreground">
        Loading your shopping list…
      </div>
    </section>
  )
}
