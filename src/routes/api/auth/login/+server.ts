import { json } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { userOperations } from '$lib/database.js';

interface UserWithPasswordHash {
	id: number;
	username: string;
	password_hash: string;
	display_name: string;
	avatar_color: string;
	created_at: string;
}

export async function POST({ request }: { request: Request }) {
	try {
		const { username, password } = await request.json();

		if (!username || !password) {
			return json({ error: 'Username and password are required' }, { status: 400 });
		}

		const user = (await userOperations.findByUsername(username)) as UserWithPasswordHash | null;

		if (!user) {
			return json({ error: 'Invalid credentials' }, { status: 401 });
		}

		const validPassword = await bcrypt.compare(password, user.password_hash);

		if (!validPassword) {
			return json({ error: 'Invalid credentials' }, { status: 401 });
		}

		// Don't send password hash to client
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { password_hash, ...userWithoutPassword } = user;

		return json({
			user: userWithoutPassword,
			message: '💕 Welcome back, my love!'
		});
	} catch (error) {
		console.error('Login error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
}
