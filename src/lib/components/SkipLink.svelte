<script lang="ts">
	import { getTranslation } from '$lib/i18n/game';
	import { game } from '$lib/game/state.svelte';

	const t = $derived(getTranslation(game.locale));
</script>

<!-- Every screen root is <main id="main-content" tabindex="-1"> -->
<a
	href="#main-content"
	class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-amber-500 focus:text-slate-950 focus:font-bold focus:text-sm focus:outline-2 focus:outline-offset-2 focus:outline-white"
>
	{t.skipToContent}
</a>
