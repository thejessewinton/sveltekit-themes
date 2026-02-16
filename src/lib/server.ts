import type { Handle } from '@sveltejs/kit';
import type { Attribute, ServerHandleOptions, ValueObject } from './types';

/**
 * Creates a SvelteKit handle hook that applies the theme during SSR.
 *
 * Reads the theme from a cookie and injects it as an attribute on the `<html>`
 * element before the page is sent to the client. This eliminates the flash of
 * wrong theme that would otherwise occur between the server render and the
 * client-side inline script.
 *
 * Usage in `hooks.server.ts`:
 *
 * ```ts
 * import { createServerHandle } from 'sveltekit-themes/server';
 * export const handle = createServerHandle();
 * ```
 *
 * Or composed with other handles:
 *
 * ```ts
 * import { sequence } from '@sveltejs/kit/hooks';
 * import { createServerHandle } from 'sveltekit-themes/server';
 * export const handle = sequence(createServerHandle(), otherHandle);
 * ```
 */
export function createServerHandle(options: ServerHandleOptions = {}): Handle {
  const {
    cookieName = 'theme',
    attribute = 'data-theme',
    defaultTheme,
    value,
  } = options;

  return async ({ event, resolve }) => {
    const theme = event.cookies.get(cookieName);
    const resolved = theme && theme !== 'system' ? theme : defaultTheme;

    return resolve(event, {
      transformPageChunk: ({ html }) => {
        if (!resolved) return html;
        return applyAttributeToHtml(html, attribute, resolved, value);
      },
    });
  };
}

function applyAttributeToHtml(
  html: string,
  attribute: Attribute | Attribute[],
  theme: string,
  value: ValueObject | undefined
): string {
  const name = value ? value[theme] : theme;
  if (!name) return html;

  const attrs = Array.isArray(attribute) ? attribute : [attribute];
  let result = html;

  for (const attr of attrs) {
    if (attr === 'class') {
      result = result.replace(
        /(<html[^>]*?)(\sclass="[^"]*")?([^>]*>)/,
        (match, before, existingClass, after) => {
          if (existingClass) {
            // Append to existing class attribute
            const updated = existingClass.replace(/"$/, ` ${name}"`);
            return `${before}${updated}${after}`;
          }
          return `${before} class="${name}"${after}`;
        }
      );
    } else if (attr.startsWith('data-')) {
      const pattern = new RegExp(
        `(<html[^>]*?)(\\s${attr}="[^"]*")?([^>]*>)`
      );
      result = result.replace(pattern, (_, before, _existing, after) => {
        return `${before} ${attr}="${name}"${after}`;
      });
    }
  }

  return result;
}
