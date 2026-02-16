<script lang="ts">
  import { useTheme } from '$lib';

  const theme = useTheme();
</script>

<div data-testid="current">{theme.current}</div>
<div data-testid="resolved">{theme.resolved}</div>
<div data-testid="system-theme">{theme.systemTheme ?? 'none'}</div>
<div data-testid="forced-theme">{theme.forcedTheme ?? 'none'}</div>
<div data-testid="themes">{theme.themes.join(',')}</div>
<button data-testid="set-dark" onclick={() => theme.set('dark')}>Dark</button>
<button data-testid="set-light" onclick={() => theme.set('light')}>Light</button>
<button data-testid="set-system" onclick={() => theme.set('system')}>System</button>
<button data-testid="set-fn" onclick={() => theme.set((c) => c === 'dark' ? 'light' : 'dark')}>Toggle</button>
