import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { Module } from 'node:module'
import { resolve } from 'node:path'
import ts from 'typescript'

// Load lib/shopping-list-model.ts the way recipe-readiness.test.mjs loads its
// modules: transpiled to CommonJS with the project's own TypeScript, so the
// test runs the real source and not a hand-copied version of the rules.
const filename = resolve('lib/shopping-list-model.ts')
const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  fileName: filename,
}).outputText
const modelModule = new Module(filename)
modelModule.filename = filename
modelModule.paths = Module._nodeModulePaths(resolve('lib'))
modelModule._compile(compiled, filename)
const { shoppable, shoppingGroups, shoppingText, progressLabel, remainingCount, inCartCount, singleRecipeParam } =
  modelModule.exports

const buns = { slug: 'skillingsboller', name: 'Skillingsboller', ingredients: ['500 g strong wheat flour', '250 ml whole milk, lukewarm', '75 g butter, softened'] }
const lamb = { slug: 'farikal', name: 'Fårikål', ingredients: ['1 kg lamb, bone-in', '1 kg cabbage', 'Whole black peppercorns'] }
const noList = { slug: 'card-only', name: 'Card only', ingredients: undefined }
const emptyList = { slug: 'empty', name: 'Empty', ingredients: [] }
const ticks = new Map([['skillingsboller', new Set(['250 ml whole milk, lukewarm'])]])

test('only recipes with an ingredient line become shopping entries', () => {
  assert.deepEqual(shoppable([buns, noList, emptyList, lamb]).map((e) => e.slug), ['skillingsboller', 'farikal'])
})

test('each recipe splits into what is left and what is in the cart, in recipe order', () => {
  const groups = shoppingGroups(shoppable([buns, lamb]), ticks)
  assert.deepEqual(groups[0], { slug: 'skillingsboller', name: 'Skillingsboller', remaining: ['500 g strong wheat flour', '75 g butter, softened'], inCart: ['250 ml whole milk, lukewarm'] })
  assert.deepEqual(groups[1].remaining, lamb.ingredients)
  assert.deepEqual(groups[1].inCart, [])
  assert.equal(remainingCount(groups), 5)
  assert.equal(inCartCount(groups), 1)
})

test('a tick is matched to the line as written, never to its position', () => {
  // The milk line is corrected after the visitor ticked it: the tick belongs to
  // the old text, so the corrected line is back on the list to buy.
  const corrected = { ...buns, ingredients: ['500 g strong wheat flour', '200 ml whole milk, lukewarm', '75 g butter, softened'] }
  const [group] = shoppingGroups(shoppable([corrected]), ticks)
  assert.deepEqual(group.remaining, corrected.ingredients)
  // Positional ticks would have hidden whichever line now sits second.
  const positional = new Map([['skillingsboller', new Set([buns.ingredients[1]])]])
  const [g2] = shoppingGroups(shoppable([buns]), positional)
  assert.deepEqual(g2.inCart, ['250 ml whole milk, lukewarm'])
})

test('ticks for a recipe that is not on the list are ignored', () => {
  const stray = new Map([['not-saved', new Set(['salt'])]])
  const groups = shoppingGroups(shoppable([buns]), stray)
  assert.deepEqual(groups[0].inCart, [])
})

test('copied text carries only what is left, grouped by recipe', () => {
  const text = shoppingText(shoppingGroups(shoppable([buns, lamb]), ticks), 'Norcook')
  assert.equal(
    text,
    [
      'Norcook shopping list (2 recipes)',
      '',
      'Skillingsboller',
      '- 500 g strong wheat flour',
      '- 75 g butter, softened',
      '',
      'Fårikål',
      '- 1 kg lamb, bone-in',
      '- 1 kg cabbage',
      '- Whole black peppercorns',
    ].join('\n'),
  )
})

test('a recipe whose every line is ticked leaves the copied list', () => {
  const all = new Map([['skillingsboller', new Set(buns.ingredients)]])
  const text = shoppingText(shoppingGroups(shoppable([buns, lamb]), all))
  assert.ok(!text.includes('Skillingsboller'))
  assert.ok(text.startsWith('Norcook shopping list\n'), 'one recipe left, so no count in the heading')
  assert.ok(text.includes('Fårikål'))
})

test('with nothing left to buy the copied text says so instead of copying a heading', () => {
  const all = new Map([[buns.slug, new Set(buns.ingredients)], [lamb.slug, new Set(lamb.ingredients)]])
  assert.equal(shoppingText(shoppingGroups(shoppable([buns, lamb]), all)), 'Everything on your shopping list is already in the cart.')
  assert.equal(shoppingText([]), 'Everything on your shopping list is already in the cart.')
})

test('progress is only mentioned once something is in the cart', () => {
  const [g] = shoppingGroups(shoppable([buns]), ticks)
  assert.equal(progressLabel(g), '1 of 3 in the cart')
  assert.equal(progressLabel(shoppingGroups(shoppable([buns]), new Map())[0]), '')
  const done = new Map([[buns.slug, new Set(buns.ingredients)]])
  assert.equal(progressLabel(shoppingGroups(shoppable([buns]), done)[0]), 'all in the cart')
})

test('the single-recipe param accepts only a slug shape', () => {
  assert.equal(singleRecipeParam('skillingsboller'), 'skillingsboller')
  assert.equal(singleRecipeParam('  farikal '), 'farikal')
  for (const bad of ['', '  ', null, undefined, '../etc', 'a b', 'Skillingsboller', 'x'.repeat(81), '<script>', 'a?b=1']) {
    assert.equal(singleRecipeParam(bad), null, JSON.stringify(bad))
  }
})
