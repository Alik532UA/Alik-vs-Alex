import prettier from 'eslint-config-prettier';
import path from 'node:path';
import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	{
		ignores: ['build/**', '.svelte-kit/**', 'docs/**', 'static/**', 'node_modules/**']
	},
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node
			}
		},
		rules: {
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.cjs'],
		rules: {
			'@typescript-eslint/no-require-imports': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.ts'],
		languageOptions: {
			parserOptions: {
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		rules: {
			'svelte/no-navigation-without-resolve': 'off',
			'svelte/no-at-html-tags': 'off',
			'svelte/prefer-svelte-reactivity': 'off',
			'svelte/require-each-key': 'off',
			'svelte/no-inspect': 'error',
			'svelte/valid-compile': 'error',
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{ argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }
			]
		}
	},
	{
		files: ['src/**/*.{ts,js,svelte}'],
		ignores: ['src/**/*.{test,spec}.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: 'svelte/store',
							message: 'Use Svelte 5 Runes instead of svelte/store (SVELTE-CORE § 1.1).'
						},
						{
							name: '$app/stores',
							message: 'Use $app/state instead of $app/stores (SVELTE-CORE § 1.8).'
						}
					]
				}
			],
			'no-restricted-globals': [
				'error',
				{ name: 'localStorage', message: 'Use $lib/services/storage.ts.' },
				{ name: 'sessionStorage', message: 'Use $lib/services/storage.ts.' }
			],
			'no-restricted-properties': [
				'error',
				{ object: 'window', property: 'localStorage', message: 'Use the storage facade.' },
				{ object: 'window', property: 'sessionStorage', message: 'Use the storage facade.' },
				{ object: 'globalThis', property: 'localStorage', message: 'Use the storage facade.' },
				{ object: 'globalThis', property: 'sessionStorage', message: 'Use the storage facade.' }
			]
		}
	},
	{
		files: ['src/lib/services/storage.ts'],
		rules: {
			'no-restricted-globals': 'off',
			'no-restricted-properties': 'off'
		}
	}
);
