<script lang="ts">
  import { ThemeProvider } from '$lib';
  import type { ThemeProviderProps } from '$lib';
  import type { Snippet } from 'svelte';

  let {
    children,
    ...rest
  }: Omit<ThemeProviderProps, 'children'> & { children: Snippet } = $props();
</script>

<ThemeProvider {...rest}>
  {@render children()}
</ThemeProvider>
