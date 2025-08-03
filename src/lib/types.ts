export interface User {
	id: number;
	username: string;
	display_name: string;
	avatar_color: string;
	created_at: string;
}

export interface Todo {
	id: number;
	title: string;
	description: string | null;
	completed: boolean;
	priority: 'low' | 'medium' | 'high';
	user_id: number;
	created_at: string;
	completed_at: string | null;
}

export interface SharedTodo {
	id: number;
	title: string;
	description: string | null;
	completed: boolean;
	priority: 'low' | 'medium' | 'high';
	created_by: number;
	created_by_name: string;
	completed_by: number | null;
	completed_by_name: string | null;
	created_at: string;
	completed_at: string | null;
}

export interface LoginCredentials {
	username: string;
	password: string;
}

export interface TodoCreate {
	title: string;
	description?: string;
	priority?: 'low' | 'medium' | 'high';
}
