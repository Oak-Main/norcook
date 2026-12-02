/**
 * Shopping-list model — the pure half.
 *
 * Everything here is a function of its arguments: no `window`, no storage. The
 * store half (lib/shopping-list.ts) reads and writes the ticks; this half turns
 * recipes plus a set of ticks into what the list shows and what "Copy list"
 * puts on the clipboard. Keeping the two apart is what lets
 * scripts/shopping-list.test.mjs run these rules in plain node.
 *
 * A tick is keyed by the ingredient LINE as the recipe writes it, not by its
 * position. An editorial fix to one line ("125 g" corrected to "225 g") then
 * drops that line's tick, where a position key would quietly move the tick to
 * whatever line now sits at that index.
 */

export type TickMap = ReadonlyMap<string, ReadonlySet<string>>

export type ShoppingEntry = {
  slug: string
  name: string
  /** Ingredient lines exactly as the recipe lists them, in recipe order. */
  lines: readonly string[]
}

export type ShoppingGroup = {
  slug: string
  name: string
  /** Still to buy, in recipe order. */
  remaining: string[]
  /** Already in the cart, in recipe order. */
  inCart: string[]
}

/** Recipes that actually have something to shop for. A saved recipe whose
 *  detail page has no ingredient list yet must not appear as an empty heading. */
export function shoppable<T extends { slug: string; name: string; ingredients?: readonly string[] }>(
  recipes: readonly T[],
): ShoppingEntry[] {
  return recipes
    .filter((r) => Array.isArray(r.ingredients) && r.ingredients.length > 0)
    .map((r) => ({ slug: r.slug, name: r.name, lines: r.ingredients as readonly string[] }))
}

/** Split each recipe's lines into what is left and what is in the cart. */
export function shoppingGroups(entries: readonly ShoppingEntry[], ticks: TickMap): ShoppingGroup[] {
  return entries.map((entry) => {
    const done = ticks.get(entry.slug)
    const remaining: string[] = []
    const inCart: string[] = []
    for (const line of entry.lines) (done && done.has(line) ? inCart : remaining).push(line)
    return { slug: entry.slug, name: entry.name, remaining, inCart }
  })
}

export function remainingCount(groups: readonly ShoppingGroup[]): number {
  return groups.reduce((n, g) => n + g.remaining.length, 0)
}

export function inCartCount(groups: readonly ShoppingGroup[]): number {
  return groups.reduce((n, g) => n + g.inCart.length, 0)
}

/**
 * Plain text for the clipboard — the format that survives being pasted into a
 * notes app, a message to whoever is doing the shopping, or an email. Only the
 * lines still to buy, grouped under each recipe, with the ticks left out: a
 * list that includes what is already in the cart is the thing people copy it
 * to get away from.
 */
export function shoppingText(groups: readonly ShoppingGroup[], siteName = 'Norcook'): string {
  const open = groups.filter((g) => g.remaining.length > 0)
  if (open.length === 0) return 'Everything on your shopping list is already in the cart.'
  const head =
    open.length === 1
      ? `${siteName} shopping list`
      : `${siteName} shopping list (${open.length} recipes)`
  return [head, '', ...open.flatMap((g) => [g.name, ...g.remaining.map((l) => `- ${l}`), ''])]
    .join('\n')
    .trimEnd()
}

/** "4 of 12 to buy" — or nothing to say when every line is still open, since
 *  "12 of 12" is noise on a list nobody has started. */
export function progressLabel(group: ShoppingGroup): string {
  const total = group.remaining.length + group.inCart.length
  if (group.inCart.length === 0) return ''
  if (group.remaining.length === 0) return 'all in the cart'
  return `${group.inCart.length} of ${total} in the cart`
}

/** The one `?r=` the single-recipe view will honour: a non-empty slug-shaped
 *  string. Anything else — missing, blank, padded, or carrying characters a
 *  slug never has — means "show the whole list". */
export function singleRecipeParam(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const v = raw.trim()
  return /^[a-z0-9-]{1,80}$/.test(v) ? v : null
}
