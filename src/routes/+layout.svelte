<script lang="ts">
	import { onMount } from 'svelte';
	import { initializeAuth, user, logout } from '$lib/auth.js';
	import { LogOut } from 'lucide-svelte';
	import PWAInstallPrompt from '$lib/components/PWAInstallPrompt.svelte';
	import '../app.css';

	let { children } = $props();

	onMount(() => {
		initializeAuth();
	});
</script>

<div class="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-red-50">
	{#if $user}
		<header
			class="sticky top-0 z-50 border-b border-pink-200 bg-white/80 shadow-lg backdrop-blur-sm"
		>
			<div class="container mx-auto flex items-center justify-between px-4 py-4">
				<div class="flex items-center gap-3">
					<img src="/logo.svg" alt="WE Logo" class="h-10 w-10" />
					<div>
						<h1
							class="bg-gradient-to-r from-pink-600 to-red-600 bg-clip-text text-2xl font-bold text-transparent"
						>
							Love Goals
						</h1>
						<p class="text-sm text-pink-600">Together Forever 💕</p>
					</div>
				</div>

				<div class="flex items-center gap-4">
					<!-- <div class="flex items-center gap-2">
						<div
							class="flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium text-white"
							style="background-color: {$user.avatar_color}"
						>
							{$user.display_name.charAt(0)}
						</div>
						<span class="text-sm font-medium text-gray-700">{$user.display_name}</span>
					</div> -->

					<button
						onclick={logout}
						class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 transition-colors hover:bg-pink-50 hover:text-pink-600"
					>
						<LogOut class="h-4 w-4" />
						Sign Out
					</button>
				</div>
			</div>
		</header>
	{/if}

	<main class="flex-1">
		{@render children()}
	</main>

	{#if $user}
		<footer class="mt-12 border-t border-pink-200 bg-white/60 py-6 backdrop-blur-sm">
			<div class="mx-auto max-w-4xl px-4 text-center">
				<p class="text-sm text-pink-600">Made with 💖 for love that lasts forever</p>
			</div>
		</footer>
	{/if}

	<!-- PWA Install Prompt -->
	<PWAInstallPrompt />
</div>
