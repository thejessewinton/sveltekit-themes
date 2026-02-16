import { describe, it, expect, vi } from 'vitest';
import { createServerHandle } from '$lib/server';

function createMockEvent(cookies: Record<string, string> = {}) {
  return {
    cookies: {
      get: (name: string) => cookies[name],
      set: vi.fn(),
      delete: vi.fn(),
      getAll: vi.fn(),
      serialize: vi.fn(),
    },
    url: new URL('http://localhost'),
    request: new Request('http://localhost'),
    locals: {},
  } as any;
}

function createMockResolve() {
  return vi.fn(async (event: any, opts?: any) => {
    const html = '<!doctype html>\n<html lang="en">\n<head></head>\n<body></body>\n</html>';
    if (opts?.transformPageChunk) {
      return new Response(opts.transformPageChunk({ html, done: true }));
    }
    return new Response(html);
  });
}

describe('createServerHandle', () => {
  it('returns a handle function', () => {
    const handle = createServerHandle();
    expect(typeof handle).toBe('function');
  });

  it('applies data-theme attribute from cookie', async () => {
    const handle = createServerHandle();
    const event = createMockEvent({ theme: 'dark' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('data-theme="dark"');
  });

  it('applies class attribute from cookie', async () => {
    const handle = createServerHandle({ attribute: 'class' });
    const event = createMockEvent({ theme: 'dark' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('class="dark"');
  });

  it('appends to existing class attribute', async () => {
    const handle = createServerHandle({ attribute: 'class' });
    const event = createMockEvent({ theme: 'dark' });
    const resolve = vi.fn(async (event: any, opts?: any) => {
      const html = '<html class="existing" lang="en"><head></head><body></body></html>';
      if (opts?.transformPageChunk) {
        return new Response(opts.transformPageChunk({ html, done: true }));
      }
      return new Response(html);
    });

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('class="existing dark"');
  });

  it('does not modify HTML when no cookie is set and no defaultTheme', async () => {
    const handle = createServerHandle();
    const event = createMockEvent({});
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).not.toContain('data-theme');
  });

  it('uses defaultTheme when no cookie is set', async () => {
    const handle = createServerHandle({ defaultTheme: 'light' });
    const event = createMockEvent({});
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('data-theme="light"');
  });

  it('uses defaultTheme when cookie is "system"', async () => {
    const handle = createServerHandle({ defaultTheme: 'light' });
    const event = createMockEvent({ theme: 'system' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('data-theme="light"');
  });

  it('uses custom cookie name', async () => {
    const handle = createServerHandle({ cookieName: 'my-theme' });
    const event = createMockEvent({ 'my-theme': 'dark' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('data-theme="dark"');
  });

  it('applies value mapping', async () => {
    const handle = createServerHandle({
      attribute: 'class',
      value: { dark: 'dark-mode', light: 'light-mode' },
    });
    const event = createMockEvent({ theme: 'dark' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('class="dark-mode"');
  });

  it('applies multiple attributes', async () => {
    const handle = createServerHandle({
      attribute: ['class', 'data-theme'],
    });
    const event = createMockEvent({ theme: 'dark' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('class="dark"');
    expect(html).toContain('data-theme="dark"');
  });

  it('applies custom data attribute', async () => {
    const handle = createServerHandle({ attribute: 'data-color-scheme' });
    const event = createMockEvent({ theme: 'dark' });
    const resolve = createMockResolve();

    const response = await handle({ event, resolve });
    const html = await response.text();

    expect(html).toContain('data-color-scheme="dark"');
  });
});
