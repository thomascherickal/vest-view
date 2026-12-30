import { it, expect, vi } from 'vitest';

it('starts the app from main.js', async () => {
  const booted = vi.fn();
  vi.doMock('../../src/boot.js', () => ({ boot: booted }));
  await import('../../src/main.js');
  expect(booted).toHaveBeenCalledWith(expect.objectContaining({ slug: 'vest-view' }), { landing: 'explain' });
  vi.doUnmock('../../src/boot.js');
});
