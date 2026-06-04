import { test, expect } from '@playwright/test';
import { PageManager } from '../managers/pageManager';
import { MAIN_MENU, MainMenu } from '../enums/navigationMenu/mainMenu';

test.describe('OPG Header Navigation Demo', () => {
	test.afterEach(async ({ page }, testInfo) => {
		if (page.isClosed()) {
			return;
		}

		const screenshot = await page.screenshot({ fullPage: true });
		await testInfo.attach('final-page-screenshot.png', {
			body: screenshot,
			contentType: 'image/png'
		});
	});

	test('should mock a backend response with page.route (demo)', async ({ page }) => {
		await page.route('**/mocked-navigation-health', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ source: 'mock', ok: true, area: 'navigation' })
			});
		});

		await page.goto('https://www.opg.com/');

		const mockedPayload = await page.evaluate(async () => {
			const response = await fetch('/mocked-navigation-health');
			return response.json();
		});

		expect(mockedPayload).toEqual({ source: 'mock', ok: true, area: 'navigation' });
	});

	test('should expose each main menu item with expected destination', async ({ page }) => {
		const pageManager = new PageManager(page);
		page.on('request', request => {
    console.log('URL:', request.url());
    console.log('METHOD:', request.method());
    console.log('HEADERS:', request.headers());
  });
		await page.goto('https://www.opg.com/');

		const menuDestinations: Array<{ label: MainMenu; expectedPath: string }> = [
			{ label: MAIN_MENU.About, expectedPath: '/about-us/' },
			{ label: MAIN_MENU.PowerGeneration, expectedPath: '/power-generation/' },
			{ label: MAIN_MENU.ProjectsAndServices, expectedPath: '/projects-services/' },
			{ label: MAIN_MENU.Communities, expectedPath: '/communities/' },
			{ label: MAIN_MENU.NewsAndResources, expectedPath: '/news-resources/' }
		];

		for (const item of menuDestinations) {
			const menuLink = pageManager.navigationMenu.getMainMenuItem(item.label);
			await expect(menuLink).toBeVisible();
			await expect(menuLink).toHaveAttribute('href', new RegExp(`${item.expectedPath}$`, 'i'));
		}
	});

	test('should smoke-check main dropdown navigation destinations load successfully', async ({ page }, testInfo) => {
		await page.goto('https://www.opg.com/');

		const menuDestinations: Array<{ label: MainMenu; expectedPath: string }> = [
			{ label: MAIN_MENU.About, expectedPath: '/about-us/' },
			{ label: MAIN_MENU.PowerGeneration, expectedPath: '/power-generation/' },
			{ label: MAIN_MENU.ProjectsAndServices, expectedPath: '/projects-services/' },
			{ label: MAIN_MENU.Communities, expectedPath: '/communities/' },
			{ label: MAIN_MENU.NewsAndResources, expectedPath: '/news-resources/' }
		];

		// Sanity-check the header menu is present before running destination smoke checks.
		const homePageManager = new PageManager(page);
		await expect(homePageManager.navigationMenu.getMainMenuItem(MAIN_MENU.About)).toBeVisible();

		for (const item of menuDestinations) {
			const destinationUrl = new URL(item.expectedPath, 'https://www.opg.com').toString();
			const response = await page.goto(destinationUrl, { waitUntil: 'domcontentloaded' });

			expect(response, `No navigation response for: ${item.label}`).toBeTruthy();

			const cloudflareChallenge = await page
				.locator('text=Attention Required, text=Just a moment, text=Verify you are human')
				.first()
				.isVisible()
				.catch(() => false);

			if (cloudflareChallenge) {
				await testInfo.attach(`cloudflare-blocked-${item.label}.txt`, {
					body: Buffer.from(`Cloudflare challenge detected for menu item: ${item.label}\nCurrent URL: ${page.url()}`, 'utf8'),
					contentType: 'text/plain'
				});
				continue;
			}

			await expect(page).toHaveURL(new RegExp(`${item.expectedPath}$`, 'i'));
			await expect(page.locator('body')).toBeVisible();
			await expect(page).toHaveTitle(/.+/);
			await expect.poll(async () => page.evaluate(() => document.readyState)).toBe('complete');
		}
	});

	test('should expose secondary utility links with expected destination', async ({ page }) => {
		const pageManager = new PageManager(page);
		await page.goto('https://www.opg.com/');

		await expect(pageManager.navigationMenu.opgUtilityLinks).toBeTruthy();

		const careersLink = pageManager.navigationMenu.getSecondaryMenuItem('Careers');
		await expect(careersLink).toBeVisible();
		await expect(careersLink).toHaveAttribute('href', /\/careers\/?$/i);

		const investorsLink = pageManager.navigationMenu.getSecondaryMenuItem('Investors');
		await expect(investorsLink).toBeVisible();
		await expect(investorsLink).toHaveAttribute('href', /\/investor-relations\/?$/i);

		const reportsLink = pageManager.navigationMenu.getSecondaryMenuItem('Reports');
		await expect(reportsLink).toBeVisible();
		await expect(reportsLink).toHaveAttribute('href', /\/reporting\/?$/i);
	});
});
