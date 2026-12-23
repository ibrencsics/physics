import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';

import Cartesian from './Cartesian.astro';

describe('Cartesian', () => {
  it('renders custom dimensions, scales, labels, and drawing slots', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Cartesian, {
      props: {
        width: 500,
        height: 400,
        xMax: 4,
        yMax: 5,
        xLabel: 'time',
        yLabel: 'distance',
        title: 'Motion',
      },
      slots: {
        default: '<circle cx="2" cy="3" r="0.1"></circle>',
        labels: '<text x="400" y="200">P</text>',
        'coordinate-labels': '<g transform="translate(1 2)">label</g>',
      },
    });

    expect(html).toContain('width="500" height="400"');
    expect(html).toContain('aria-label="Motion"');
    expect(html).toContain('transform="translate(300 300) scale(50 -40)"');
    expect(html).toContain('<circle cx="2" cy="3" r="0.1"></circle>');
    expect(html).toContain('>time</text>');
    expect(html).toContain('>distance</text>');
    expect(html).toContain('<text x="400" y="200">P</text>');
    expect(html).toContain('--coordinate-label-scale-x: 0.02; --coordinate-label-scale-y: -0.025;');
    expect(html).toContain('<g transform="translate(1 2)">label</g>');
  });

  it('rejects invalid dimensions or scales', async () => {
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(Cartesian, { props: { xMax: 0 } }),
    ).rejects.toThrow('Cartesian: xMax must be a positive finite number');
  });
});
