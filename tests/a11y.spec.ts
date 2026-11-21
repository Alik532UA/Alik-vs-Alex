import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const BASE = process.env.BASE_PATH ?? '/Alik-vs-Alex';

test.describe('Alik vs Alex — Accessibility (WCAG 2.2 AA)', () => {
	test('main campaign menu satisfies WCAG accessibility criteria', async ({ page }) => {
		await page.goto(`${BASE}/`);
		await page.waitForLoadState('domcontentloaded');

		const results = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
			.exclude('canvas')
			.analyze();

		expect(results.violations).toEqual([]);
	});

	test('active game UI overlay has accessible controls and contrast', async ({ page }) => {
		await page.goto(`${BASE}/`);

		// Navigate to playing screen
		const toPrepBtn = page.getByRole('button', { name: /Підготовка/i });
		if (await toPrepBtn.isVisible()) {
			await toPrepBtn.click();
			const toBriefingBtn = page.getByRole('button', { name: /Брифінг/i });
			await toBriefingBtn.click();
			const toBattleBtn = page.getByRole('button', { name: /До бою/i });
			await toBattleBtn.click();
		}

		const results = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa'])
			.exclude('canvas')
			.analyze();

		expect(results.violations).toEqual([]);
	});
});
