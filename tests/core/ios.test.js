import { it, expect, vi } from 'vitest';
import { iosBanner } from '../../src/ui/banners.js';

it('shows the install-first note on an iPad that calls itself a Mac', () => {
  const shell = { banner: vi.fn() };
  const storage = { getItem: () => null, setItem: () => {} };
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  iosBanner(shell, 'x', { userAgent: mac, maxTouchPoints: 0 }, storage);
  expect(shell.banner).not.toHaveBeenCalled();
  iosBanner(shell, 'x', { userAgent: mac, maxTouchPoints: 5 }, storage);
  expect(shell.banner).toHaveBeenCalledOnce();
});
