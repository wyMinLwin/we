<script lang="ts">
	import { Heart, Wifi, WifiOff } from 'lucide-svelte';

	let isOnline = true;

	if (typeof window !== 'undefined') {
		isOnline = navigator.onLine;

		window.addEventListener('online', () => {
			isOnline = true;
		});

		window.addEventListener('offline', () => {
			isOnline = false;
		});
	}
</script>

<svelte:head>
	<title>Offline - WE</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center p-4">
	<div class="w-full max-w-md text-center">
		<div class="mb-8">
			{#if isOnline}
				<Wifi class="mx-auto mb-4 h-24 w-24 text-pink-400" />
				<h1 class="mb-2 text-3xl font-bold text-gray-800">Back Online! 💕</h1>
				<p class="mb-6 text-gray-600">
					Great! You're back online. You can now sync your romantic todos with your love.
				</p>
				<a
					href="/"
					class="inline-flex items-center gap-2 rounded-lg bg-pink-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-pink-600"
				>
					<Heart class="h-5 w-5" />
					Return to Todos
				</a>
			{:else}
				<WifiOff class="mx-auto mb-4 h-24 w-24 text-gray-400" />
				<h1 class="mb-2 text-3xl font-bold text-gray-800">You're Offline</h1>
				<p class="mb-6 text-gray-600">
					Don't worry, your love doesn't need an internet connection! You can still view your cached
					todos while offline.
				</p>
				<div class="space-y-3">
					<a
						href="/"
						class="block rounded-lg bg-pink-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-pink-600"
					>
						View Cached Todos
					</a>
					<button
						onclick={() => window.location.reload()}
						class="block w-full rounded-lg bg-gray-200 px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-300"
					>
						Try Again
					</button>
				</div>
			{/if}
		</div>

		<div class="text-sm text-gray-500">💕 Love works offline too</div>
	</div>
</div>
