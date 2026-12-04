const PROJECT_PREFIX = 'alikvsalex_';
const ENV = import.meta.env.VITE_ENV ?? (import.meta.env.DEV ? 'dev' : 'prod');

export function getStoragePrefix(env: string): string {
	return env === 'prod' ? PROJECT_PREFIX : `${PROJECT_PREFIX.slice(0, -1)}-${env}_`;
}

export const STORAGE_PREFIX = getStoragePrefix(ENV);
