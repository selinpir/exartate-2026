import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  exportSharePng,
  shareDimensions,
} from '../../src/features/sharing/pngExport';

const { toBlob } = vi.hoisted(() => ({
  toBlob: vi.fn(),
}));

vi.mock('html-to-image', () => ({ toBlob }));

describe('PNG export', () => {
  beforeEach(() => {
    toBlob.mockReset();
  });

  it.each([
    ['story', 1080, 1920],
    ['square', 1080, 1080],
  ] as const)(
    'renders %s at its exact output size',
    async (format, width, height) => {
      const blob = new Blob(['png'], { type: 'image/png' });
      toBlob.mockResolvedValue(blob);

      await expect(
        exportSharePng(document.createElement('article'), format),
      ).resolves.toBe(blob);

      expect(shareDimensions[format]).toEqual({ width, height });
      expect(toBlob).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          width,
          height,
          canvasWidth: width,
          canvasHeight: height,
          pixelRatio: 1,
          skipFonts: true,
        }),
      );
    },
  );

  it('prevents simultaneous export jobs', async () => {
    let finish: (blob: Blob) => void = () => {};
    toBlob.mockImplementation(
      () =>
        new Promise<Blob>((resolve) => {
          finish = resolve;
        }),
    );

    const first = exportSharePng(document.createElement('article'), 'story');
    await vi.waitFor(() => expect(toBlob).toHaveBeenCalledOnce());

    await expect(
      exportSharePng(document.createElement('article'), 'square'),
    ).rejects.toThrow('EXPORT_BUSY');

    const blob = new Blob(['png'], { type: 'image/png' });
    finish(blob);
    await expect(first).resolves.toBe(blob);
  });

  it('rejects an empty renderer result', async () => {
    toBlob.mockResolvedValue(null);

    await expect(
      exportSharePng(document.createElement('article'), 'story'),
    ).rejects.toThrow('EXPORT_FAILED');
  });
});
