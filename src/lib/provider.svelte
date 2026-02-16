<script lang="ts">
  import { setContext } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import ThemeScript from './script.svelte';
  import type {
    Attribute,
    ThemeContextProps,
    ThemeProviderProps,
  } from './types';
  import { THEME_CONTEXT_KEY } from './state.svelte';

  const MEDIA = '(prefers-color-scheme: dark)';
  const isDarkPreferred = new MediaQuery(MEDIA);
  const isServer = typeof window === 'undefined';

  const getTheme = (key: string, fallback?: string) => {
    if (isServer) return fallback;
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  };

  const disableAnimation = (nonce?: string) => {
    const css = document.createElement('style');
    if (nonce) css.setAttribute('nonce', nonce);
    css.appendChild(
      document.createTextNode(
        `*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}`
      )
    );
    document.head.appendChild(css);

    return () => {
      (() => window.getComputedStyle(document.body))();
      requestAnimationFrame(() => {
        document.head.removeChild(css);
      });
    };
  };

  const getSystemTheme = (): 'dark' | 'light' =>
    isDarkPreferred.current ? 'dark' : 'light';

  const colorSchemes = ['light', 'dark'];

  const saveToLS = (storageKey: string, value: string) => {
    if (isServer) return;
    try {
      localStorage.setItem(storageKey, value);
    } catch {}
  };

  const saveToCookie = (name: string, value: string) => {
    if (isServer) return;
    try {
      document.cookie = `${name}=${encodeURIComponent(value)};path=/;max-age=${60 * 60 * 24 * 365};SameSite=Lax`;
    } catch {}
  };

  const {
    forcedTheme,
    disableTransitionOnChange = false,
    enableSystem = true,
    enableColorScheme = true,
    storageKey = 'theme',
    themes = enableSystem ? [...colorSchemes, 'system'] : colorSchemes,
    defaultTheme = enableSystem ? 'system' : 'light',
    attribute = 'data-theme',
    value,
    children,
    nonce,
    scriptProps,
    cookie = false,
  }: ThemeProviderProps = $props();

  let theme = $state(getTheme(storageKey, defaultTheme) || defaultTheme);
  let resolvedTheme = $derived(theme === 'system' ? getSystemTheme() : theme);

  const attrs = !value ? themes : Object.values(value);

  const setTheme = (newValue: string | ((current: string) => string)) => {
    const resolved = typeof newValue === 'function' ? newValue(theme) : newValue;
    theme = resolved;
    saveToLS(storageKey, resolved);
    if (cookie) saveToCookie(storageKey, resolved);
  };

  setContext<ThemeContextProps>(THEME_CONTEXT_KEY, {
    get theme() {
      return theme;
    },
    get resolvedTheme() {
      return resolvedTheme;
    },
    setTheme,
    get forcedTheme() {
      return forcedTheme;
    },
    themes,
    get systemTheme() {
      return enableSystem ? getSystemTheme() : undefined;
    },
  });

  const applyTheme = (resolved: string | undefined) => {
    if (!resolved) return;

    const name = value ? value[resolved] : resolved;
    const enable = disableTransitionOnChange ? disableAnimation(nonce) : null;
    const d = document.documentElement;

    const handleAttribute = (attr: Attribute) => {
      if (attr === 'class') {
        d.classList.remove(...attrs);
        if (name) d.classList.add(name);
      } else if (attr.startsWith('data-')) {
        if (name) {
          d.setAttribute(attr, name);
        } else {
          d.removeAttribute(attr);
        }
      }
    };

    if (Array.isArray(attribute)) attribute.forEach(handleAttribute);
    else handleAttribute(attribute);

    if (enableColorScheme) {
      const fallback = colorSchemes.includes(defaultTheme)
        ? defaultTheme
        : null;
      const colorScheme = colorSchemes.includes(resolved) ? resolved : fallback;
      // @ts-ignore
      d.style.colorScheme = colorScheme;
    }

    enable?.();
  };

  // Single effect: tracks forcedTheme (prop) and resolvedTheme ($derived from theme + system pref)
  $effect(() => {
    const themeToApply = forcedTheme ?? resolvedTheme;
    applyTheme(themeToApply);
  });

  // Cross-tab sync via storage events
  $effect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== storageKey) return;

      if (!e.newValue) {
        theme = defaultTheme;
      } else {
        theme = e.newValue;
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  });
</script>

<ThemeScript
  {...{
    forcedTheme,
    storageKey,
    attribute,
    enableSystem,
    enableColorScheme,
    defaultTheme,
    value,
    themes,
    nonce,
    scriptProps,
  }}
/>

{@render children()}
