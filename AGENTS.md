# AGENTS.md — Norcook (`www.norcook.app`)

## Master AEO Contract Addendum

All edits to Norcook (`Oak-Main/norcook`, canonical origin `https://www.norcook.app`, Vercel project `nordic-culinary-platform`) MUST obey `.agent/rules/aeo-contract.md` and the repository guardrails below:

1. **Canonical Origin & Zero-Telemetry Privacy Posture:**
   - Always use `https://www.norcook.app`.
   - Preserve Norcook's fail-closed zero-telemetry posture: NEVER add GA4, tracking pixels, UTM parameters, or third-party network scripts (`performance-budget.json` enforces `third-party: 0`).
   - Preserve `app/privacy/`, `app/affiliate-disclosure/`, `app/terms/`, `lib/governance.ts`, `components/newsletter.tsx`, `app/api/newsletter/`, `app/saved/`, `public/_headers`, `public/sw.js`, and all `imageops` / `recipe-visuals` manifests untouched.
   - NEVER attach WebMCP attributes to newsletter signup controls or `/saved`, and NEVER add `toolautosubmit` to any `<form>`.

2. **USDA FoodData Central Nutrition & Zero Fabricated Ratings:**
   - All per-100 g ingredient nutrition lookups in `lib/data/ingredient-nutrition.json` MUST be generated deterministically via `node scripts/build-nutrition.mjs` and pass `node --test scripts/fdc-audit.test.mjs`.
   - Unresolved or mismatched ingredients MUST remain absent (zero invented nutrition figures).
   - Never emit `aggregateRating`, unverified `NutritionInformation`, or invented `author` fields in `Recipe` JSON-LD, and never label unchecked/editorial recipe pages `"Last reviewed"`.

3. **Direct Vercel Next.js AX Mirrors & Content Negotiation:**
   - Published indexable routes (`/`, `/regions/*`, `/seasons/*`, `/editorial-policy`, and all 77 `/recipes/<slug>`) compile into `public/index.md`, `public/<route>.md`, `public/llms.txt` (`< 4,096` bytes, zero UTM parameters), and gitignored `dist/_aeo_kv/kv_upload.json`.
   - `/saved`, `/api/*`, and `404` routes MUST NEVER be mirrored or advertise `Link: ... rel="alternate"; type="text/markdown"`.
   - `next.config.mjs` enforces `Accept: text/markdown` negotiation with strict `q=0` exclusion so `Accept: text/html, text/markdown;q=0` and standard browser requests ALWAYS serve `200 text/html`.

4. **Verification Gates:**
   - Run `pnpm typecheck`, `pnpm lint`, `pnpm check:content`, `pnpm check:recipes`, `node --test scripts/fdc-audit.test.mjs`, `pnpm check:security-floor`, `pnpm check:images`, `pnpm check:visuals`, `pnpm build`, `node scripts/render-aeo-html.mjs`, `python3 scripts/compile_md_mirrors.py --config aeo.config.json --dist-dir dist-aeo`, `node scripts/sync-aeo-public.mjs --check`, and `python3 scripts/aeo_build_linter.py --config aeo.config.json --build-dir dist-aeo --mode master`.
