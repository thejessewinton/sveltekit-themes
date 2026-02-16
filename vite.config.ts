import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	test: {
		environment: 'jsdom',
		include: ['src/**/*.test.{js,ts}'],
		setupFiles: ['src/tests/setup.ts'],
	},
	resolve: {
		conditions: process.env.VITEST ? ['browser'] : [],
	},
});
