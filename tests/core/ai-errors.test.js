import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { recordError, lastError, clearError, localDiagnosis, safeFix, FIXES, watchErrors } from '../../src/ai/errors.js';
import { local, redact } from '../../src/ai/local.js';
import { makeExport } from '../../src/core/backup.js';
import { freshDoc } from '../../src/core/schema.js';
import { toyAi } from './toy.js';

const diagnose = (kind, message, detail) => localDiagnosis(recordError(kind, message, detail));

describe('the last error and the built-in rules', () => {
  it('keeps only the last error', () => {
    clearError();
    expect(lastError()).toBeNull();
    recordError('a', 'one');
    recordError('b', undefined);
    expect(lastError()).toMatchObject({ kind: 'b', message: '', detail: '' });
  });
  it.each([
    ['ai', 'x', 401, 'The OpenRouter key was refused', 'open_settings'],
    ['ai', 'x', 403, 'The OpenRouter key was refused', 'open_settings'],
    ['ai', 'x', 402, 'OpenRouter needs credits', 'free_model'],
    ['ai', 'x', 429, 'Too many requests', 'free_model'],
    ['ai', 'x', 0, 'No connection', 'retry'],
    ['script', 'TypeError: Failed to fetch', '', 'No connection', 'retry'],
    ['storage', 'x', 'full', 'Storage is full', 'export_data'],
    ['script', 'QuotaExceededError', '', 'Storage is full', 'export_data'],
    ['storage', 'x', 'blocked', 'Storage is blocked', 'export_data'],
    ['import', 'not valid JSON', 'import', 'That backup file could not be read', 'export_data'],
    ['storage', 'x', 'failed', 'A save did not work', 'reload'],
    ['script', 'boom', '', 'Something went wrong', 'reload'],
    ['script', 'Uncaught TypeError: x is not a function', '', 'Something went wrong', 'reload'],
    ['ai', 'no key', 'nokey', 'No OpenRouter key yet', 'open_settings'],
  ])('explains %s %s %s offline', (kind, message, detail, title, fix) => {
    expect(diagnose(kind, message, detail)).toMatchObject({ title, fix });
  });
  it('allows only fixes on the list', () => {
    expect([...FIXES.keys()]).toEqual(['retry', 'free_model', 'open_settings', 'reload', 'repair_data', 'export_data']);
    expect(safeFix('reload')).toBe('reload');
    for (const bad of ['constructor', 'toString', 'rm -rf', '', undefined, 7]) expect(safeFix(bad)).toBe('');
  });
  it('hears errors the browser reports', () => {
    const win = new EventTarget();
    watchErrors(win);
    win.dispatchEvent(Object.assign(new Event('error'), { message: 'x is not defined' }));
    expect(lastError()).toMatchObject({ kind: 'script', message: 'x is not defined' });
    win.dispatchEvent(new Event('error'));
    expect(lastError().message).toBe('Script error');
    win.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('nope') }));
    expect(lastError()).toMatchObject({ kind: 'promise', message: 'nope' });
    win.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'plain' }));
    expect(lastError().message).toBe('plain');
  });
});

describe('the key stays on this device', () => {
  it('hides the key and anything like one', () => {
    expect(redact('my key sk-or-v1-abcdefghijkl and abc12345', 'abc12345')).toBe('my key [hidden] and [hidden]');
    expect(redact('Authorization: Bearer xyz AIzaSyA1234567890abcdefghij', 'short')).toBe('Authorization: Bearer [hidden] [hidden]');
    expect(redact(404)).toBe('404');
  });
  it('is never in a backup', () => {
    const saved = local('toy-app');
    saved.set('key', 'sk-or-v1-secret-key-value');
    expect(makeExport(toyAi, freshDoc(toyAi), 0)).not.toContain('sk-or');
    expect(saved.get('key')).toBe('sk-or-v1-secret-key-value');
  });
  it('survives storage that refuses', () => {
    const broken = local('x', { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } });
    expect(broken.get('a', 'fallback')).toBe('fallback');
    expect(() => broken.set('a', 1)).not.toThrow();
  });
});

describe('the page', () => {
  const html = readFileSync('index.html', 'utf8');
  it('lets the app talk to openrouter.ai only, and starts in the Professional theme', () => {
    expect(html).toMatch(/connect-src 'self' https:\/\/openrouter\.ai;/);
    expect(html).toContain('data-theme="professional"');
    const bg = readFileSync('styles/themes.css', 'utf8').match(/\[data-theme='professional'\] \{[^}]*--bg: (#[0-9a-f]{6});/)[1];
    expect(html).toContain(`<meta name="theme-color" content="${bg}">`);
    expect(html.indexOf('styles/ai.css')).toBeGreaterThan(html.indexOf('styles/look.css'));
  });
});
