import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  BLOCKED_FDC_IDS,
  BLOCKED_KEYS,
  FORBIDDEN_FDC_PATTERNS,
  isValidFdcBinding,
} from './build-nutrition.mjs'

const nutrition = JSON.parse(
  readFileSync(new URL('../lib/data/ingredient-nutrition.json', import.meta.url), 'utf8'),
)
const dictionary = JSON.parse(
  readFileSync(new URL('../lib/data/ingredient-dictionary.json', import.meta.url), 'utf8'),
)
const recipesSource = readFileSync(new URL('../lib/recipes.ts', import.meta.url), 'utf8')
const provenanceSource = readFileSync(new URL('../lib/recipe-provenance.ts', import.meta.url), 'utf8')
const recipePageSource = readFileSync(
  new URL('../app/recipes/[slug]/page.tsx', import.meta.url),
  'utf8',
)
const pilotPacket = JSON.parse(
  readFileSync(new URL('../content/packets/kanelsnurrer.json', import.meta.url), 'utf8'),
)

test('ingredient-nutrition.json and ingredient-dictionary.json coverage and parity match exactly', () => {
  const siteEntries = Object.entries(dictionary.entries ?? {}).filter(
    ([, entry]) => Array.isArray(entry.sites) && entry.sites.includes('norcook'),
  )
  const dictResolved = siteEntries.filter(([, entry]) => entry.resolved)
  const nutEntries = Object.entries(nutrition.entries ?? {})

  assert.equal(nutrition.sourceUrl, 'https://fdc.nal.usda.gov')
  assert.equal(nutrition.coverage.total, siteEntries.length)
  assert.equal(nutrition.coverage.resolved, nutEntries.length)
  assert.equal(dictResolved.length, nutEntries.length)
  assert.ok(nutEntries.length >= 80, `Expected substantial verified FDC coverage, got ${nutEntries.length}`)
})

test('every resolved USDA FDC binding passes composite, fast-food, and physical macro plausibility guards', () => {
  const failures = []
  for (const [key, entry] of Object.entries(nutrition.entries ?? {})) {
    if (!isValidFdcBinding(key, { ...entry, resolved: true })) {
      failures.push(`${key} (fdcId ${entry.fdcId}: ${entry.name})`)
    }
    const dictEntry = dictionary.entries?.[key]
    assert.ok(dictEntry?.resolved, `Resolved nutrition key "${key}" must also be resolved in dictionary`)
    assert.equal(dictEntry.fdcId, entry.fdcId, `fdcId mismatch between dictionary and nutrition for "${key}"`)

    const fdcName = String(entry.name ?? '')
    for (const pattern of FORBIDDEN_FDC_PATTERNS) {
      assert.doesNotMatch(
        fdcName,
        pattern,
        `Resolved key "${key}" matched forbidden composite/wrong FDC pattern: "${fdcName}"`,
      )
    }
  }
  assert.deepEqual(failures, [])
})

test('previously corrupted, composite, fast-food, and impossible FDC bindings remain stripped to unresolved', () => {
  const strippedKeys = [
    'alderwood',
    'almond',
    'arctic char',
    'baking powder',
    'bay leaf',
    'bay leaves',
    'beaten egg',
    'beetroot',
    'birch smoke',
    'black pepper',
    'black peppercorns',
    'blood',
    'boiled',
    'boiled cod',
    'boiled lamb or mutton',
    'boiled salted meat',
    'boiling water',
    'breadcrumbs',
    'brown cheese',
    'brown crab',
    'cabbage',
    'cardamom',
    'carrot',
    'caster sugar',
    'chives',
    'cinnamon',
    'cleaned',
    'coarse salt',
    'cod',
    'cod liver',
    'cod roe',
    'coffee',
    'cognac',
    'cold milk',
    'crisp apple',
    'cucumber',
    'dill',
    'dill sprigs',
    'double cream',
    'egg',
    'egg white',
    'eggs',
    'fjord shrimp',
    'fresh cod',
    'fresh or frozen cloudberries',
    'fresh yeast',
    'freshly ground cardamom',
    'game stock',
    'ground',
    'ground almonds',
    'hog casings',
    'icing sugar',
    'juniper',
    'juniper berries',
    'lemon',
    'marzipan',
    'mashed',
    'minced pork',
    'nutmeg',
    'oil',
    'onion',
    'peeled shrimp',
    'pepper and a pinch of sugar',
    'per bun',
    'pork belly',
    'pork fat',
    'potato',
    'potatoes',
    'prepared fermented rakfisk fillets',
    'prepared lutefisk',
    'raw potato',
    'red wine',
    'redcurrant',
    'reindeer',
    'reindeer meat',
    'reindeer roast',
    'reindeer saddle',
    'rich',
    'rosemary sprig',
    'salt',
    'sea salt',
    'shallot',
    'skin on',
    'small potatoes',
    'smoked reindeer',
    'sour cream and new potatoes',
    'sponge',
    'strained',
    'sugar',
    'sugar and cinnamon',
    'syrup',
    'thick',
    'tomato',
    'vanilla cream',
    'vanilla sugar',
    'venison',
    'venison roast',
    'water',
    'well chilled',
    'wheat flour',
    'white wine vinegar',
    'wild mushrooms',
    'yellow peas',
  ]

  for (const key of strippedKeys) {
    assert.equal(
      nutrition.entries[key],
      undefined,
      `Corrupted binding "${key}" must be absent from ingredient-nutrition.json`,
    )
    const dictEntry = dictionary.entries[key]
    assert.ok(dictEntry, `Expected catalog key "${key}" in ingredient-dictionary.json`)
    assert.equal(dictEntry.resolved, false, `"${key}" must be unresolved in ingredient-dictionary.json`)
    assert.equal(dictEntry.fdcId, undefined, `"${key}" must not retain a corrupted fdcId`)
    assert.equal(dictEntry.per100g, undefined, `"${key}" must not retain corrupted per100g data`)
  }
})

test('isValidFdcBinding rejects physically impossible and composite synthetic payloads', () => {
  assert.equal(
    isValidFdcBinding('salt', {
      resolved: true,
      fdcId: 2162651,
      name: 'SALT',
      per100g: { kcal: 0, protein_g: 0, fat_g: 0, carbs_g: 1330, sodium_mg: 39300 },
    }),
    false,
  )
  assert.equal(
    isValidFdcBinding('double cream', {
      resolved: true,
      fdcId: 2706914,
      name: 'Double cheeseburger (McDonalds)',
      per100g: { kcal: 282, protein_g: 16.24, fat_g: 16.18, carbs_g: 17.97 },
    }),
    false,
  )
  assert.equal(
    isValidFdcBinding('test-impossible-fiber', {
      resolved: true,
      fdcId: 9999999,
      name: 'Test food',
      per100g: { kcal: 100, protein_g: 5, fat_g: 2, carbs_g: 15, fiber_g: 25 },
    }),
    false,
  )
  assert.equal(
    isValidFdcBinding('test-zero-kcal-spice', {
      resolved: true,
      fdcId: 9999998,
      name: 'Test spice',
      per100g: { kcal: 0, protein_g: 0, fat_g: 0, carbs_g: 0 },
    }),
    false,
  )
  assert.ok(BLOCKED_FDC_IDS.size >= 140)
  assert.ok(BLOCKED_KEYS.size >= 4)
})

test('all 77 published recipes emit zero fabricated aggregateRating and zero unverified NutritionInformation in Recipe JSON-LD', () => {
  const recipeBlock = recipesSource
    .split('const BASE_RECIPES: Recipe[] = [')[1]
    .split('export const RECIPES')[0]
  const recipeCount = [...recipeBlock.matchAll(/^\s{4}slug: '/gm)].length
  assert.equal(recipeCount, 77, 'Expected 77 published recipes')

  assert.doesNotMatch(recipesSource, /\baggregateRating\b|\brating:|\breviews:/)
  assert.doesNotMatch(provenanceSource, /nutrition:\s*\{/)
  assert.doesNotMatch(recipePageSource, /aggregateRating/)
  assert.equal(pilotPacket.jsonld?.aggregateRating, undefined)
  assert.equal(pilotPacket.jsonld?.nutrition, undefined)
})
