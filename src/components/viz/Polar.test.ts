import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';

import Polar from './Polar.astro';

describe('Polar', () => {
  it('renders the grid, custom dimensions, scale, labels, and drawing slots', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Polar, {
      props: {
        width: 500,
        height: 400,
        rMax: 4,
        rLabel: 'radius',
        thetaLabel: 'angle',
        title: 'Polar motion',
      },
      slots: {
        default: '<circle cx="2" cy="3" r="0.1"></circle>',
        labels: '<text x="400" y="200">P</text>',
        'coordinate-labels': '<g transform="translate(1 2)">label</g>',
      },
    });

    expect(html).toContain('width="500" height="400"');
    expect(html).toContain('aria-label="Polar motion"');
    expect(html).toContain('<circle cx="300" cy="300" r="100">');
    expect(html).toContain('<circle cx="300" cy="300" r="200">');
    expect(html).toContain('transform="translate(300 300) scale(50 -50)"');
    expect(html).toContain('<circle cx="2" cy="3" r="0.1"></circle>');
    expect(html).toContain('>radius</text>');
    expect(html).toContain('>angle</text>');
    expect(html).toContain('<text x="400" y="200">P</text>');
    expect(html).toContain('--coordinate-label-scale-x: 0.02; --coordinate-label-scale-y: -0.02;');
    expect(html).toContain('<g transform="translate(1 2)">label</g>');
  });

  it('rejects invalid dimensions or radius', async () => {
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(Polar, { props: { rMax: 0 } }),
    ).rejects.toThrow('Polar: rMax must be a positive finite number');
  });
});
