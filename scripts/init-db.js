#!/usr/bin/env node

import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';
import { config } from 'dotenv';

// Load environment variables
config();

const databaseUrl = process.env.DATABASE_URL;
const authToken = process.env.DATABASE_AUTH_TOKEN;

// Validate required environment variables
if (!databaseUrl) {
	console.error('❌ DATABASE_URL environment variable is required');
	console.error('   Please set it in your .env file or export it:');
	console.error('   export DATABASE_URL="your_turso_database_url"');
	process.exit(1);
}

if (!authToken) {
	console.error('❌ DATABASE_AUTH_TOKEN environment variable is required');
	console.error('   Please set it in your .env file or export it:');
	console.error('   export DATABASE_AUTH_TOKEN="your_turso_auth_token"');
	process.exit(1);
}

console.log('🚀 Initializing Turso database...');
console.log(`📍 Database URL: ${databaseUrl}`);

let client;

try {
	// Create Turso client
	client = createClient({
		url: databaseUrl,
		authToken: authToken
	});

	console.log('✅ Turso database connection established');

	// Create tables
	console.log('📋 Creating database schema...');

	// Drop the todos table if it exists (migration to shared-only approach)
	await client.execute(`DROP TABLE IF EXISTS todos;`);

	await client.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      avatar_color TEXT DEFAULT '#ff69b4',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

	await client.execute(`
    CREATE TABLE IF NOT EXISTS shared_todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      completed BOOLEAN DEFAULT FALSE,
      priority TEXT DEFAULT 'medium',
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      completed_by INTEGER,
      FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (completed_by) REFERENCES users (id) ON DELETE SET NULL
    );
  `);

	console.log('✅ Database schema created successfully');

	// Check if users exist
	const userCountResult = await client.execute('SELECT COUNT(*) as count FROM users');
	const userCount = userCountResult.rows[0].count;

	if (userCount === 0) {
		console.log('👥 Creating default users...');

		// Get user credentials from environment variables
		const user1Username = process.env.USER1_USERNAME || 'u1';
		const user1Password = process.env.USER1_PASSWORD || 'pw';
		const user1DisplayName = process.env.USER1_DISPLAY_NAME || 'User 1';
		const user1AvatarColor = process.env.USER1_AVATAR_COLOR || '#ff69b4';

		const user2Username = process.env.USER2_USERNAME || 'u2';
		const user2Password = process.env.USER2_PASSWORD || 'pw';
		const user2DisplayName = process.env.USER2_DISPLAY_NAME || 'User 2';
		const user2AvatarColor = process.env.USER2_AVATAR_COLOR || '#ff1493';

		// Hash passwords
		const hashedPassword1 = await bcrypt.hash(user1Password, 10);
		const hashedPassword2 = await bcrypt.hash(user2Password, 10);

		// Insert users
		await client.execute({
			sql: 'INSERT INTO users (username, password_hash, display_name, avatar_color) VALUES (?, ?, ?, ?)',
			args: [user1Username, hashedPassword1, user1DisplayName, user1AvatarColor]
		});

		await client.execute({
			sql: 'INSERT INTO users (username, password_hash, display_name, avatar_color) VALUES (?, ?, ?, ?)',
			args: [user2Username, hashedPassword2, user2DisplayName, user2AvatarColor]
		});

		console.log('✅ Default users created successfully!');
		console.log(`👤 User 1: ${user1DisplayName} (${user1Username})`);
		console.log(`👤 User 2: ${user2DisplayName} (${user2Username})`);
	} else {
		console.log(`👥 Found ${userCount} existing users, skipping user creation`);
	}

	console.log('🎉 Turso database initialization completed successfully!');
} catch (error) {
	console.error('❌ Turso database initialization failed:', error);
	process.exit(1);
} finally {
	if (client) {
		client.close();
	}
}
