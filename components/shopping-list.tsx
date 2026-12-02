'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowRight, Printer, ShoppingCart, Smartphone } from 'lucide-react'
import { RECIPES } from '@/lib/recipes'
import {
  getEmptySlugs,
  getSavedSlugs,
  hydrationStore,
  subscribe as subscribeSaved,
} from '@/lib/favorites'
import {
  clearAllTicks,
  getEmptyMap,
  getTickMap,
  setChecked,
  subscribe as subscribeTicks,
} from '@/lib/shopping-list'
import {
  inCartCount,
  remainingCount,
  shoppable,
  shoppingGroups,
  shoppingText,
  singleRecipeParam,
} from '@/lib/shopping-list-model'
import { useConsent } from '@/components/analytics/consent-provider'
import { SaveRecipeButton } from '@/components/save-recipe-button'

/**
 * The shopping list: the ingredients of every recipe saved on this device, as
 * one tickable list to take to the shop. ?r=<slug> narrows it to one recipe —
 * the entry point from a recipe page — whether or not it is saved yet.
 *
 * Ticked lines stay where they are and are struck through. They are not moved
 * into an "in the cart" section: the thing a visitor just tapped would move out
 * from under their finger, and a keyboard visitor would lose focus on every
 * tick because the checkbox they were on is replaced by one somewhere else.
 */
export function ShoppingList() {
  const hydrated = useSyncExternalStore(
    hydrationStore.subscribe,
    hydrationStore.getSnapshot,
    hydrationStore.getServerSnapshot,
  )
  const savedSlugs = useSyncExternalStore(subscribeSaved, getSavedSlugs, getEmptySlugs)
  const ticks = useSyncExternalStore(subscribeTicks, getTickMap, getEmptyMap)
  const { trackEvent } = useConsent()
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'unavailable'>('idle')
  const [confirmingClear, setConfirmingClear] = useState(false)
  const emptyHeadingRef = useRef<HTMLHeadingElement>(null)
  const copyResetTimer = useRef<number | null>(null)

  // The single-recipe view is chosen by the address. useSearchParams() is a
  // subscribed source, so the list follows the address: on a client-side
  // navigation the router can render this tree before it has committed the new
  // URL, and reading window.location during render saw the OLD one (the
  // e2e for "take this list shopping" landed on the nothing-saved state). The
  // page wraps this component in Suspense, as a static route requires.
  const wanted = singleRecipeParam(useSearchParams().get('r'))
  const only = wanted && RECIPES.some((recipe) => recipe.slug === wanted) ? wanted : null

  useEffect(() => () => {
    if (copyResetTimer.current) window.clearTimeout(copyResetTimer.current)
  }, [])

  const saved = savedSlugs
    .map((slug) => RECIPES.find((recipe) => recipe.slug === slug))
    .filter((recipe): recipe is (typeof RECIPES)[number] => Boolean(recipe))

  // One recipe from the address, saved or not; otherwise everything saved.
  const source = only
    ? RECIPES.filter((recipe) => recipe.slug === only)
    : saved
  const entries = shoppable(source)
  const groups = shoppingGroups(entries, ticks)
  const toBuy = remainingCount(groups)
  const inCart = inCartCount(groups)
  const single = only ? source[0] : undefined

  function toggle(slug: string, line: string, checked: boolean) {
    setChecked(slug, line, checked)
    setCopyState('idle')
  }

  async function copyList() {
    const text = shoppingText(groups)
    if (!navigator.clipboard?.writeText) {
      setCopyState('unavailable')
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopyState('copied')
      trackEvent('shopping_list_copy', { recipe_count: groups.filter((g) => g.remaining.length > 0).length })
      copyResetTimer.current = window.setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('unavailable')
    }
  }

  function printList() {
    trackEvent('shopping_list_print', { recipe_count: groups.filter((g) => g.remaining.length > 0).length })
    window.print()
  }

  function confirmClear() {
    clearAllTicks()
    setConfirmingClear(false)
    setCopyState('idle')
  }

  const actionClass =
    'inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary'

  return (
    <section className="mx-auto min-h-[60vh] max-w-4xl px-4 pb-24 pt-28 sm:px-6">
      <div className="mb-10">
        <span className="text-[11px] font-medium uppercase tracking-[0.25em] text-accent">
          For the shop
        </span>
        <h1 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Shopping list
        </h1>
        {hydrated && entries.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShoppingCart aria-hidden="true" className="size-3.5" />
            {toBuy > 0
              ? `${toBuy} ${toBuy === 1 ? 'thing' : 'things'} to buy`
              : 'Everything is in the cart'}
            {inCart > 0 ? ` · ${inCart} in the cart` : ''}
            {` · ${single ? '1 recipe' : `${entries.length} ${entries.length === 1 ? 'recipe' : 'recipes'}`}`}
          </p>
        )}
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Smartphone aria-hidden="true" className="size-3.5" />
          Saved on this device
        </p>
        <p className="mt-3 max-w-xl text-pretty leading-relaxed text-muted-foreground">
          Tick things off as they go in the cart. Your ticks live in this browser only —
          there is no account and nothing is sent anywhere — and they stay put until you
          clear them.
        </p>
        {single && (
          <p className="mt-3 max-w-xl text-pretty leading-relaxed text-muted-foreground">
            This is just <strong className="text-foreground">{single.name}</strong>. Save the
            recipes you are cooking this week and they are combined into one list.
          </p>
        )}
      </div>

      {!hydrated ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center text-sm text-muted-foreground">
          Loading your shopping list…
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center">
          <ShoppingCart aria-hidden="true" className="size-8 text-muted-foreground/50" />
          <h2
            ref={emptyHeadingRef}
            tabIndex={-1}
            className="mt-4 font-display text-xl font-semibold text-foreground"
          >
            {saved.length > 0 ? 'Nothing to shop for yet' : 'Nothing on the list yet'}
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {saved.length > 0
              ? 'None of the recipes you have saved list ingredients yet. Save a recipe with a full ingredient list and it will appear here.'
              : 'Save a few recipes and their ingredients come together here as one list.'}
          </p>
          <Link
            href="/#recipes"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
          >
            Browse the index
          </Link>
        </div>
      ) : (
        <>
          <div data-shopping-print="hide" className="mb-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={copyList} className={`${actionClass} bg-primary text-primary-foreground hover:bg-primary/90`}>
              {copyState === 'copied' ? 'Copied' : copyState === 'unavailable' ? 'Copy the text below' : 'Copy list'}
            </button>
            <button type="button" onClick={printList} className={actionClass}>
              <Printer aria-hidden="true" className="size-4" />
              Print list
            </button>
            {single && <SaveRecipeButton slug={single.slug} name={single.name} variant="outline" />}
            {single && saved.length > 1 && (
              <Link href="/shopping-list" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-foreground underline-offset-4 hover:underline">
                See all {saved.length} saved recipes
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}

            <span className="ml-auto flex flex-wrap items-center gap-3 text-sm">
              {inCart > 0 &&
                (confirmingClear ? (
                  <span className="inline-flex flex-wrap items-center gap-3 rounded-full border border-destructive/40 bg-destructive/10 px-4 py-2">
                    <span className="font-medium text-foreground">Put all {inCart} back on the list?</span>
                    <button type="button" onClick={confirmClear} className="font-semibold text-destructive underline-offset-4 hover:underline">
                      Yes, clear ticks
                    </button>
                    <button type="button" onClick={() => setConfirmingClear(false)} className="font-semibold text-muted-foreground underline-offset-4 hover:underline">
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmingClear(true)} className="font-semibold text-muted-foreground underline-offset-4 hover:underline">
                    Clear ticks
                  </button>
                ))}
            </span>
          </div>

          {/* Screen-reader notice of what a tick changed, without moving focus. */}
          <p data-shopping-print="hide" role="status" aria-live="polite" className="sr-only">
            {toBuy > 0 ? `${toBuy} ${toBuy === 1 ? 'thing' : 'things'} left to buy.` : 'Everything on the list is in the cart.'}
          </p>

          <div data-shopping-list className="flex flex-col gap-10">
            {groups.map((group) => (
              <section key={group.slug} aria-labelledby={`shopping-${group.slug}`}>
                <h2 id={`shopping-${group.slug}`} className="font-display text-xl font-semibold tracking-tight text-foreground">
                  <Link href={`/recipes/${group.slug}`} className="hover:underline">
                    {group.name}
                  </Link>
                </h2>
                <ul className="mt-4 flex flex-col gap-1">
                  {entries.find((entry) => entry.slug === group.slug)?.lines.map((line, index) => {
                      const checked = ticks.get(group.slug)?.has(line) ?? false
                      const id = `tick-${group.slug}-${index}`
                      return (
                        <li key={line} data-in-cart={checked ? '' : undefined} className="shopping-item">
                          <label
                            htmlFor={id}
                            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-sm leading-relaxed text-foreground transition-colors hover:bg-secondary/60"
                          >
                            <input
                              id={id}
                              type="checkbox"
                              checked={checked}
                              onChange={(event) => toggle(group.slug, line, event.target.checked)}
                              className="mt-1 size-4 shrink-0 accent-primary"
                            />
                            <span className={checked ? 'text-muted-foreground line-through' : undefined}>
                              {line}
                            </span>
                          </label>
                        </li>
                      )
                    })}
                </ul>
              </section>
            ))}
          </div>

          {copyState === 'unavailable' && (
            <div data-shopping-print="hide" className="mt-10">
              <label htmlFor="shopping-text" className="text-sm font-semibold text-foreground">
                Your browser would not let the page copy for you. Select the text below and copy it:
              </label>
              <textarea
                id="shopping-text"
                readOnly
                rows={12}
                value={shoppingText(groups)}
                onFocus={(event) => event.currentTarget.select()}
                className="mt-2 w-full rounded-lg border border-border bg-card p-3 font-mono text-xs leading-relaxed text-foreground"
              />
            </div>
          )}
        </>
      )}
    </section>
  )
}
