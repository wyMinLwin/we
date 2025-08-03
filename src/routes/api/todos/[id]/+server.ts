import { json } from '@sveltejs/kit';
import { todoOperations } from '$lib/database.js';

export async function PATCH({ params, request }: { params: { id: string }; request: Request }) {
	try {
		const body = await request.json();
		const todoId = parseInt(params.id);

		if (!body.userId) {
			return json({ error: 'User ID is required' }, { status: 400 });
		}

		// Check if this is a toggle request or an edit request
		if (body.title !== undefined || body.description !== undefined || body.priority !== undefined) {
			// This is an edit request
			const { title, description, priority } = body;

			if (!title?.trim()) {
				return json({ error: 'Title is required' }, { status: 400 });
			}

			const result = await todoOperations.updateTodo(todoId, {
				title: title.trim(),
				description: description?.trim() || null,
				priority: priority || 'medium'
			});

			if (!result || result.changes === 0) {
				return json({ error: 'Todo not found or access denied' }, { status: 404 });
			}

			return json({
				success: true,
				message: '💖 Goal updated with love!'
			});
		} else {
			// This is a toggle request
			const { userId } = body;

			const result = await todoOperations.toggleTodo(todoId, userId);

			if (!result || result.changes === 0) {
				return json({ error: 'Todo not found or access denied' }, { status: 404 });
			}

			return json({
				success: true,
				message: '💖 Todo status updated with love!'
			});
		}
	} catch (error) {
		console.error('Error updating todo:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
}

export async function DELETE({ params, request }: { params: { id: string }; request: Request }) {
	try {
		const { userId } = await request.json();
		const todoId = parseInt(params.id);

		if (!userId) {
			return json({ error: 'User ID is required' }, { status: 400 });
		}

		const result = await todoOperations.deleteTodo(todoId);

		if (!result || result.changes === 0) {
			return json({ error: 'Todo not found or access denied' }, { status: 404 });
		}

		return json({
			success: true,
			message: '💔 Todo deleted (but our love remains eternal!)'
		});
	} catch (error) {
		console.error('Error deleting todo:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
}
