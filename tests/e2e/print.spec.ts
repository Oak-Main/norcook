import { test, expect } from '@playwright/test'

// Printing a recipe must put the recipe on paper and nothing else. Before this
// was covered, only the jump-bar was hidden in print, so a first-time visitor who
// printed from the browser menu got the fixed consent sheet repeated over every
// page along with the masthead, nav and footer (seen live, 2026-12-01).
for (const slug of ['skillingsboller', 'gravlaks']) {
  test(`${slug}: printing yields the recipe and none of the page furniture`, async ({ page }) => {
    await page.goto(`/recipes/${slug}`)
    // A first-time visitor still has the consent sheet up: it must never reach paper.
    await expect(page.getByRole('dialog', { name: 'Your privacy choice' })).toBeVisible()

    await page.emulateMedia({ media: 'print' })
    const shown = (selector: string) =>
      page.locator(selector).evaluateAll((elements) =>
        elements.filter((element) => {
          const style = getComputedStyle(element)
          const box = element.getBoundingClientRect()
          return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0
        }).length,
      )

    expect(await shown('header, footer, nav')).toBe(0)
    expect(await shown('[role="dialog"]')).toBe(0)
    expect(await shown('button, form, video, iframe')).toBe(0)

    const ink = await page.evaluate(() => {
      const luminance = (color: string) => {
        const [r, g, b] = (color.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number)
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
      }
      const heading = document.querySelector('main h1')
      return {
        paper: getComputedStyle(document.body).backgroundColor,
        body: luminance(getComputedStyle(document.body).color),
        heading: heading ? luminance(getComputedStyle(heading).color) : 1,
      }
    })
    expect(ink.paper).toBe('rgb(255, 255, 255)')
    expect(ink.body).toBeLessThan(0.2)
    expect(ink.heading).toBeLessThan(0.2)

    const words = (await page.locator('main').innerText()).split(/\s+/).filter(Boolean).length
    expect(words).toBeGreaterThan(150)
  })
}
