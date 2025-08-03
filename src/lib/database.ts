import { createClient, type InArgs } from '@libsql/client';
import bcrypt from 'bcryptjs';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';

// Database configuration - Dynamic with environment variables
const isDev = dev;
const databaseUrl =
	env.DATABASE_URL ||
	(isDev ? env.DEV_DATABASE_URL : env.PROD_DATABASE_URL) ||
	(() => {
		console.warn(
			'⚠️ No database URL configured. Please set DATABASE_URL, DEV_DATABASE_URL, or PROD_DATABASE_URL'
		);
		return '';
	})();

const authToken =
	env.DATABASE_AUTH_TOKEN ||
	(isDev ? env.DEV_DATABASE_AUTH_TOKEN : env.PROD_DATABASE_AUTH_TOKEN) ||
	(() => {
		console.warn(
			'⚠️ No database auth token configured. Please set DATABASE_AUTH_TOKEN, DEV_DATABASE_AUTH_TOKEN, or PROD_DATABASE_AUTH_TOKEN'
		);
		return '';
	})();

// Lazy initialize Turso client
let client: ReturnType<typeof createClient> | null = null;

const getClient = () => {
	if (!client) {
		client = createClient({
			url: databaseUrl,
			authToken: authToken
		});
		console.log(`✅ Connected to Turso database: ${databaseUrl}`);
	}
	return client;
};

// Database query helpers - Turso only
const executeQuery = async (sql: string, params: InArgs = []) => {
	return await getClient().execute(sql, params);
};

const getQuery = async (sql: string, params: InArgs = []) => {
	const result = await getClient().execute(sql, params);
	return result.rows[0] || null;
};

const getAllQuery = async (sql: string, params: InArgs = []) => {
	const result = await getClient().execute(sql, params);
	return result.rows;
};

// Initialize default users if they don't exist
const initializeUsers = async () => {
	try {
		const userCountResult = await getQuery('SELECT COUNT(*) as count FROM users');
		const userCount = (userCountResult as unknown as { count: number })?.count || 0;

		if (userCount === 0) {
			// Get user credentials from environment variables
			const user1Username = env.USER1_USERNAME || 'u1';
			const user1Password = env.USER1_PASSWORD || 'pw';
			const user1DisplayName = env.USER1_DISPLAY_NAME || 'User 1';
			const user1AvatarColor = env.USER1_AVATAR_COLOR || '#ff69b4';

			const user2Username = env.USER2_USERNAME || 'u2';
			const user2Password = env.USER2_PASSWORD || 'pw';
			const user2DisplayName = env.USER2_DISPLAY_NAME || 'User 2';
			const user2AvatarColor = env.USER2_AVATAR_COLOR || '#ff1493';

			const hashedPassword1 = await bcrypt.hash(user1Password, 10);
			const hashedPassword2 = await bcrypt.hash(user2Password, 10);

			await executeQuery(
				'INSERT INTO users (username, password_hash, display_name, avatar_color) VALUES (?, ?, ?, ?)',
				[user1Username, hashedPassword1, user1DisplayName, user1AvatarColor]
			);

			await executeQuery(
				'INSERT INTO users (username, password_hash, display_name, avatar_color) VALUES (?, ?, ?, ?)',
				[user2Username, hashedPassword2, user2DisplayName, user2AvatarColor]
			);

			console.log('🌹 Default users created with environment configuration!');
			console.log(`👤 User 1: ${user1DisplayName} (${user1Username})`);
			console.log(`👤 User 2: ${user2DisplayName} (${user2Username})`);
		}
	} catch (error) {
		console.error('❌ Failed to initialize users:', error);
	}
};

// Initialize users only during runtime, not during build
const shouldInitialize =
	typeof process !== 'undefined' &&
	databaseUrl &&
	!databaseUrl.includes('your_database_url_here');

if (shouldInitialize) {
	initializeUsers().catch(console.error);
}

export { getClient as client };

// User operations
export const userOperations = {
	findByUsername: async (username: string) => {
		try {
			return await getQuery('SELECT * FROM users WHERE username = ?', [username]);
		} catch {
			console.warn('Database not available');
			return null;
		}
	},
	findById: async (id: number) => {
		try {
			return await getQuery(
				'SELECT id, username, display_name, avatar_color, created_at FROM users WHERE id = ?',
				[id]
			);
		} catch {
			console.warn('Database not available');
			return null;
		}
	},
	getAll: async () => {
		try {
			return await getAllQuery(
				'SELECT id, username, display_name, avatar_color, created_at FROM users'
			);
		} catch {
			console.warn('Database not available');
			return [];
		}
	}
};

// Todo operations - Everything is shared now
export const todoOperations = {
	getTodos: async () => {
		try {
			return await getAllQuery(`
				SELECT st.*,
							 u1.display_name as created_by_name,
							 u2.display_name as completed_by_name
				FROM shared_todos st
				LEFT JOIN users u1 ON st.created_by = u1.id
				LEFT JOIN users u2 ON st.completed_by = u2.id
				ORDER BY st.created_at DESC
			`);
		} catch {
			console.warn('Database not available');
			return [];
		}
	},
	createTodo: async (
		title: string,
		description: string,
		createdBy: number,
		priority: string = 'medium'
	) => {
		try {
			const result = await executeQuery(
				'INSERT INTO shared_todos (title, description, created_by, priority) VALUES (?, ?, ?, ?)',
				[title, description, createdBy, priority]
			);
			return { lastInsertRowid: result.lastInsertRowid || 1 };
		} catch {
			console.warn('Database not available');
			return { lastInsertRowid: 1 };
		}
	},
	toggleTodo: async (id: number, userId: number) => {
		try {
			const todo = await getQuery('SELECT * FROM shared_todos WHERE id = ?', [id]);
			if (todo) {
				const completed = !(todo as unknown as { completed: boolean }).completed;
				const completedAt = completed ? new Date().toISOString() : null;
				const completedBy = completed ? userId : null;
				await executeQuery(
					'UPDATE shared_todos SET completed = ?, completed_at = ?, completed_by = ? WHERE id = ?',
					[completed ? 1 : 0, completedAt, completedBy, id]
				);
				return { changes: 1 };
			}
			return { changes: 0 };
		} catch {
			console.warn('Database not available');
			return { changes: 1 };
		}
	},
	deleteTodo: async (id: number) => {
		try {
			const result = await executeQuery('DELETE FROM shared_todos WHERE id = ?', [id]);
			return { changes: result.rowsAffected || 0 };
		} catch {
			console.warn('Database not available');
			return { changes: 1 };
		}
	},
	updateTodo: async (
		id: number,
		updates: { title: string; description?: string | null; priority: string }
	) => {
		try {
			const todo = await getQuery('SELECT * FROM shared_todos WHERE id = ?', [id]);
			if (todo) {
				const result = await executeQuery(
					'UPDATE shared_todos SET title = ?, description = ?, priority = ? WHERE id = ?',
					[updates.title, updates.description || null, updates.priority, id]
				);
				return { changes: result.rowsAffected || 0 };
			}
			return { changes: 0 };
		} catch {
			console.warn('Database not available');
			return { changes: 1 };
		}
	}
};
