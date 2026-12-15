'use client'

import { ImageOpsImage } from '@/components/imageops-visual'
import { useEffect, useRef, useState } from 'react'
import { TOTAL_RECIPES } from '@/lib/recipe-taxonomy'
import { SITE_URL } from '@/lib/site'
import type { WebMCPSubmitEvent } from '@/types/webmcp'

async function searchNorcookCatalog(normalizedQuery: string) {
  const { RECIPES } = await import('@/lib/recipes')
  const lower = normalizedQuery.toLocaleLowerCase()
  const matches = RECIPES.filter((recipe) => {
    if (!lower) return true
    const haystack = [
      recipe.name,
      recipe.description,
      recipe.region,
      ...recipe.mainIngredients,
    ]
      .join(' ')
      .toLocaleLowerCase()
    return haystack.includes(lower)
  })

  return {
    site: 'Norcook',
    origin: SITE_URL,
    tool: 'search_norcook_norwegian_recipes',
    query: normalizedQuery,
    totalCatalogRecipes: RECIPES.length,
    matchCount: matches.length,
    markdownMirrorUrl: `${SITE_URL}/index.md`,
    matches: matches.slice(0, 20).map((recipe) => ({
      slug: recipe.slug,
      name: recipe.name,
      region: recipe.region,
      cookingTime: recipe.cookingTime,
      difficulty: recipe.difficulty,
      url: `${SITE_URL}/recipes/${recipe.slug}`,
      markdownUrl: `${SITE_URL}/recipes/${recipe.slug}.md`,
    })),
  }
}

export function Hero() {
  const [query, setQuery] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const latestQueryRef = useRef(query)

  useEffect(() => {
    latestQueryRef.current = query
  }, [query])

  useEffect(() => {
    const form = formRef.current
    if (!form) return

    function handleNativeSubmit(rawEvent: SubmitEvent) {
      const event = rawEvent as WebMCPSubmitEvent
      event.preventDefault()

      const formData = new FormData(form!)
      const rawInput = formData.get('q')
      const normalizedQuery =
        typeof rawInput === 'string'
          ? rawInput.trim().slice(0, 80)
          : latestQueryRef.current.trim().slice(0, 80)

      setQuery(normalizedQuery)
      const url = new URL(window.location.href)
      if (normalizedQuery) url.searchParams.set('q', normalizedQuery)
      else url.searchParams.delete('q')
      url.hash = 'recipes'
      window.history.pushState({}, '', url)
      window.dispatchEvent(
        new CustomEvent('norcook:search', {
          detail: { query: normalizedQuery },
        }),
      )
      document.getElementById('recipes')?.scrollIntoView({ behavior: 'smooth' })

      if (event.agentInvoked && typeof event.respondWith === 'function') {
        event.respondWith(searchNorcookCatalog(normalizedQuery))
      }
    }

    form.addEventListener('submit', handleNativeSubmit)
    return () => form.removeEventListener('submit', handleNativeSubmit)
  }, [])

  return (
    <section className="relative -mt-16 flex min-h-[92vh] items-center justify-center overflow-hidden">
      <ImageOpsImage
        id="hero"
        priority
        sizes="100vw"
        className="absolute inset-0 size-full object-cover"
      />
      {/* Legibility scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/70" />

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-4 pt-16 text-center">
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.25em] text-white/90 backdrop-blur-md">
          {TOTAL_RECIPES} Recipes · 5 Regions
        </span>

        <h1 className="text-balance font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
          The Cultural Guide to Norway Through Food
        </h1>

        <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg">
          From the Arctic larders of Sápmi to the viral bakeries of Oslo — a
          curated atlas of recipes, history and the people who keep them alive.
        </p>

        {/* Frosted-glass search bar (non-PII browser-local WebMCP tool, no toolautosubmit) */}
        <form
          ref={formRef}
          action="/"
          method="get"
          role="search"
          toolname="search_norcook_norwegian_recipes"
          tooldescription="Search Norcook's 77 published Norwegian regional recipes by dish name, region, or ingredient using browser-local filtering with zero personal data collection."
          className="mt-10 flex w-full max-w-xl items-center gap-2 rounded-full border border-white/25 bg-white/10 p-2 pl-5 backdrop-blur-xl transition-shadow focus-within:ring-2 focus-within:ring-white/40"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 shrink-0 text-white/70"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search fjord seafood, cured meats, cardamom bakes…"
            aria-label="Search recipes"
            toolparamdescription="Norwegian dish name, region, or ingredient keyword (for example: gravlaks, bidos, skrei, cardamom, or lefse; max 80 characters)."
            className="w-full bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-transform hover:scale-[1.03] active:scale-95"
          >
            Explore
          </button>
        </form>
      </div>

      <div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-white/60">
        Scroll to discover
      </div>
    </section>
  )
}
