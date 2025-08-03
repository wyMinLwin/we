import { json } from '@sveltejs/kit';
import { todoOperations } from '$lib/database.js';

export async function GET() {
	try {
		const todos = await todoOperations.getTodos();
		return json({ todos });
	} catch (error) {
		console.error('Error fetching todos:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
}

export async function POST({ request }: { request: Request }) {
	try {
		const { title, description, userId, priority } = await request.json();

		if (!title || !userId) {
			return json({ error: 'Title and user ID are required' }, { status: 400 });
		}

		const result = await todoOperations.createTodo(
			title,
			description || '',
			userId,
			priority || 'medium'
		);

		return json({
			success: true,
			id: Number(result.lastInsertRowid),
			message: '💖 Shared todo created with love!'
		});
	} catch (error) {
		console.error('Error creating todo:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
}
