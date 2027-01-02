/**
 * Знімає HTML-, блокові та рядкові коментарі перед текстовим пошуком у гейтах
 * (AI-AGENT-PITFALLS-v11 § 1.6).
 */
export function withoutComments(source: string): string {
	return source
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.split(/\r?\n/)
		.map((line) => line.replace(/(?<![:'"])\/\/.*/, ''))
		.join('\n');
}
