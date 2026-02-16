import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import { tick } from 'svelte';
import ThemeTestWrapper from './ThemeTestWrapper.svelte';
import ThemeConsumer from './ThemeConsumer.svelte';

// Mock matchMedia
function mockMatchMedia(matches: boolean) {
  const listeners: Array<(e: MediaQueryListEvent) => void> = [];
  const mql = {
    matches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn((_event: string, cb: (e: MediaQueryListEvent) => void) => {
      listeners.push(cb);
    }),
    removeEventListener: vi.fn((_event: string, cb: (e: MediaQueryListEvent) => void) => {
      const idx = listeners.indexOf(cb);
      if (idx !== -1) listeners.splice(idx, 1);
    }),
    dispatchEvent: vi.fn(),
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
  };

  window.matchMedia = vi.fn().mockReturnValue(mql);

  return {
    mql,
    setMatches: (newMatches: boolean) => {
      mql.matches = newMatches;
      listeners.forEach((cb) =>
        cb({ matches: newMatches, media: mql.media } as MediaQueryListEvent)
      );
    },
  };
}

function renderWithTheme(
  providerProps: Record<string, unknown> = {}
) {
  return render(ThemeTestWrapper, {
    props: {
      ...providerProps,
      children: ThemeConsumer as any,
    } as any,
  });
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('class');
    document.documentElement.className = '';
    document.documentElement.style.colorScheme = '';
    mockMatchMedia(false);
  });

  afterEach(() => {
    cleanup();
  });

  describe('default behavior', () => {
    it('defaults to system theme', async () => {
      renderWithTheme();
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('system');
      expect(screen.getByTestId('resolved').textContent).toBe('light');
    });

    it('uses data-theme attribute by default', async () => {
      renderWithTheme();
      await tick();

      // Default theme is 'system', which resolves to 'light' (matchMedia mocked to false)
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    it('includes system in themes list when enableSystem is true', async () => {
      renderWithTheme();
      await tick();

      expect(screen.getByTestId('themes').textContent).toBe('light,dark,system');
    });
  });

  describe('theme switching', () => {
    it('switches to dark theme', async () => {
      renderWithTheme();
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('dark');
      expect(screen.getByTestId('resolved').textContent).toBe('dark');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('persists theme to localStorage', async () => {
      renderWithTheme();
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(localStorage.getItem('theme')).toBe('dark');
    });

    it('reads theme from localStorage on mount', async () => {
      localStorage.setItem('theme', 'dark');
      renderWithTheme();
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('dark');
      expect(screen.getByTestId('resolved').textContent).toBe('dark');
    });

    it('supports function updater in setTheme', async () => {
      renderWithTheme();
      await tick();

      // Default is 'system', toggle function checks if current === 'dark'
      // 'system' !== 'dark', so it should set to 'dark'
      await fireEvent.click(screen.getByTestId('set-fn'));
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('dark');

      // Now current is 'dark', toggle should set to 'light'
      await fireEvent.click(screen.getByTestId('set-fn'));
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('light');
    });
  });

  describe('system theme', () => {
    it('resolves to dark when system prefers dark', async () => {
      mockMatchMedia(true);
      renderWithTheme();
      await tick();

      expect(screen.getByTestId('resolved').textContent).toBe('dark');
      expect(screen.getByTestId('system-theme').textContent).toBe('dark');
    });

    it('resolves to light when system prefers light', async () => {
      mockMatchMedia(false);
      renderWithTheme();
      await tick();

      expect(screen.getByTestId('resolved').textContent).toBe('light');
      expect(screen.getByTestId('system-theme').textContent).toBe('light');
    });

    it('reports system theme even when explicit theme is set', async () => {
      mockMatchMedia(true);
      renderWithTheme();
      await tick();

      await fireEvent.click(screen.getByTestId('set-light'));
      await tick();

      // Theme is explicitly 'light', but systemTheme should still report OS preference
      expect(screen.getByTestId('current').textContent).toBe('light');
      expect(screen.getByTestId('system-theme').textContent).toBe('dark');
    });
  });

  describe('enableSystem=false', () => {
    it('defaults to light when enableSystem is false', async () => {
      renderWithTheme({ enableSystem: false });
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('light');
      expect(screen.getByTestId('themes').textContent).toBe('light,dark');
    });

    it('reports no system theme when enableSystem is false', async () => {
      renderWithTheme({ enableSystem: false });
      await tick();

      expect(screen.getByTestId('system-theme').textContent).toBe('none');
    });
  });

  describe('forced theme', () => {
    it('applies forced theme', async () => {
      renderWithTheme({ forcedTheme: 'dark' });
      await tick();

      expect(screen.getByTestId('forced-theme').textContent).toBe('dark');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('forced theme overrides user selection', async () => {
      renderWithTheme({ forcedTheme: 'dark' });
      await tick();

      // Even though we try to set light, forced theme should prevail in the applied DOM
      await fireEvent.click(screen.getByTestId('set-light'));
      await tick();

      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });
  });

  describe('class attribute mode', () => {
    it('applies theme as class', async () => {
      renderWithTheme({ attribute: 'class' });
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    it('removes old theme class when switching', async () => {
      renderWithTheme({ attribute: 'class' });
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();
      expect(document.documentElement.classList.contains('dark')).toBe(true);

      await fireEvent.click(screen.getByTestId('set-light'));
      await tick();
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(document.documentElement.classList.contains('light')).toBe(true);
    });
  });

  describe('value mapping', () => {
    it('applies mapped value to attribute', async () => {
      localStorage.setItem('theme', 'dark');
      renderWithTheme({
        attribute: 'class',
        value: { dark: 'dark-mode', light: 'light-mode' },
      });
      await tick();

      expect(document.documentElement.classList.contains('dark-mode')).toBe(true);
    });
  });

  describe('custom storage key', () => {
    it('uses custom storage key', async () => {
      renderWithTheme({ storageKey: 'my-theme' });
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(localStorage.getItem('my-theme')).toBe('dark');
      expect(localStorage.getItem('theme')).toBeNull();
    });

    it('reads from custom storage key', async () => {
      localStorage.setItem('my-theme', 'dark');
      renderWithTheme({ storageKey: 'my-theme' });
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('dark');
    });
  });

  describe('color scheme', () => {
    it('sets colorScheme on document element', async () => {
      renderWithTheme();
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(document.documentElement.style.colorScheme).toBe('dark');
    });

    it('does not set colorScheme when enableColorScheme is false', async () => {
      renderWithTheme({ enableColorScheme: false });
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(document.documentElement.style.colorScheme).toBe('');
    });
  });

  describe('cookie persistence', () => {
    it('saves theme to cookie when cookie prop is true', async () => {
      renderWithTheme({ cookie: true });
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      expect(document.cookie).toContain('theme=dark');
    });

    it('does not save cookie when cookie prop is false', async () => {
      document.cookie = 'theme=; max-age=0';
      renderWithTheme({ cookie: false });
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      // Cookie should not be set (or be empty/expired)
      expect(document.cookie).not.toContain('theme=dark');
    });
  });

  describe('cross-tab sync', () => {
    it('updates theme on storage event', async () => {
      renderWithTheme();
      await tick();

      // Simulate storage event from another tab
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'theme',
          newValue: 'dark',
        })
      );
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('dark');
    });

    it('resets to default when storage is cleared', async () => {
      localStorage.setItem('theme', 'dark');
      renderWithTheme();
      await tick();

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'theme',
          newValue: null,
        })
      );
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('system');
    });

    it('ignores storage events for different keys', async () => {
      renderWithTheme();
      await tick();

      await fireEvent.click(screen.getByTestId('set-dark'));
      await tick();

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'other-key',
          newValue: 'light',
        })
      );
      await tick();

      expect(screen.getByTestId('current').textContent).toBe('dark');
    });
  });
});
