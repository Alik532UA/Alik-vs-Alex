// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getTranslation } from '$lib/i18n/game';

const SCREENS = [
	'src/lib/components/screens/MainMenu.svelte',
	'src/lib/components/screens/SquadLoadout.svelte',
	'src/lib/components/screens/MissionBriefing.svelte',
	'src/routes/+page.svelte',
	'src/routes/+error.svelte'
];

describe('Skip link (A11Y-SKIP-LINK)', () => {
	it('is the first element of the layout', () => {
		const markup = readFileSync('src/routes/+layout.svelte', 'utf8')
			.replace(/<script[\s\S]*?<\/script>/g, '')
			.replace(/<svelte:head>[\s\S]*?<\/svelte:head>/g, '')
			.trim();
		expect(markup.startsWith('<SkipLink />')).toBe(true);
		expect(readFileSync('src/lib/components/SkipLink.svelte', 'utf8')).toContain(
			'href="#main-content"'
		);
	});

	it.each(SCREENS)('%s has exactly one focusable target', (file) => {
		const mains = readFileSync(file, 'utf8').match(/<main\b[^>]*>/g) ?? [];
		expect(mains).toHaveLength(1);
		expect(mains[0]).toContain('id="main-content"');
		expect(mains[0]).toContain('tabindex="-1"');
	});

	it('is translated', () => {
		expect(getTranslation('uk').skipToContent).toBe('Перейти до вмісту');
		expect(getTranslation('en').skipToContent).toBe('Skip to content');
	});
});
