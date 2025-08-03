<script lang="ts">
	import { onMount } from 'svelte';
	import { user } from '$lib/auth.js';
	import { goto } from '$app/navigation';
	import { Heart, Star, Clock, Zap, ArrowLeft, Check } from 'lucide-svelte';
	import type { SharedTodo } from '$lib/types.js';

	let completedGoals = $state<SharedTodo[]>([]);
	let loading = $state(false);
	let error = $state('');

	onMount(() => {
		if (!$user) {
			goto('/login');
			return;
		}
		loadCompletedGoals();
	});

	async function loadCompletedGoals() {
		if (!$user) return;

		loading = true;
		try {
			const response = await fetch(`/api/todos`);
			const data = await response.json();

			if (response.ok) {
				// Filter only completed goals and sort by completion date (newest first)
				completedGoals = (data.todos || [])
					.filter((goal: SharedTodo) => goal.completed)
					.sort(
						(a: SharedTodo, b: SharedTodo) =>
							new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime()
					);
			} else {
				error = data.error || 'Failed to load completed goals';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Load completed goals error:', err);
		} finally {
			loading = false;
		}
	}

	function formatCompletedDate(dateString: string) {
		const date = new Date(dateString);
		const now = new Date();
		const diffTime = Math.abs(now.getTime() - date.getTime());
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

		if (diffDays === 1) return 'Yesterday';
		if (diffDays <= 7) return `${diffDays} days ago`;
		return date.toLocaleDateString();
	}
</script>

<svelte:head>
	<title>Completed Goals - WE</title>
</svelte:head>

<div
	class="min-h-screen bg-gradient-to-br from-yellow-200 via-pink-200 to-blue-200 p-4 sm:p-6 lg:p-8"
>
	<!-- Header -->
	<div class="mb-6 text-center sm:mb-8">
		<div class="mb-4 flex items-center justify-center gap-4">
			<a href="/" class="neo-button bg-white p-3" title="Back to main page">
				<ArrowLeft class="h-6 w-6 text-black" />
			</a>
			<h1
				class="text-3xl leading-tight font-black tracking-wide text-black uppercase sm:text-4xl md:text-5xl lg:text-6xl"
			>
				COMPLETED GOALS
			</h1>
		</div>
		<p class="text-lg font-bold text-black sm:text-xl md:text-2xl">
			🎉 CELEBRATING OUR ACHIEVEMENTS TOGETHER! 🎉
		</p>
	</div>

	{#if error}
		<div class="neo-card mb-6 bg-red-300 p-4 sm:mb-8 sm:p-6">
			<p class="text-lg font-bold text-black sm:text-xl">{error}</p>
		</div>
	{/if}

	{#if loading}
		<div class="neo-card bg-white p-8 text-center">
			<div
				class="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-black border-t-pink-500"
			></div>
			<p class="text-xl font-bold text-black">LOADING OUR VICTORIES...</p>
		</div>
	{:else}
		<!-- Completed Goals List -->
		<div class="neo-card bg-white p-4 sm:p-6 lg:p-8">
			<h2
				class="mb-4 flex flex-wrap items-center gap-3 text-xl font-black text-black uppercase sm:mb-6 sm:gap-4 sm:text-2xl lg:text-3xl"
			>
				<div class="neo-card bg-green-400 p-2 sm:p-3">
					<Check class="h-6 w-6 text-black sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
				</div>
				<span class="flex-1 break-words">ALL COMPLETED GOALS</span>
				<div class="neo-card bg-green-400 px-3 py-2 sm:px-4">
					<span class="text-lg font-black text-black sm:text-xl">{completedGoals.length}</span>
				</div>
			</h2>

			{#if completedGoals.length > 0}
				<div class="space-y-3 sm:space-y-4">
					{#each completedGoals as goal (goal.id)}
						<div class="neo-goal-card bg-gradient-to-r from-green-100 to-green-200 p-4 sm:p-6">
							<div class="flex items-start gap-3 sm:gap-4">
								<!-- Completed checkmark -->
								<div
									class="neo-button mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center bg-green-400 sm:h-9 sm:w-9"
								>
									<Check class="h-4 w-4 text-black sm:h-5 sm:w-5" />
								</div>

								<div class="min-w-0 flex-1">
									<h3 class="text-lg font-bold break-words text-gray-700 line-through sm:text-xl">
										{goal.title}
									</h3>
									{#if goal.description}
										<p class="mt-2 text-base font-medium break-words text-gray-600 sm:text-lg">
											{goal.description}
										</p>
									{/if}
									<div class="mt-3 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-4">
										{#if goal.priority === 'high'}
											<div class="neo-card bg-red-400 p-1.5 sm:p-2">
												<Zap class="h-4 w-4 text-black sm:h-5 sm:w-5" />
											</div>
										{:else if goal.priority === 'low'}
											<div class="neo-card bg-green-400 p-1.5 sm:p-2">
												<Star class="h-4 w-4 text-black sm:h-5 sm:w-5" />
											</div>
										{:else}
											<div class="neo-card bg-yellow-400 p-1.5 sm:p-2">
												<Clock class="h-4 w-4 text-black sm:h-5 sm:w-5" />
											</div>
										{/if}
										<span class="text-sm font-bold text-gray-700 uppercase sm:text-base lg:text-lg">
											{goal.priority} PRIORITY
										</span>
										<span class="text-sm font-medium text-gray-700 sm:text-base lg:text-lg">
											• BY {goal.created_by_name}
										</span>
										{#if goal.completed_by_name}
											<div class="neo-card bg-green-400 px-2 py-1 sm:px-3">
												<span class="text-xs font-bold text-black sm:text-sm">
													✅ BY {goal.completed_by_name}
												</span>
											</div>
										{/if}
										{#if goal.completed_at}
											<div class="neo-card bg-blue-300 px-2 py-1 sm:px-3">
												<span class="text-xs font-bold text-black sm:text-sm">
													🗓️ {formatCompletedDate(goal.completed_at)}
												</span>
											</div>
										{/if}
									</div>
								</div>
							</div>
						</div>
					{/each}
				</div>
			{:else}
				<div class="neo-card bg-yellow-300 p-6 text-center sm:p-8">
					<Heart class="mx-auto mb-4 h-12 w-12 text-red-300 sm:h-16 sm:w-16" />
					<p class="text-lg font-bold text-black sm:text-xl">NO COMPLETED GOALS YET</p>
					<p class="text-base font-medium text-black sm:text-lg">
						START ACHIEVING YOUR DREAMS TOGETHER! 💖
					</p>
					<a
						href="/"
						class="neo-button-pink mt-4 inline-flex items-center gap-2 p-4 text-base sm:text-lg"
					>
						<ArrowLeft class="h-5 w-5" />
						BACK TO GOALS
					</a>
				</div>
			{/if}
		</div>
	{/if}
</div>
