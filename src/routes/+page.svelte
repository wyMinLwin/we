<script lang="ts">
	import { onMount } from 'svelte';
	import { user } from '$lib/auth.js';
	import { goto } from '$app/navigation';
	import {
		Plus,
		Check,
		X,
		Heart,
		Users,
		Star,
		Clock,
		Zap,
		Edit,
		Trash2,
		CheckSquare,
		Square
	} from 'lucide-svelte';
	import type { SharedTodo } from '$lib/types.js';

	let goals = $state<SharedTodo[]>([]);
	let recentlyCompleted = $state<SharedTodo[]>([]);
	let allCompletedCount = $state(0); // Track total completed goals for stats
	let newGoalTitle = $state('');
	let newGoalDescription = $state('');
	let newGoalPriority = $state<'low' | 'medium' | 'high'>('medium');
	let loading = $state(false);
	let error = $state('');

	// Multi-select state
	let selectedGoals = $state(new Set<number>());
	let isMultiSelectMode = $state(false);
	let bulkDeleteLoading = $state(false);

	// Edit mode state
	let editingGoal = $state<number | null>(null);
	let editTitle = $state('');
	let editDescription = $state('');
	let editPriority = $state<'low' | 'medium' | 'high'>('medium');
	let editLoading = $state(false);

	onMount(() => {
		if (!$user) {
			goto('/login');
			return;
		}
		loadGoals();
	});

	async function loadGoals() {
		if (!$user) return;

		try {
			const response = await fetch(`/api/todos`);
			const data = await response.json();

			if (response.ok) {
				const allGoals = data.todos || [];

				// Filter incomplete goals for main view
				goals = allGoals.filter((goal: SharedTodo) => !goal.completed);

				// Count all completed goals for stats
				allCompletedCount = allGoals.filter((goal: SharedTodo) => goal.completed).length;

				// Filter recently completed goals (within 1 week)
				const oneWeekAgo = $state(new Date());
				oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

				recentlyCompleted = allGoals
					.filter((goal: SharedTodo) => goal.completed && goal.completed_at)
					.filter((goal: SharedTodo) => new Date(goal.completed_at!) > oneWeekAgo)
					.sort(
						(a: SharedTodo, b: SharedTodo) =>
							new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime()
					);
			} else {
				error = data.error || 'Failed to load goals';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Load goals error:', err);
		}
	}

	// Computed stats for all goals (active and completed)
	let activeGoals = $derived(goals); // goals are already filtered to be active only
	let totalGoalsCount = $derived(activeGoals.length + allCompletedCount);
	let completedGoalsCount = $derived(allCompletedCount);

	async function createGoal() {
		if (!newGoalTitle.trim() || !$user) return;

		loading = true;
		error = '';

		try {
			const response = await fetch('/api/todos', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					title: newGoalTitle.trim(),
					description: newGoalDescription.trim(),
					priority: newGoalPriority,
					userId: $user.id
				})
			});

			const data = await response.json();

			if (response.ok) {
				newGoalTitle = '';
				newGoalDescription = '';
				newGoalPriority = 'medium';
				await loadGoals();
			} else {
				error = data.error || 'Failed to create goal';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Create goal error:', err);
		} finally {
			loading = false;
		}
	}

	function handleSubmit(event: Event) {
		event.preventDefault();
		createGoal();
	}

	async function toggleGoal(goalId: number) {
		if (!$user) return;

		try {
			const response = await fetch(`/api/todos/${goalId}`, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					userId: $user.id
				})
			});

			if (response.ok) {
				await loadGoals();
			} else {
				const data = await response.json();
				error = data.error || 'Failed to update goal';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Toggle goal error:', err);
		}
	}

	async function deleteGoal(goalId: number) {
		if (!$user) return;

		try {
			const response = await fetch(`/api/todos/${goalId}`, {
				method: 'DELETE',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					userId: $user.id
				})
			});

			if (response.ok) {
				await loadGoals();
			} else {
				const data = await response.json();
				error = data.error || 'Failed to delete goal';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Delete goal error:', err);
		}
	}

	// Multi-select functions
	function toggleMultiSelectMode() {
		isMultiSelectMode = !isMultiSelectMode;
		if (!isMultiSelectMode) {
			selectedGoals.clear();
			selectedGoals = selectedGoals; // Trigger reactivity
		}
	}

	function toggleGoalSelection(goalId: number) {
		if (selectedGoals.has(goalId)) {
			selectedGoals.delete(goalId);
		} else {
			selectedGoals.add(goalId);
		}
		selectedGoals = selectedGoals; // Trigger reactivity
	}

	function selectAllGoals() {
		goals.forEach((goal) => selectedGoals.add(goal.id));
		selectedGoals = selectedGoals; // Trigger reactivity
	}

	function deselectAllGoals() {
		selectedGoals.clear();
		selectedGoals = selectedGoals; // Trigger reactivity
	}

	async function bulkDeleteGoals() {
		if (!$user || selectedGoals.size === 0) return;

		if (
			!confirm(
				`Are you sure you want to delete ${selectedGoals.size} goals? This cannot be undone! 💔`
			)
		) {
			return;
		}

		bulkDeleteLoading = true;
		error = '';

		try {
			const deletePromises = Array.from(selectedGoals).map((goalId) =>
				fetch(`/api/todos/${goalId}`, {
					method: 'DELETE',
					headers: {
						'Content-Type': 'application/json'
					},
					body: JSON.stringify({
						userId: $user.id
					})
				})
			);

			const responses = await Promise.all(deletePromises);
			const failedDeletes = responses.filter((response) => !response.ok);

			if (failedDeletes.length > 0) {
				error = `Failed to delete ${failedDeletes.length} goals`;
			}

			selectedGoals.clear();
			selectedGoals = selectedGoals;
			isMultiSelectMode = false;
			await loadGoals();
		} catch (err) {
			error = 'Network error during bulk delete. Please try again 💔';
			console.error('Bulk delete error:', err);
		} finally {
			bulkDeleteLoading = false;
		}
	}

	// Edit functions
	function startEditGoal(goal: SharedTodo) {
		editingGoal = goal.id;
		editTitle = goal.title;
		editDescription = goal.description || '';
		editPriority = goal.priority;
	}

	function cancelEdit() {
		editingGoal = null;
		editTitle = '';
		editDescription = '';
		editPriority = 'medium';
	}

	async function saveEdit() {
		if (!$user || !editingGoal || !editTitle.trim()) return;

		editLoading = true;
		error = '';

		try {
			const response = await fetch(`/api/todos/${editingGoal}`, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					title: editTitle.trim(),
					description: editDescription.trim(),
					priority: editPriority,
					userId: $user.id
				})
			});

			if (response.ok) {
				cancelEdit();
				await loadGoals();
			} else {
				const data = await response.json();
				error = data.error || 'Failed to update goal';
			}
		} catch (err) {
			error = 'Network error. Please try again 💔';
			console.error('Edit goal error:', err);
		} finally {
			editLoading = false;
		}
	}
</script>

<svelte:head>
	<title>WE</title>
</svelte:head>

<div
	class="min-h-screen bg-gradient-to-br from-yellow-200 via-pink-200 to-blue-200 p-4 sm:p-6 lg:p-8"
>
	<!-- Welcome Header -->
	<div class="mb-6 text-center sm:mb-8">
		<h1
			class="mb-4 text-3xl leading-tight font-black tracking-wide text-black uppercase sm:text-4xl md:text-5xl lg:text-6xl"
		>
			WELCOME BACK, {$user?.display_name}!
		</h1>
		<p class="text-lg font-bold text-black sm:text-xl md:text-2xl">
			LET'S ACHIEVE OUR DREAMS TOGETHER
		</p>
	</div>

	{#if error}
		<div class="neo-card mb-6 bg-red-300 p-4 sm:mb-8 sm:p-6">
			<p class="text-lg font-bold text-black sm:text-xl">{error}</p>
		</div>
	{/if}

	<!-- Create Goal Form -->
	<div class="neo-card mb-6 bg-white p-4 sm:mb-8 sm:p-6 lg:p-8">
		<h2
			class="mb-4 flex items-center gap-3 text-xl font-black text-black uppercase sm:mb-6 sm:gap-4 sm:text-2xl lg:text-3xl"
		>
			<div class="neo-card bg-pink-300 p-2 sm:p-3">
				<Plus class="h-6 w-6 text-black sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
			</div>
			<span class="break-words">ADD NEW SHARED GOAL</span>
		</h2>

		<form onsubmit={handleSubmit} class="space-y-4 sm:space-y-6">
			<div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
				<div>
					<label
						for="title"
						class="mb-2 block text-base font-black text-black uppercase sm:mb-3 sm:text-lg"
						>GOAL TITLE</label
					>
					<input
						id="title"
						type="text"
						bind:value={newGoalTitle}
						placeholder="Together, what do we dream?"
						class="neo-input w-full text-base font-bold placeholder-gray-600 sm:text-lg"
						required
					/>
				</div>

				<div>
					<label
						for="priority"
						class="mb-2 block text-base font-black text-black uppercase sm:mb-3 sm:text-lg"
						>PRIORITY</label
					>
					<select
						id="priority"
						bind:value={newGoalPriority}
						class="neo-input w-full text-base font-bold sm:text-lg"
					>
						<option value="low">💚 CHILL VIBES</option>
						<option value="medium">💛 LET'S GO</option>
						<option value="high">❤️ URGENT LOVE</option>
					</select>
				</div>
			</div>

			<div>
				<label
					for="description"
					class="mb-2 block text-base font-black text-black uppercase sm:mb-3 sm:text-lg"
					>DESCRIPTION (OPTIONAL)</label
				>
				<textarea
					id="description"
					bind:value={newGoalDescription}
					placeholder="Add some loving details about this shared dream..."
					rows="3"
					class="neo-input w-full text-base font-bold placeholder-gray-600 sm:text-lg"
				></textarea>
			</div>

			<div class="flex justify-end">
				<button
					type="submit"
					disabled={loading || !newGoalTitle.trim()}
					class="neo-button-pink flex w-full items-center justify-center gap-2 p-4 text-base disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:gap-3 sm:p-6 sm:text-lg lg:text-xl"
				>
					{#if loading}
						<div
							class="h-5 w-5 animate-spin rounded-full border-4 border-black border-t-white sm:h-6 sm:w-6"
						></div>
						CREATING...
					{:else}
						<Plus class="h-5 w-5 sm:h-6 sm:w-6" />
						CREATE WITH LOVE
					{/if}
				</button>
			</div>
		</form>
	</div>

	<!-- Our Active Goals -->
	<div class="neo-card bg-white p-4 sm:p-6 lg:p-8">
		<!-- Update stats title to show active goals -->
		<h2
			class="mb-4 flex flex-wrap items-center gap-3 text-xl font-black text-black uppercase sm:mb-6 sm:gap-4 sm:text-2xl lg:text-3xl"
		>
			<div class="neo-card bg-red-300 p-2 sm:p-3">
				<Users class="h-6 w-6 text-black sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
			</div>
			<span class="flex-1 break-words">OUR ACTIVE GOALS</span>
			<div class="neo-card bg-red-300 px-3 py-2 sm:px-4">
				<span class="text-lg font-black text-black sm:text-xl">{activeGoals.length}</span>
			</div>
		</h2>

		<!-- View Completed Goals Link -->
		<div class="mb-4 sm:mb-6">
			<a
				href="/completed"
				class="neo-button inline-flex items-center gap-2 bg-green-400 p-2 text-sm sm:p-3 sm:text-base"
			>
				<Check class="h-4 w-4 sm:h-5 sm:w-5" />
				VIEW ALL COMPLETED GOALS
			</a>
		</div>

		<!-- Multi-select controls -->
		{#if activeGoals.length > 0}
			<div class="mb-4 flex flex-wrap items-center gap-2 sm:mb-6 sm:gap-4">
				<button
					onclick={toggleMultiSelectMode}
					class="neo-button flex items-center gap-2 p-2 text-sm sm:p-3 sm:text-base {isMultiSelectMode
						? 'bg-yellow-400'
						: 'bg-white'}"
				>
					{#if isMultiSelectMode}
						<CheckSquare class="h-4 w-4 sm:h-5 sm:w-5" />
						EXIT MULTI-SELECT
					{:else}
						<Square class="h-4 w-4 sm:h-5 sm:w-5" />
						MULTI-SELECT
					{/if}
				</button>

				{#if isMultiSelectMode}
					<button
						onclick={selectAllGoals}
						class="neo-button flex items-center gap-2 bg-blue-300 p-2 text-sm sm:p-3 sm:text-base"
					>
						SELECT ALL
					</button>
					<button
						onclick={deselectAllGoals}
						class="neo-button flex items-center gap-2 bg-gray-300 p-2 text-sm sm:p-3 sm:text-base"
					>
						DESELECT ALL
					</button>
					{#if selectedGoals.size > 0}
						<button
							onclick={bulkDeleteGoals}
							disabled={bulkDeleteLoading}
							class="neo-button-red flex items-center gap-2 p-2 text-sm disabled:opacity-50 sm:p-3 sm:text-base"
						>
							{#if bulkDeleteLoading}
								<div
									class="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-white"
								></div>
								DELETING...
							{:else}
								<Trash2 class="h-4 w-4 sm:h-5 sm:w-5" />
								DELETE {selectedGoals.size} GOALS
							{/if}
						</button>
					{/if}
				{/if}
			</div>
		{/if}

		<div class="space-y-3 sm:space-y-4">
			{#each activeGoals as goal (goal.id)}
				<div
					class="neo-goal-card p-4 sm:p-6 {isMultiSelectMode && selectedGoals.has(goal.id)
						? 'ring-4 ring-pink-500'
						: ''}"
				>
					{#if editingGoal === goal.id}
						<!-- Edit Mode -->
						<div class="space-y-4">
							<div class="mb-4 flex items-center gap-3">
								<div class="neo-card bg-yellow-400 p-2">
									<Edit class="h-5 w-5 text-black" />
								</div>
								<h3 class="text-lg font-bold text-black sm:text-xl">EDITING GOAL</h3>
							</div>

							<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
								<div>
									<label for="edit-title" class="mb-2 block text-sm font-black text-black uppercase"
										>TITLE</label
									>
									<input
										id="edit-title"
										type="text"
										bind:value={editTitle}
										class="neo-input w-full text-base font-bold"
										required
									/>
								</div>
								<div>
									<label
										for="edit-priority"
										class="mb-2 block text-sm font-black text-black uppercase">PRIORITY</label
									>
									<select
										id="edit-priority"
										bind:value={editPriority}
										class="neo-input w-full text-base font-bold"
									>
										<option value="low">💚 CHILL VIBES</option>
										<option value="medium">💛 LET'S GO</option>
										<option value="high">❤️ URGENT LOVE</option>
									</select>
								</div>
							</div>

							<div>
								<label
									for="edit-description"
									class="mb-2 block text-sm font-black text-black uppercase">DESCRIPTION</label
								>
								<textarea
									id="edit-description"
									bind:value={editDescription}
									rows="2"
									class="neo-input w-full text-base font-bold"
									placeholder="Add loving details..."
								></textarea>
							</div>

							<div class="flex flex-wrap gap-2 sm:gap-3">
								<button
									onclick={saveEdit}
									disabled={editLoading || !editTitle.trim()}
									class="neo-button flex items-center gap-2 bg-green-400 p-2 text-sm disabled:opacity-50 sm:p-3 sm:text-base"
								>
									{#if editLoading}
										<div
											class="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-white"
										></div>
										SAVING...
									{:else}
										<Check class="h-4 w-4" />
										SAVE CHANGES
									{/if}
								</button>
								<button
									onclick={cancelEdit}
									class="neo-button flex items-center gap-2 bg-gray-300 p-2 text-sm sm:p-3 sm:text-base"
								>
									<X class="h-4 w-4" />
									CANCEL
								</button>
							</div>
						</div>
					{:else}
						<!-- Normal Display Mode -->
						<div class="flex items-start gap-3 sm:gap-4">
							{#if isMultiSelectMode}
								<!-- Multi-select checkbox -->
								<button
									onclick={() => toggleGoalSelection(goal.id)}
									class="neo-button mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center sm:h-9 sm:w-9 {selectedGoals.has(
										goal.id
									)
										? 'bg-pink-400'
										: 'bg-white'}"
									title="Select for bulk actions"
								>
									{#if selectedGoals.has(goal.id)}
										<CheckSquare class="h-4 w-4 text-black sm:h-5 sm:w-5" />
									{:else}
										<Square class="h-4 w-4 text-black sm:h-5 sm:w-5" />
									{/if}
								</button>
							{/if}

							<div class="min-w-0 flex-1">
								<h3 class="text-lg font-bold break-words text-black sm:text-xl">
									{goal.title}
								</h3>
								{#if goal.description}
									<p class="mt-2 text-base font-medium break-words text-gray-800 sm:text-lg">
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
									<span class="text-sm font-bold text-black uppercase sm:text-base lg:text-lg"
										>{goal.priority} PRIORITY</span
									>
									<span class="text-sm font-medium text-black sm:text-base lg:text-lg"
										>• BY {goal.created_by_name}</span
									>
								</div>
							</div>

							{#if !isMultiSelectMode}
								<!-- Complete, Edit and Delete buttons -->
								<div class="flex flex-shrink-0 flex-col gap-2">
									<!-- Complete toggle button -->
									<button
										onclick={() => toggleGoal(goal.id)}
										class="neo-button flex items-center justify-center bg-green-400 p-2 sm:p-3"
										title={goal.completed ? 'Mark as incomplete' : 'Mark as complete'}
									>
										{#if goal.completed}
											<X class="h-4 w-4 text-black sm:h-5 sm:w-5" />
										{:else}
											<Check class="h-4 w-4 text-black sm:h-5 sm:w-5" />
										{/if}
									</button>
									<button
										onclick={() => startEditGoal(goal)}
										class="neo-button flex items-center justify-center bg-amber-50 p-2 sm:p-3"
										title="Edit Goal"
									>
										<Edit class="h-4 w-4 sm:h-5 sm:w-5" />
									</button>
									<button
										onclick={() => deleteGoal(goal.id)}
										class="neo-button flex items-center justify-center bg-red-500 p-2 sm:p-3"
										title="Delete Goal"
									>
										<Trash2 class="h-4 w-4 sm:h-5 sm:w-5" />
									</button>
								</div>
							{/if}
						</div>
					{/if}
				</div>
			{:else}
				<div class="neo-card bg-yellow-300 p-6 sm:p-8 text-center">
					<Heart class="mx-auto mb-4 h-12 w-12 sm:h-16 sm:w-16 text-red-300" />
					<p class="text-lg sm:text-xl font-bold text-black">NO ACTIVE GOALS</p>
					<p class="text-base sm:text-lg font-medium text-black">
						CREATE YOUR FIRST SHARED DREAM ABOVE! 💖
					</p>
				</div>
			{/each}
		</div>
	</div>

	<!-- Recently Completed Goals -->
	{#if recentlyCompleted.length > 0}
		<div class="neo-card mt-6 bg-green-100 p-4 sm:mt-8 sm:p-6 lg:p-8">
			<h2
				class="mb-4 flex flex-wrap items-center gap-3 text-xl font-black text-black uppercase sm:mb-6 sm:gap-4 sm:text-2xl lg:text-3xl"
			>
				<div class="neo-card bg-green-400 p-2 sm:p-3">
					<Check class="h-6 w-6 text-black sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
				</div>
				<span class="flex-1 break-words">Recently Completed (Past Week) 🎉</span>
				<div class="neo-card bg-green-400 px-3 py-2 sm:px-4">
					<span class="text-lg font-black text-black sm:text-xl">{recentlyCompleted.length}</span>
				</div>
			</h2>

			<div class="space-y-3 sm:space-y-4">
				{#each recentlyCompleted as goal (goal.id)}
					<div class="neo-goal-card bg-green-50 p-4 sm:p-6">
						<div class="flex items-start gap-3 sm:gap-4">
							<!-- <div
								class="neo-button mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center bg-green-400 sm:h-9 sm:w-9"
							>
								<Check class="h-4 w-4 text-black sm:h-5 sm:w-5" />
							</div> -->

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
										<div class="neo-card bg-red-200 p-1.5 sm:p-2">
											<Zap class="h-4 w-4 text-gray-600 sm:h-5 sm:w-5" />
										</div>
									{:else if goal.priority === 'low'}
										<div class="neo-card bg-green-200 p-1.5 sm:p-2">
											<Star class="h-4 w-4 text-gray-600 sm:h-5 sm:w-5" />
										</div>
									{:else}
										<div class="neo-card bg-yellow-200 p-1.5 sm:p-2">
											<Clock class="h-4 w-4 text-gray-600 sm:h-5 sm:w-5" />
										</div>
									{/if}
									<span class="text-sm font-bold text-gray-600 uppercase sm:text-base lg:text-lg"
										>{goal.priority} PRIORITY</span
									>
									<span class="text-sm font-medium text-gray-600 sm:text-base lg:text-lg"
										>• BY {goal.created_by_name}</span
									>
									{#if goal.completed_by_name}
										<div class="neo-card bg-green-300 px-2 py-1 sm:px-3">
											<span class="text-xs font-bold text-gray-700 sm:text-sm"
												>✅ BY {goal.completed_by_name}</span
											>
										</div>
									{/if}
								</div>
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Love Stats -->
	<div class="neo-card neo-love-gradient mt-6 p-4 text-black sm:mt-8 sm:p-6 lg:p-8">
		<h2
			class="mb-4 flex items-center gap-3 text-xl font-black uppercase sm:mb-6 sm:gap-4 sm:text-2xl lg:text-3xl"
		>
			<div class="neo-card bg-white p-2 sm:p-3">
				<Heart class="h-6 w-6 fill-current text-pink-500 sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
			</div>
			<span class="break-words">OUR LOVE PROGRESS</span>
		</h2>
		<div class="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
			<div class="neo-card bg-white p-4 text-center sm:p-6">
				<div class="text-2xl font-black sm:text-3xl lg:text-4xl">
					{completedGoalsCount}
				</div>
				<div class="text-sm font-bold break-words uppercase sm:text-base lg:text-lg">
					GOALS ACHIEVED TOGETHER
				</div>
			</div>
			<div class="neo-card bg-white p-4 text-center sm:p-6">
				<div class="text-2xl font-black sm:text-3xl lg:text-4xl">{totalGoalsCount}</div>
				<div class="text-sm font-bold break-words uppercase sm:text-base lg:text-lg">
					TOTAL GOALS CREATED
				</div>
			</div>
			<div class="neo-card bg-white p-4 text-center sm:p-6">
				<div class="text-2xl font-black sm:text-3xl lg:text-4xl">
					{Math.round((completedGoalsCount / Math.max(totalGoalsCount, 1)) * 100)}%
				</div>
				<div class="text-sm font-bold break-words uppercase sm:text-base lg:text-lg">
					LOVE SUCCESS RATE
				</div>
			</div>
		</div>
	</div>

	<!-- The Love Behind Our Dreams -->
	<div class="neo-card mt-6 bg-pink-300 p-4 sm:mt-8 sm:p-6 lg:p-8">
		<h2
			class="mb-3 text-lg font-black break-words text-black uppercase sm:mb-4 sm:text-xl lg:text-2xl"
		>
			✨ THE LOVE BEHIND OUR DREAMS ✨
		</h2>
		<p class="text-base font-bold break-words text-black sm:text-lg">
			Every goal we set together is a step towards our shared future. Whether it's personal growth
			or shared adventures, we're building something beautiful together! 💕
		</p>
	</div>
</div>
