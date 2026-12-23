# Physics & Mathematics Notes

A personal, visual knowledge base. Notes are written as MDX with LaTeX, and interactive
figures are TypeScript React components mounted inline.

**[View the live site](https://ibrencsics.github.io/physics/)**

```bash
npm install
npm run dev      # http://localhost:4321
npm test         # numerics unit tests
npm run build    # static site into dist/ + search index
npm run preview  # serve dist/ (required for search)
```

## Adding a note

Create `src/content/notes/<area>/<slug>.mdx`. The folder is the area — it drives the
sidebar grouping and is not repeated in frontmatter. Areas are declared in
[src/lib/areas.ts](src/lib/areas.ts); adding a new folder works without registration but
gets a generic label until you add it there.

```mdx
---
title: The Double Pendulum
summary: One sentence shown in listings and search results.
tags: [chaos, dynamics]
status: seed        # seed | draft | stable — seeds are dimmed in the sidebar
order: 20           # sort position within the area
updated: 2026-10-18
related:
  - mechanics/lagrangian-mechanics
---
```

`related` is validated against real note IDs at build time, so a typo fails the build
rather than producing a dead link. Links are bidirectional in the UI: the target note shows
a "Linked from" section automatically.

Type `note`, `eq`, `align`, `cases`, `mat` or `viz` for snippets (see
[.vscode/physics.code-snippets](.vscode/physics.code-snippets)).

## Writing math

Inline `$...$` and display `$$...$$`, rendered to HTML at build time by KaTeX — no
client-side math JavaScript ships. Shared macros live in
[src/lib/katex.ts](src/lib/katex.ts) and are available in every note:

| | | | |
| --- | --- | --- | --- |
| `\dd` `\dv` `\pdv` | derivatives | `\ket` `\bra` `\braket` `\comm` | Dirac notation |
| `\grad` `\divg` `\curl` `\lap` | vector calculus | `\abs` `\norm` `\paren` | sized delimiters |
| `\vb` `\vu` `\T` `\adj` | vectors & matrices | `\R` `\C` `\Z` `\order` | sets & asymptotics |

[/math-check](src/pages/math-check.mdx) renders every macro as a live reference and doubles
as the rendering smoke test.

## Adding a visualization

Components live in `src/components/viz/`. Build on the shared primitives rather than
starting from a bare canvas:

| Primitive | Purpose |
| --- | --- |
| `Figure` | Chrome: title, controls column, caption |
| `Controls` + `useParams` | Declare sliders/toggles once; UI and typed values are derived |
| `Plot2D` / `FunctionPlot` | D3-scaled SVG plots, linear or log |
| `Cartesian` | Static Cartesian axes and dotted grid for custom SVG drawings |
| `Polar` | Static polar grid and radial/angular directions for custom SVG drawings |
| `useAnimationFrame` | rAF loop, delta-time clamped, auto-pauses offscreen |
| `useCanvas2D` | Container-sized, DPR-aware canvas |
| `Scene3D` | React Three Fiber canvas with lighting and orbit controls |

Mount with `client:visible` so the island hydrates only when scrolled into view. **3D
components need `client:only="react"`** — this also keeps the ~900 kB Three.js bundle off
pages that have no 3D.

For a static coordinate diagram, import `Cartesian.astro` in the note and add SVG
elements as children. The default slot uses Cartesian coordinates (positive y points up);
`xMax` and `yMax` set the positive coordinate limits at 200 viewBox units from the origin,
with matching negative limits. Gridlines are drawn at whole coordinate values within those
limits, so fractional limits need not coincide with a gridline.
`width` and `height` set the SVG's display dimensions; the chart scales responsively.
For unscaled text, use a `slot="labels"` group in the fixed SVG viewBox coordinates
(`0 0 640 600`), as in [tensor-analysis.mdx](src/content/notes/tensorAlgebra/tensor-analysis.mdx).
Set `viewBoxWidth` to a value of at least 640 to make extra room to the right for labels;
this expands the viewBox without changing the chart's coordinate scale.
For labels positioned in chart coordinates, put `BasisVectorLabel` components in a
`slot="coordinate-labels"` group. They remain upright and keep their viewBox size
when the chart scales change.

```mdx
import Cartesian from '../../../components/viz/Cartesian.astro';

<Cartesian width={500} height={500} xMax={2} yMax={2} xLabel="x" yLabel="y" title="Point P">
  <circle cx="1" cy="1" r="0.05" fill="purple" />
</Cartesian>
```

`Polar.astro` uses the same drawing and label slots, dimensions, and viewBox.
Its `rMax` is both the radius of the outer circle and the number of unit-spaced circles.
`thetaMax` sets the number of evenly spaced angular lines per quadrant, excluding
0° and including 90°; the grid is mirrored across all quadrants. Both values are
positive integers and default to 2. `rLabel` and `thetaLabel` customize the direction
labels. Drawings in the default slot use Cartesian x/y coordinates, so the same geometry
can be placed on either chart.

Physics belongs in `src/lib/physics/` as pure functions, not in components. Systems expose
a `derivative` and an `energy`, which is what makes them unit-testable.

## Numerics

[src/lib/physics/integrators.ts](src/lib/physics/integrators.ts) provides Euler, midpoint,
RK4, semi-implicit Euler and velocity Verlet behind two interfaces, all allocation-free so
they can run inside an animation loop.

**Always assert on a conserved quantity.** The double pendulum equations were wrong on the
first attempt and animated convincingly anyway; only an energy-conservation test caught it.

## Deployment

Static output, no server. `.github/workflows/deploy.yml` runs tests, type checks, builds
and publishes to GitHub Pages. Set `SITE_URL` (and `BASE_PATH` if serving from a
subdirectory) to generate correct absolute URLs.

## Stack

Astro 7 (static, islands) · MDX · KaTeX · React 19 · D3 · Three.js / R3F · Pagefind ·
Vitest.

Astro 7 defaults to the Sätteri Markdown processor, which does not accept remark/rehype
plugins; [astro.config.ts](astro.config.ts) explicitly opts back into `unified()` so that
`remark-math` and `rehype-katex` work. Do not remove that without replacing math support.

Why not Jupyter or Observable: `ipywidgets` interactivity does not survive static export
without a live kernel, and symbolic Python was not a requirement. Astro keeps prose pages
at zero JavaScript while allowing arbitrary WebGL where it earns its weight.

## Deferred

- Visual graph view of linked notes (`d3-force` over `related` + shared tags).
- Pyodide escape hatch, should symbolic algebra ever become necessary.
