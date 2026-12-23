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
    expect(html).toContain('d="M 100 80 V 520 M 150 80 V 520 M 200 80 V 520 M 250 80 V 520 M 300 80 V 520 M 350 80 V 520 M 400 80 V 520 M 450 80 V 520 M 500 80 V 520"');
    expect(html).toContain('d="M 80 100 H 520 M 80 140 H 520 M 80 180 H 520 M 80 220 H 520 M 80 260 H 520 M 80 300 H 520 M 80 340 H 520 M 80 380 H 520 M 80 420 H 520 M 80 460 H 520 M 80 500 H 520"');
    expect(html).toContain('<circle cx="2" cy="3" r="0.1"></circle>');
    expect(html).toContain('>time</text>');
    expect(html).toContain('>distance</text>');
    expect(html).toContain('<text x="400" y="200">P</text>');
    expect(html).toContain('--coordinate-label-scale-x: 0.02; --coordinate-label-scale-y: -0.025;');
    expect(html).toContain('<g transform="translate(1 2)">label</g>');
  });

  it('draws gridlines at whole coordinates within fractional limits', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Cartesian, {
      props: { xMax: 2.5, yMax: 0.5 },
    });

    expect(html).toContain('d="M 140 80 V 520 M 220 80 V 520 M 300 80 V 520 M 380 80 V 520 M 460 80 V 520"');
    expect(html).toContain('d="M 80 300 H 520"');
  });

  it('extends the viewBox without changing the chart scale', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Cartesian, {
      props: { viewBoxWidth: 740 },
    });

    expect(html).toContain('viewBox="0 0 740 600"');
    expect(html).toContain('transform="translate(300 300) scale(100 -100)"');
  });

  it('rejects invalid dimensions or scales', async () => {
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(Cartesian, { props: { xMax: 0 } }),
    ).rejects.toThrow('Cartesian: xMax must be a positive finite number');
    await expect(
      container.renderToString(Cartesian, { props: { viewBoxWidth: 639 } }),
    ).rejects.toThrow('Cartesian: viewBoxWidth must be a finite number of at least 640');
  });
});
