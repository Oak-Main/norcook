import { expect, test } from '@playwright/test'

// Two saved recipes, seeded the way screenshots.spec.ts seeds /saved. Gravlaks
// and Skillingsboller both carry a full ingredient list.
const SEED_FAVOURITES = () => {
  window.localStorage.setItem('norcook-favorite:gravlaks', 'true')
  window.localStorage.setItem('norcook-favorite:skillingsboller', 'true')
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('norcook-consent-v1', 'essential')
  })
})

test('with nothing saved the list says so and points back to the index', async ({
  page,
}) => {
  const response = await page.goto('/shopping-list')
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Shopping list', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nothing on the list yet' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Browse the index' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy list' })).toHaveCount(0)
  // Whatever a visitor has ticked is theirs, so the page stays out of search.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  )
})

test('saved recipes become one list that ticks, persists, copies and prints', async ({
  page,
  context,
}) => {
  await page.addInitScript(SEED_FAVOURITES)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  // The step after saving: /saved offers the list for exactly these recipes.
  await page.goto('/saved')
  await page.getByRole('link', { name: 'Shopping list for these 2 recipes' }).click()
  await expect(page).toHaveURL(/\/shopping-list$/)

  await expect(page.getByRole('heading', { name: 'Gravlaks', exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Skillingsboller', exact: true }),
  ).toBeVisible()
  const gravlaksLines = page.locator(
    'section[aria-labelledby="shopping-gravlaks"] li',
  )
  const count = await gravlaksLines.count()
  expect(count).toBeGreaterThan(2)
  const pill = page.getByText(/things? to buy · 2 recipes/)
  await expect(pill).toBeVisible()
  const total = Number((await pill.innerText()).match(/^(\d+)/)?.[1])
  expect(total).toBeGreaterThan(count)

  // Tick the first line. It stays exactly where it was — nothing moves under
  // the finger — and focus stays on the checkbox that was just used.
  const first = page.locator('section[aria-labelledby="shopping-gravlaks"] input[type="checkbox"]').first()
  const firstName = await first.getAttribute('id')
  await first.check()
  await expect(first).toBeChecked()
  await expect(first).toBeFocused()
  await expect(
    page.locator(`section[aria-labelledby="shopping-gravlaks"] input[id="${firstName}"]`),
  ).toHaveCount(1)
  await expect(page.getByText(new RegExp(`^${total - 1} things? to buy · 1 in the cart · 2 recipes$`))).toBeVisible()
  const liveRegion = page.getByRole('status').filter({ hasText: /left to buy/ })
  await expect(liveRegion).toHaveText(`${total - 1} things left to buy.`)

  // The tick is in localStorage, keyed by the line as written.
  const stored = await page.evaluate(() =>
    window.localStorage.getItem('norcook-shopping:gravlaks'),
  )
  const tickedLine = (await first.locator('..').innerText()).trim()
  expect(JSON.parse(stored ?? '[]')).toEqual([tickedLine])

  // Copy carries only what is left, grouped by recipe. Two environment facts
  // the assertion has to allow for: the Windows clipboard turns \n into \r\n,
  // and localStorage returns its keys in no particular order, so the recipes
  // can arrive in either order (the same order /saved shows them in).
  await page.getByRole('button', { name: 'Copy list' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = (
    await page.evaluate(() => navigator.clipboard.readText())
  ).replace(/\r\n/g, '\n')
  expect(copied.startsWith('Norcook shopping list (2 recipes)\n\n')).toBe(true)
  expect(copied).not.toContain(tickedLine)
  expect(copied.match(/^Gravlaks$/m)).not.toBeNull()
  expect(copied.match(/^Skillingsboller$/m)).not.toBeNull()
  expect(copied.match(/^- /gm)?.length).toBe(total - 1)

  // The printed sheet is what is left to buy: no chrome, no ticked line.
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('header').first()).toBeHidden()
  await expect(page.getByRole('button', { name: 'Copy list' })).toBeHidden()
  await expect(first.locator('xpath=ancestor::li[1]')).toBeHidden()
  await expect(
    page.locator('section[aria-labelledby="shopping-gravlaks"] li:not([data-in-cart])').first(),
  ).toBeVisible()
  await expect(
    page.locator('section[aria-labelledby="shopping-skillingsboller"] li:not([data-in-cart])').first(),
  ).toBeVisible()
  await page.emulateMedia({ media: 'screen' })

  // Reload: the tick is still there.
  await page.reload()
  await expect(
    page.locator(`section[aria-labelledby="shopping-gravlaks"] input[id="${firstName}"]`),
  ).toBeChecked()

  // Clear ticks asks first, then puts everything back on the list.
  await page.getByRole('button', { name: 'Clear ticks' }).click()
  await page.getByRole('button', { name: 'Yes, clear ticks' }).click()
  await expect(page.getByText(new RegExp(`^${total} things to buy · 2 recipes$`))).toBeVisible()
  expect(
    await page.evaluate(() => window.localStorage.getItem('norcook-shopping:gravlaks')),
  ).toBeNull()
})

test('a recipe page hands its own list over, saved or not', async ({ page }) => {
  await page.goto('/recipes/gravlaks')
  await page.getByRole('link', { name: 'Take this list shopping' }).click()
  await expect(page).toHaveURL(/\/shopping-list\?r=gravlaks$/)

  // Only this recipe, and a way to save it so it joins a combined list.
  await expect(page.getByRole('heading', { name: 'Gravlaks', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Skillingsboller', exact: true })).toHaveCount(0)
  await expect(page.getByText('1 recipe')).toBeVisible()
  await expect(page.getByText(/This is just/)).toBeVisible()
  const save = page.getByRole('button', { name: /^Save Gravlaks to saved recipes$/ })
  await save.click()
  await expect(
    page.getByRole('button', { name: /^Remove Gravlaks from saved recipes$/ }),
  ).toHaveAttribute('aria-pressed', 'true')

  // An address that asks for a recipe that does not exist shows the whole list
  // rather than an empty page.
  await page.goto('/shopping-list?r=not-a-recipe')
  await expect(page.getByRole('heading', { name: 'Gravlaks', exact: true })).toBeVisible()
  await expect(page.getByText(/1 recipe$/)).toBeVisible()
})

test('the list is reachable from the site header on desktop and on a phone', async ({
  page,
}) => {
  await page.goto('/')
  const desktop = page.getByRole('banner').getByRole('link', { name: 'Shopping list' })
  await expect(desktop).toHaveAttribute('href', '/shopping-list')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click()
  const mobile = page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', {
    name: 'Shopping list',
  })
  await expect(mobile).toBeVisible()
  await mobile.click()
  await expect(page).toHaveURL(/\/shopping-list$/)

  // The controls are big enough to tap, and the page does not scroll sideways.
  await page.addInitScript(SEED_FAVOURITES)
  await page.reload()
  const copy = page.getByRole('button', { name: 'Copy list' })
  await expect(copy).toBeVisible()
  expect((await copy.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  const box = page.locator('section[aria-labelledby="shopping-gravlaks"] input[type="checkbox"]').first()
  expect((await box.locator('..').boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0)
})
