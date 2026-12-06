export type ShareFormat = 'story' | 'square';

export const shareDimensions: Record<
  ShareFormat,
  { width: number; height: number }
> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

let exporting = false;

export async function exportSharePng(
  node: HTMLElement,
  format: ShareFormat,
): Promise<Blob> {
  if (exporting) throw new Error('EXPORT_BUSY');

  exporting = true;

  const surface = node.querySelector<HTMLElement>(
    '.original-share-content > .story-render-surface',
  );

  const container = node.querySelector<HTMLElement>('.original-share-content');

  const originalTransform = surface?.style.transform ?? '';
  const originalOrigin = surface?.style.transformOrigin ?? '';

  try {
    const { width, height } = shareDimensions[format];

    if (surface && container) {
      surface.style.transform = 'none';

      const contentWidth = Math.max(surface.scrollWidth, surface.offsetWidth);

      const contentHeight = Math.max(
        surface.scrollHeight,
        surface.offsetHeight,
      );

      const availableWidth = container.clientWidth - 24;
      const availableHeight = container.clientHeight - 24;

      if (
        contentWidth > 0 &&
        contentHeight > 0 &&
        availableWidth > 0 &&
        availableHeight > 0
      ) {
        const scale = Math.min(
          availableWidth / contentWidth,
          availableHeight / contentHeight,
        );

        surface.style.transformOrigin = 'center center';
        surface.style.transform = `scale(${scale})`;
      }
    }

    const { toBlob } = await import('html-to-image');

    const blob = await toBlob(node, {
      width,
      height,
      canvasWidth: width,
      canvasHeight: height,
      pixelRatio: 1,
      backgroundColor: getComputedStyle(node).backgroundColor,
      cacheBust: false,
      skipFonts: true,
      skipAutoScale: true,
    });

    if (!blob) {
      throw new Error('EXPORT_FAILED');
    }

    return blob;
  } finally {
    if (surface) {
      surface.style.transform = originalTransform;
      surface.style.transformOrigin = originalOrigin;
    }

    exporting = false;
  }
}
