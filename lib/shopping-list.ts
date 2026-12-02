/**
 * Device-local shopping-list ticks.
 *
 * The store half of the shopping list; the rules for what a list shows live in
 * lib/shopping-list-model.ts. Like favourites (lib/favorites.ts), each recipe
 * keeps its own localStorage key so a tick never rewrites the whole collection,
 * and nothing here reaches the network: the store is the entire feature, and it
 * is per-device by design.
 *
 * The value is the JSON list of ingredient LINES already in the cart. Lines, not
 * positions, so a correction to a recipe drops that line's tick rather than
 * moving the tick onto a different ingredient (see the model's header).
 *
 * Components read through `useSyncExternalStore`, so `getTickMap()` returns a
 * cached snapshot that only changes identity when a tick actually changes.
 * Writes notify this document with a `CustomEvent` and other tabs through the
 * native `storage` event, which does not fire for same-document writes.
 */

import type { TickMap } from './shopping-list-model'

export const SHOPPING_PREFIX = 'norcook-shopping:'

const CHANGE_EVENT = 'norcook:shopping'
const EMPTY: TickMap = new Map<string, ReadonlySet<string>>()

let cached: TickMap | null = null

export function shoppingKey(slug: string) {
  return `${SHOPPING_PREFIX}${slug}`
}

/** localStorage throws outright in some private-mode and blocked-cookie setups. */
function readStore(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function notify() {
  cached = null
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT))
}

/** The lines ticked for one recipe, as written. Empty on any parse failure: a
 *  corrupt or hand-edited value must not take the page down with it. */
function readLines(store: Storage | null, slug: string): string[] {
  if (!store) return []
  try {
    const raw = store.getItem(shoppingKey(slug))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((line): line is string => typeof line === 'string' && line.length > 0)
  } catch {
    return []
  }
}

export function setChecked(slug: string, line: string, checked: boolean) {
  const store = readStore()
  if (!store) return
  const next = readLines(store, slug)
  const at = next.indexOf(line)
  if (checked && at === -1) next.push(line)
  if (!checked && at !== -1) next.splice(at, 1)
  try {
    if (next.length) store.setItem(shoppingKey(slug), JSON.stringify(next))
    else store.removeItem(shoppingKey(slug))
  } catch {
    // Quota or permission failure: leave the ticks as they were.
    return
  }
  notify()
}

/** Untick every line of one recipe — for when a recipe leaves the saved list. */
export function clearRecipeTicks(slug: string) {
  const store = readStore()
  if (!store) return
  try {
    store.removeItem(shoppingKey(slug))
  } catch {
    return
  }
  notify()
}

export function clearAllTicks() {
  const store = readStore()
  if (!store) return
  try {
    const keys: string[] = []
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i)
      if (key?.startsWith(SHOPPING_PREFIX)) keys.push(key)
    }
    keys.forEach((key) => store.removeItem(key))
  } catch {
    return
  }
  notify()
}

/** Stable across renders until a write invalidates it — required by useSyncExternalStore. */
export function getTickMap(): TickMap {
  if (cached) return cached
  const store = readStore()
  if (!store) {
    cached = EMPTY
    return cached
  }
  const map = new Map<string, ReadonlySet<string>>()
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i)
      if (!key || !key.startsWith(SHOPPING_PREFIX)) continue
      const slug = key.slice(SHOPPING_PREFIX.length)
      if (!slug) continue
      map.set(slug, new Set(readLines(store, slug)))
    }
  } catch {
    cached = EMPTY
    return cached
  }
  cached = map.size ? map : EMPTY
  return cached
}

/** The server renders no ticks; hydration reconciles from there. */
export function getEmptyMap(): TickMap {
  return EMPTY
}

export function subscribe(onChange: () => void) {
  // Another tab's writes are invisible while nothing is subscribed, so a cache
  // built before that gap cannot be trusted after it. Drop it on every new
  // subscription rather than serving a snapshot no listener was watching.
  cached = null
  const onSameDocument = () => onChange()
  // `event.key === null` is a whole-store clear from another tab.
  const onOtherTab = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(SHOPPING_PREFIX)) {
      cached = null
      onChange()
    }
  }
  window.addEventListener(CHANGE_EVENT, onSameDocument)
  window.addEventListener('storage', onOtherTab)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onSameDocument)
    window.removeEventListener('storage', onOtherTab)
  }
}
