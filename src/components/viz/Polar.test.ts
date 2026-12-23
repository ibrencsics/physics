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
        thetaMax: 3,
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
    expect(html.match(/<circle cx="300" cy="300" r="[^"]+"><\/circle>/g)).toEqual([
      '<circle cx="300" cy="300" r="50"></circle>',
      '<circle cx="300" cy="300" r="100"></circle>',
      '<circle cx="300" cy="300" r="150"></circle>',
      '<circle cx="300" cy="300" r="200"></circle>',
    ]);
    expect([...html.matchAll(/transform="rotate\(([^ ]+) 300 300\)"/g)].map(match => Number(match[1])))
      .toEqual([30, 60, 90, 120, 150]);
    expect(html).toContain('transform="translate(300 300) scale(50 -50)"');
    expect(html).toContain('<circle cx="2" cy="3" r="0.1"></circle>');
    expect(html).toContain('>radius</text>');
    expect(html).toContain('>angle</text>');
    expect(html).toContain('<text x="400" y="200">P</text>');
    expect(html).toContain('--coordinate-label-scale-x: 0.02; --coordinate-label-scale-y: -0.02;');
    expect(html).toContain('<g transform="translate(1 2)">label</g>');
  });

  it('renders only the axes and one circle for minimum counts', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Polar, { props: { rMax: 1, thetaMax: 1 } });

    expect(html.match(/<circle cx="300" cy="300" r="[^"]+"><\/circle>/g))
      .toEqual(['<circle cx="300" cy="300" r="200"></circle>']);
    expect([...html.matchAll(/transform="rotate\(([^ ]+) 300 300\)"/g)].map(match => Number(match[1])))
      .toEqual([90]);
  });

  it('rejects invalid dimensions and non-integer counts', async () => {
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(Polar, { props: { rMax: 0 } }),
    ).rejects.toThrow('Polar: rMax must be a positive integer');
    await expect(
      container.renderToString(Polar, { props: { rMax: 1.5 } }),
    ).rejects.toThrow('Polar: rMax must be a positive integer');
    await expect(
      container.renderToString(Polar, { props: { thetaMax: 0 } }),
    ).rejects.toThrow('Polar: thetaMax must be a positive integer');
    await expect(
      container.renderToString(Polar, { props: { thetaMax: 2.5 } }),
    ).rejects.toThrow('Polar: thetaMax must be a positive integer');
  });
});
