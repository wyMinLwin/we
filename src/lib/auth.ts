import { writable } from 'svelte/store';
import { goto } from '$app/navigation';
import type { User } from './types.js';

export const user = writable<User | null>(null);
export const isAuthenticated = writable<boolean>(false);

export function setUser(userData: User | null) {
	user.set(userData);
	isAuthenticated.set(!!userData);

	if (userData) {
		localStorage.setItem('user', JSON.stringify(userData));
	} else {
		localStorage.removeItem('user');
	}
}

export function initializeAuth() {
	if (typeof window !== 'undefined') {
		const savedUser = localStorage.getItem('user');
		if (savedUser) {
			try {
				const userData = JSON.parse(savedUser);
				setUser(userData);
			} catch (error) {
				console.error('Error parsing saved user data:', error);
				localStorage.removeItem('user');
			}
		}
	}
}

export function logout() {
	setUser(null);
	goto('/login');
}
