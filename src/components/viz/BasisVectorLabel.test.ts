import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';

import BasisVectorLabel from './BasisVectorLabel.astro';

describe('BasisVectorLabel', () => {
  it('renders the supplied position and subscript with an inherited arrow color', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BasisVectorLabel, {
      props: { x: -2.52, y: -0.1, subscript: 'θ' },
    });

    expect(html).toContain('<g transform="translate(-2.52 -0.1)">');
    expect(html).toContain('scale(var(--coordinate-label-scale-x), var(--coordinate-label-scale-y))');
    expect(html).toContain('<tspan font-size="18" baseline-shift="sub">θ</tspan>');
    expect(html).toContain('stroke="currentColor"');
  });
});
