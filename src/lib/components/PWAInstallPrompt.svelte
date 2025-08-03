<script lang="ts">
	import { onMount } from 'svelte';
	import { Download, X } from 'lucide-svelte';

	interface BeforeInstallPromptEvent extends Event {
		prompt(): Promise<void>;
		userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
	}

	let deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
	let showInstallPrompt = $state(false);
	let isStandalone = $state(false);

	onMount(() => {
		// Check if app is already installed (running in standalone mode)
		isStandalone = window.matchMedia('(display-mode: standalone)').matches;

		// Listen for the beforeinstallprompt event
		window.addEventListener('beforeinstallprompt', (e) => {
			// Prevent the mini-infobar from appearing on mobile
			e.preventDefault();
			// Stash the event so it can be triggered later
			deferredPrompt = e as BeforeInstallPromptEvent;
			// Show install button if not already in standalone mode
			if (!isStandalone) {
				showInstallPrompt = true;
			}
		});

		// Listen for successful installation
		window.addEventListener('appinstalled', () => {
			showInstallPrompt = false;
			deferredPrompt = null;
			console.log('💕 PWA was installed successfully!');
		});
	});

	async function handleInstall() {
		if (!deferredPrompt) return;

		// Show the install prompt
		deferredPrompt.prompt();

		// Wait for the user to respond to the prompt
		const { outcome } = await deferredPrompt.userChoice;

		if (outcome === 'accepted') {
			console.log('💕 User accepted the install prompt');
		} else {
			console.log('💔 User dismissed the install prompt');
		}

		// Clear the deferredPrompt for next time
		deferredPrompt = null;
		showInstallPrompt = false;
	}

	function dismissPrompt() {
		showInstallPrompt = false;
		// Store dismissal in localStorage to avoid showing again too soon
		localStorage.setItem('pwa-install-dismissed', Date.now().toString());
	}
</script>

{#if showInstallPrompt && !isStandalone}
	<div class="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-sm">
		<div class="rounded-lg border border-pink-200 bg-white p-4 shadow-lg">
			<div class="relative">
				<div class="">
					<h3 class="mb-1 font-semibold text-gray-800">Install WE App 💕</h3>
					<p class="mb-3 text-sm text-gray-600">
						Install our romantic todo app for a better experience!
					</p>
					<div class="flex gap-2 justify-end">
						<button
							onclick={dismissPrompt}
							class="px-3 py-2 text-sm text-gray-500 transition-colors hover:text-gray-700"
						>
							Maybe later
						</button>
						<button
							onclick={handleInstall}
							class="flex items-center gap-2 rounded-md bg-pink-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-pink-600"
						>
							<Download class="h-4 w-4" />
							Install
						</button>
						
					</div>
				</div>
				<button onclick={dismissPrompt} class="absolute top-0 right-0 p-1 text-gray-400 hover:text-gray-600">
					<X class="h-4 w-4" />
				</button>
			</div>
		</div>
	</div>
{/if}
