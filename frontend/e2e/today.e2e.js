import { expect, test } from '@playwright/test'

// Prague is UTC+1 in December.
const DEC_8_NOON = new Date('2026-12-08T11:00:00Z')
const DEC_8_BEFORE_MIDNIGHT = new Date('2026-12-08T22:59:50Z')
const DEC_11_MORNING = new Date('2026-12-11T08:00:00Z')

const heading = (page) => page.getByRole('heading', { level: 1 })
const path = (page) => new URL(page.url()).pathname

test('dnešek o půlnoci přejde na nový den a adresa zůstane /', async ({ page }) => {
  await page.clock.install({ time: DEC_8_BEFORE_MIDNIGHT })
  await page.goto('/')
  await expect(heading(page)).toHaveText('8. prosince')

  const nextDay = page.waitForResponse((response) => response.url().endsWith('/data/12-09.json'))
  await page.clock.runFor(15_000)

  await expect(heading(page)).toHaveText('9. prosince')
  expect((await nextDay).ok()).toBe(true)
  await expect(page.getByRole('article').first()).toBeVisible()
  expect(path(page)).toBe('/')
})

test('návrat do karty po dnech (visibilitychange) ukáže nový den', async ({ page }) => {
  await page.clock.install({ time: DEC_8_NOON })
  await page.goto('/')
  await expect(heading(page)).toHaveText('8. prosince')

  await page.clock.setSystemTime(DEC_11_MORNING)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

  await expect(heading(page)).toHaveText('11. prosince')
  await expect(page.getByText('Dnes · Tento den')).toBeVisible()
  expect(path(page)).toBe('/')
})

test('obnovení z back-forward cache (pageshow persisted) ukáže nový den', async ({ page }) => {
  await page.clock.install({ time: DEC_8_NOON })
  await page.goto('/')
  await expect(heading(page)).toHaveText('8. prosince')

  await page.clock.setSystemTime(DEC_11_MORNING)
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))

  await expect(heading(page)).toHaveText('11. prosince')
})

test('listování šipkami zpět na dnešek nezapíše datum do adresy', async ({ page }) => {
  await page.clock.install({ time: DEC_8_NOON })
  await page.goto('/')
  await expect(heading(page)).toHaveText('8. prosince')

  await page.getByRole('button', { name: /^Další den/ }).click()
  await expect(heading(page)).toHaveText('9. prosince')
  expect(path(page)).toBe('/den/12-09')

  await page.getByRole('button', { name: /^Předchozí den/ }).click()
  await expect(heading(page)).toHaveText('8. prosince')
  expect(path(page)).toBe('/')
})

test('obnovená adresa /den/MM-DD ukáže vybraný den a zřetelně odkáže na dnešek', async ({ page }) => {
  await page.clock.install({ time: DEC_8_NOON })
  await page.goto('/den/12-02')
  await expect(heading(page)).toHaveText('2. prosince')

  await page.clock.setSystemTime(DEC_11_MORNING)
  await page.reload()

  await expect(heading(page)).toHaveText('2. prosince')
  expect(path(page)).toBe('/den/12-02')
  await expect(page.getByText('Dnes je 11. prosince')).toBeVisible()

  await page.getByRole('button', { name: 'Dnes, 11. prosince' }).click()
  await expect(heading(page)).toHaveText('11. prosince')
  expect(path(page)).toBe('/')
})

test('návrat do okna (focus) na den, který se stal dneškem, doplní pohyblivý svátek roku', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-28T10:00:00Z') })
  await page.goto('/den/03-29')
  await expect(heading(page)).toHaveText('29. března')
  await expect(page.getByRole('article').first()).toBeVisible()
  await expect(page.getByText('Velikonoční pondělí')).toHaveCount(0)

  await page.clock.setSystemTime(new Date('2027-03-29T08:00:00Z'))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))

  await expect(page.getByText('Velikonoční pondělí').first()).toBeVisible()
  await expect(page.getByText('Dnes · Tento den')).toBeVisible()
})
