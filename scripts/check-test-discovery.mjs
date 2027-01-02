// scripts/check-test-discovery.mjs — GATE-TEST-RUNNERS (AI-AGENT-PITFALLS-v11 § 1.3.1)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';

const require = createRequire(resolve('package.json'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const SKIP = new Set([
	'node_modules',
	'.svelte-kit',
	'build',
	'dist',
	'.git',
	'playwright-report',
	'test-results',
	'coverage',
	'.claude',
	'.private'
]);
const key = (p) => resolve(p).split('\\').join('/').toLowerCase();

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		if (SKIP.has(name)) continue;
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walk(p, out);
		else if (/\.(test|spec|setup)\.[cm]?[jt]s$/.test(name) && !name.startsWith('vitest.'))
			out.push(p);
	}
	return out;
}

function run(pkgName, bin, args) {
	const manifest = require.resolve(`${pkgName}/package.json`);
	const bins = JSON.parse(readFileSync(manifest, 'utf8')).bin;
	const cli = join(dirname(manifest), typeof bins === 'string' ? bins : bins[bin]);
	return execFileSync(process.execPath, [cli, ...args], {
		encoding: 'utf8',
		maxBuffer: 64 << 20,
		stdio: ['ignore', 'pipe', 'pipe']
	});
}

function configsOf(command) {
	const found = new Set();
	for (const script of Object.values(pkg.scripts ?? {}))
		for (const [, args = ''] of String(script).matchAll(
			new RegExp(String.raw`(?:^|[\s"'])${command}(?![\w.:/-])([^"'&|;]*)`, 'g')
		))
			found.add(/(?:^|\s)(?:--config|-c)(?:=|\s+)(\S+)/.exec(args)?.[1] ?? null);
	return [...found];
}

const DEFAULT_VITEST = ['vitest.config', 'vite.config'].flatMap((base) =>
	['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map((ext) => `${base}.${ext}`)
);
const parsed = (file) =>
	ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
function nodesOf(sf) {
	const nodes = [];
	const visit = (n) => {
		nodes.push(n);
		n.forEachChild(visit);
	};
	visit(sf);
	return nodes;
}
const requiresAssertions = (file) =>
	nodesOf(parsed(file)).some(
		(n) =>
			ts.isPropertyAssignment(n) &&
			n.name.getText().replace(/['"]/g, '') === 'requireAssertions' &&
			n.initializer.kind === ts.SyntaxKind.TrueKeyword
	);

const findings = [];
const onDisk = walk('.');
if (onDisk.length === 0)
	findings.push('жодного файлу *.test.* / *.spec.* — перевірка дивиться не туди');

const collected = new Set();
function ask(name, command, list) {
	const configs = configsOf(command);
	if (configs.length === 0)
		findings.push(`${name} є в package.json, але жоден скрипт його не запускає`);
	for (const config of configs) {
		const label = config ? `${name} --config ${config}` : name;
		let files;
		try {
			files = list(config);
		} catch (error) {
			const stderr = error?.stderr ?? error?.message ?? String(error);
			findings.push(
				`${label}: раннер не віддав переліку — ${String(stderr).trim().split('\n')[0]}`
			);
			continue;
		}
		if (files.length === 0) findings.push(`${label} не зібрав жодного файлу`);
		for (const f of files) collected.add(key(f));
	}
}

if (deps.vitest)
	ask('vitest', 'vitest', (config) => {
		const file = config ?? DEFAULT_VITEST.find((f) => existsSync(f));
		if (!file || !existsSync(file))
			findings.push(`vitest${config ? ` --config ${config}` : ''}: файлу конфігу немає`);
		else if (!requiresAssertions(file))
			findings.push(
				`${file}: без expect.requireAssertions: true — тест без жодного expect зеленіє`
			);
		const args = ['list', '--filesOnly', '--json', ...(config ? ['--config', config] : [])];
		const raw = run('vitest', 'vitest', args);
		const start = raw.search(/^\s*\[/m);
		if (start === -1)
			throw new Error(`vitest не повернув JSON-масив: ${raw.trim().split('\n')[0]}`);
		return JSON.parse(raw.slice(start)).map((entry) => entry.file);
	});
if (deps['@playwright/test'])
	ask('playwright', String.raw`playwright\s+test`, (config) => {
		const raw = run('@playwright/test', 'playwright', [
			'test',
			'--list',
			'--reporter=json',
			...(config ? ['--config', config] : [])
		]);
		const report = JSON.parse(raw.slice(raw.indexOf('{')));
		return (report.suites ?? []).map((s) => resolve(report.config.rootDir, s.file));
	});

const RUNNER_MODULES = { vitest: 'vitest', '@playwright/test': '@playwright/test' };
const LITERAL = new Set([
	ts.SyntaxKind.TrueKeyword,
	ts.SyntaxKind.FalseKeyword,
	ts.SyntaxKind.NullKeyword,
	ts.SyntaxKind.NumericLiteral,
	ts.SyntaxKind.BigIntLiteral,
	ts.SyntaxKind.StringLiteral,
	ts.SyntaxKind.NoSubstitutionTemplateLiteral
]);
const isConstant = (e, consts = new Map(), depth = 0) => {
	if (!e || depth > 5) return false;
	const again = (x) => isConstant(x, consts, depth + 1);
	if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e)) return again(e.expression);
	if (ts.isPrefixUnaryExpression(e)) return again(e.operand);
	if (ts.isBinaryExpression(e)) return again(e.left) && again(e.right);
	if (ts.isArrayLiteralExpression(e)) return e.elements.every((x) => again(x));
	if (ts.isObjectLiteralExpression(e))
		return e.properties.every((p) => ts.isPropertyAssignment(p) && again(p.initializer));
	if (ts.isIdentifier(e) && consts.has(e.text)) return again(consts.get(e.text));
	return LITERAL.has(e.kind) || (ts.isIdentifier(e) && e.text === 'undefined');
};
function primitiveConsts(nodes) {
	const declared = nodes
		.filter(ts.isVariableDeclaration)
		.flatMap((d) => (ts.isIdentifier(d.name) ? [{ d, name: d.name.text }] : []));
	const seen = new Map();
	for (const { name } of declared) seen.set(name, (seen.get(name) ?? 0) + 1);
	const out = new Map();
	for (const { d, name } of declared) {
		let init = d.initializer;
		while (init && (ts.isParenthesizedExpression(init) || ts.isAsExpression(init)))
			init = init.expression;
		const composite =
			!init || ts.isArrayLiteralExpression(init) || ts.isObjectLiteralExpression(init);
		if (
			!composite &&
			seen.get(name) === 1 &&
			ts.getCombinedNodeFlags(d) & ts.NodeFlags.Const &&
			isConstant(init)
		)
			out.set(name, init);
	}
	return out;
}
function readsSourcesAsText(nodes) {
	const names = new Set(nodes.filter(ts.isIdentifier).map((n) => n.text));
	const walksSources = nodes.some(
		(n) => ts.isStringLiteralLike(n) && /^src(?:\/|$)/.test(n.text) && ts.isCallExpression(n.parent)
	);
	if (!names.has('readFileSync') || !names.has('readdirSync') || !walksSources) return false;
	const compiler = nodes.some(
		(n) =>
			ts.isImportDeclaration(n) &&
			ts.isStringLiteral(n.moduleSpecifier) &&
			n.moduleSpecifier.text === 'svelte/compiler'
	);
	return (
		!compiler &&
		!names.has('createSourceFile') &&
		![...names].some((name) => /comments?$/i.test(name))
	);
}
const TEST_CALL = /^(?:it|test)(?:\.(?:only|concurrent|serial|fails))?$/;

for (const file of onDisk) {
	const rel = file.split('\\').join('/');
	const nodes = nodesOf(parsed(file));
	const consts = primitiveConsts(nodes);
	for (const n of nodes.filter(ts.isImportDeclaration)) {
		const spec = n.moduleSpecifier.text;
		if (spec in RUNNER_MODULES && !deps[spec])
			findings.push(`${rel}: імпортує ${spec}, якого немає в package.json`);
	}
	if (!collected.has(key(file)))
		findings.push(`${rel}: не зібрав жоден раннер — маска include, testDir або конфіг`);
	if (readsSourcesAsText(nodes))
		findings.push(
			`${rel}: шукає в тексті src/ разом із коментарями — потрібен AST або зняті коментарі (§ 1.6)`
		);
	for (const n of nodes.filter(ts.isCallExpression)) {
		const body = TEST_CALL.test(n.expression.getText())
			? n.arguments.find((a) => ts.isArrowFunction(a) || ts.isFunctionExpression(a))
			: undefined;
		if (body && ts.isBlock(body.body) && body.body.statements.length === 0)
			findings.push(`${rel}: тест із порожнім тілом ${n.arguments[0]?.getText() ?? ''}`);
		if (!ts.isPropertyAccessExpression(n.expression)) continue;
		const matcher = n.expression.name.text;
		let target = n.expression.expression;
		while (
			ts.isPropertyAccessExpression(target) &&
			/^(?:not|resolves|rejects)$/.test(target.name.text)
		)
			target = target.expression;
		if (
			!ts.isCallExpression(target) ||
			!/^expect(?:\.soft)?$/.test(target.expression.getText()) ||
			!isConstant(target.arguments[0], consts)
		)
			continue;
		const expected = n.arguments[0];
		if (
			isConstant(expected, consts) ||
			(!expected && /^toBe(?:Truthy|Falsy|Defined|Undefined|Null|NaN)$/.test(matcher))
		)
			findings.push(`${rel}: тест-заглушка ${n.getText()}`);
	}
}

for (const f of findings) console.error(f);
console.log(
	`check-test-discovery: ${onDisk.length} файлів на диску, ${collected.size} зібрано раннерами, знахідок ${findings.length}`
);
process.exit(findings.length ? 1 : 0);
