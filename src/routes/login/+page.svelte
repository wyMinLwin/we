<script lang="ts">
	import { user, setUser } from '$lib/auth.js';
	import { ArrowRight } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	let username = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');

	onMount(() => {
		// If user is already logged in, redirect to main app
		if ($user) {
			goto('/');
		}
	});

	async function handleLogin() {
		if (!username || !password) {
			error = 'Please enter both username and password 💔';
			return;
		}

		loading = true;
		error = '';

		try {
			const response = await fetch('/api/auth/login', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ username, password })
			});

			const data = await response.json();

			if (response.ok) {
				setUser(data.user);
				goto('/');
			} else {
				error = data.error || 'Login failed 💔';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Login error:', err);
		} finally {
			loading = false;
		}
	}

	function handleKeyPress(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			handleLogin();
		}
	}

	function handleSubmit(event: Event) {
		event.preventDefault();
		handleLogin();
	}
</script>

<svelte:head>
	<title>WE</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-yellow-200 via-pink-200 to-blue-200 p-5 sm:p-3">
	<div class="flex min-h-screen items-center justify-center">
		<div class="w-full max-w-lg space-y-5">
			<!-- Header -->
			<div class="text-center">
				<div class="mb-6 flex justify-center">
					<div class="neo-card p-5">
						<img src="/logo.svg" alt="WE Logo" class="h-16 w-16" />
					</div>
				</div>
				<h1 class="mb-4 text-6xl font-black tracking-wide text-black uppercase">LOVE GOALS</h1>
				<p class="mb-6 text-xl font-bold text-black">WHERE HEARTS ACHIEVE DREAMS TOGETHER</p>
				<!-- <div class="neo-card bg-yellow-300 p-6">
					<p class="mb-4 text-lg font-black uppercase text-black">DEMO ACCOUNTS:</p>
					<div class="space-y-2 text-base font-bold text-black">
						<div class="neo-card bg-white p-2">👤 sweetheart1 / love123</div>
						<div class="neo-card bg-white p-2">👤 darling2 / heart456</div>
					</div>
				</div> -->
			</div>

			<!-- Login Form -->
			<div class="neo-card bg-white p-8">
				<form onsubmit={handleSubmit} class="space-y-8">
					<div>
						<label for="username" class="mb-3 block text-lg font-black text-black uppercase">
							USERNAME
						</label>
						<div class="relative">
							<!-- <User class="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 transform text-black" /> -->
							<input
								id="username"
								type="text"
								bind:value={username}
								onkeypress={handleKeyPress}
								class="neo-input w-full pl-14 text-lg font-bold placeholder-gray-600"
								placeholder="Enter your username..."
								required
							/>
						</div>
					</div>

					<div>
						<label for="password" class="mb-3 block text-lg font-black text-black uppercase">
							PASSWORD
						</label>
						<div class="relative">
							<!-- <Lock class="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 transform text-black" /> -->
							<input
								id="password"
								type="password"
								bind:value={password}
								onkeypress={handleKeyPress}
								class="neo-input w-full pl-14 text-lg font-bold placeholder-gray-600"
								placeholder="Enter your password..."
								required
							/>
						</div>
					</div>

					{#if error}
						<p class="text-center text-lg font-semibold text-red-500">{error}</p>
					{/if}

					<button
						type="submit"
						disabled={loading}
						class="neo-button-pink flex w-full items-center justify-center gap-3 p-6 text-xl disabled:cursor-not-allowed disabled:opacity-50"
					>
						{#if loading}
							<div
								class="h-6 w-6 animate-spin rounded-full border-4 border-black border-t-white"
							></div>
							SIGNING IN...
						{:else}
							ENTER WITH LOVE
							<ArrowRight class="h-6 w-6" />
						{/if}
					</button>
				</form>

				<div class="mt-8 text-center">
					<p class="text-lg font-bold text-black">
						MADE WITH 💖 FOR COUPLES WHO ACHIEVE GOALS TOGETHER
					</p>
				</div>
			</div>
		</div>
	</div>
</div>
