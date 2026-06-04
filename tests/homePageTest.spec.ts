import { test, expect } from '@playwright/test'
import { PageManager } from '../managers/pageManager'

test.describe('OPG Home Page Demo', () => {
    test.afterEach(async ({ page }, testInfo) => {
        if (page.isClosed()) {
            return
        }

        const screenshot = await page.screenshot({ fullPage: true })
        await testInfo.attach('final-page-screenshot.png', {
            body: screenshot,
            contentType: 'image/png'
        })
    })

    test('should mock API result with page.route', async ({ page }) => {
        await page.route('**/api/homepage-summary', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    source: 'mock',
                    ok: true,
                    featuredMessage: 'Mocked homepage summary payload'
                })
            })
        })

        await page.goto('https://www.opg.com/')

        const mockedApiResult = await page.evaluate(async () => {
            const response = await fetch('/api/homepage-summary')
            return response.json()
        })

        expect(mockedApiResult).toEqual({
            source: 'mock',
            ok: true,
            featuredMessage: 'Mocked homepage summary payload'
        })
    })

    test('should load the OPG homepage and key hero content', async ({ page }) => {
        const pageManager = new PageManager(page)
        await pageManager.homePage.goto()
        await pageManager.homePage.assertLoaded()

        await expect(page.getByRole('heading', { name: /Powering the electric future/i })).toBeVisible()
        await expect(page.getByRole('heading', { name: /Electrify your career/i })).toBeVisible()
    })

    test('should navigate from hero CTA to build campaign page', async ({ page }) => {
        const pageManager = new PageManager(page)
        await pageManager.homePage.goto()

        const buildCta = page.locator('a[href*="/build"]').first()
        await expect(buildCta).toBeVisible()
        await expect(buildCta).toHaveAttribute('href', /\/build\/?$/i)
    })
})