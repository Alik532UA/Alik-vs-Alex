const { cpSync, existsSync, mkdirSync, readFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');

const BUILD = 'build';
const STAGE = join('.lighthouseci', 'site');

/*
 * `vite.config.ts` задає `base: '/Alik-vs-Alex'` для збірки на GitHub Pages,
 * тоді як `staticDistDir: 'build'` роздає файли з кореня `/` — браузер не
 * знаходить `/Alik-vs-Alex/_app/...`, JS не стартує, і Lighthouse падає з NO_FCP.
 * Монтуємо копію `build/` за тим префіксом, якого вимагає сам артефакт.
 */
const mount = (() => {
	if (!existsSync(join(BUILD, 'index.html'))) return '';
	const html = readFileSync(join(BUILD, 'index.html'), 'utf8');
	const declared = /base:\s*"([^"]*)"/.exec(html);
	const linked = /(?:href|src)="(\/[^"/][^"]*)\/_app\//.exec(html);
	return ((declared && declared[1]) || (linked && linked[1]) || '').replace(/^\/+|\/+$/g, '');
})();

const dir = mount ? STAGE : BUILD;
const path = mount ? `/${mount}/index.html` : '/';

if (mount) {
	rmSync(STAGE, { recursive: true, force: true });
	mkdirSync(join(STAGE, mount), { recursive: true });
	cpSync(BUILD, join(STAGE, mount), { recursive: true });
}

module.exports = {
	ci: {
		collect: {
			staticDistDir: dir,
			url: [`http://localhost${path}`],
			numberOfRuns: 1
		},
		assert: {
			assertions: {
				'categories:accessibility': ['error', { minScore: 0.9 }],
				'categories:best-practices': ['error', { minScore: 0.9 }],
				'categories:seo': ['error', { minScore: 0.9 }]
			}
		}
	}
};
