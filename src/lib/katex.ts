/**
 * Shared KaTeX configuration.
 *
 * These macros are available in every `.md`/`.mdx` note and in any component that
 * renders math at runtime, so notation stays consistent across the whole site.
 * Arity is inferred by KaTeX from the highest `#n` used in the expansion.
 */

export const katexMacros: Record<string, string> = {
  // --- Calculus -----------------------------------------------------------
  '\\dd': '\\mathrm{d}',
  '\\dv': '\\frac{\\mathrm{d}#1}{\\mathrm{d}#2}',
  '\\ddv': '\\frac{\\mathrm{d}^2#1}{\\mathrm{d}#2^2}',
  '\\pdv': '\\frac{\\partial #1}{\\partial #2}',
  '\\pddv': '\\frac{\\partial^2 #1}{\\partial #2^2}',
  '\\eval': '\\left.#1\\right|',

  // --- Vector calculus ----------------------------------------------------
  '\\grad': '\\nabla',
  '\\divg': '\\nabla\\cdot',
  '\\curl': '\\nabla\\times',
  '\\lap': '\\nabla^2',
  '\\dalembert': '\\Box',

  // --- Vectors & matrices -------------------------------------------------
  '\\vb': '\\mathbf{#1}',
  '\\vu': '\\hat{\\mathbf{#1}}',
  '\\T': '^{\\mathsf{T}}',
  '\\adj': '^{\\dagger}',
  '\\inv': '^{-1}',
  '\\tr': '\\operatorname{tr}',
  '\\rank': '\\operatorname{rank}',
  '\\diag': '\\operatorname{diag}',

  // --- Quantum mechanics --------------------------------------------------
  '\\ket': '\\left|#1\\right\\rangle',
  '\\bra': '\\left\\langle#1\\right|',
  '\\braket': '\\left\\langle#1\\middle|#2\\right\\rangle',
  '\\expval': '\\left\\langle#1\\right\\rangle',
  '\\comm': '\\left[#1,#2\\right]',
  '\\acomm': '\\left\\{#1,#2\\right\\}',
  '\\op': '\\hat{#1}',

  // --- Delimiters ---------------------------------------------------------
  '\\abs': '\\left\\lvert#1\\right\\rvert',
  '\\norm': '\\left\\lVert#1\\right\\rVert',
  '\\paren': '\\left(#1\\right)',
  '\\set': '\\left\\{#1\\right\\}',

  // --- Number sets --------------------------------------------------------
  '\\R': '\\mathbb{R}',
  '\\C': '\\mathbb{C}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',

  // --- Constants & misc ---------------------------------------------------
  '\\ee': '\\mathrm{e}',
  '\\ii': '\\mathrm{i}',
  '\\unit': '\\,\\mathrm{#1}',
  '\\order': '\\mathcal{O}\\!\\left(#1\\right)',
  '\\Lag': '\\mathcal{L}',
  '\\Ham': '\\mathcal{H}',
  '\\Four': '\\mathcal{F}',
  '\\Real': '\\operatorname{Re}',
  '\\Imag': '\\operatorname{Im}',
  '\\sgn': '\\operatorname{sgn}',
  '\\defeq': '\\vcentcolon=',
  
  // --- Tensor algebra ------------------------------------------------------
  '\\basisCovectorForwardTransform': '\\widetilde{\\epsilon}^{\\,#1} = B^{#1}{}_{#2} \\epsilon^{#2}',
  '\\basisCovectorInverseTransform': '\\epsilon^{#1} = F_{#2}{}^{#1}\\widetilde{\\epsilon}^{\\,#2}',
  '\\metricForwardTransform': '\\widetilde{g}_{#1#2} = F_{#1}{}^{#3} F_{#2}{}^{#4} g_{#3#4}',
  '\\metricInverseTransform': 'g_{#1#2} = B_{#1}{}^{#3} B_{#2}{}^{#4} \\widetilde{g}_{#3#4}',
  '\\bilinearFormForwardTransform': '\\widetilde{B}_{#1#2} = F_{#1}{}^{#3} F_{#2}{}^{#4} B_{#3#4}',
  '\\bilinearFormInverseTransform': 'B_{#1#2} = B_{#1}{}^{#3} B_{#2}{}^{#4} \\widetilde{B}_{#3#4}',
  '\\vectorForwardTransform': '\\widetilde{v}^{\\,#1} = B^{#1}{}_{#2} v^{#2}',
  '\\vectorInverseTransform': 'v^{#1} = F^{#1}{}_{#2}\\widetilde{v}^{\\,#2}',
  '\\basisVectorForwardTransform': '\\widetilde{\\overrightarrow{e_{#1}}} = F_{#1}{}^{#2}\\overrightarrow{e_{#2}}',
  '\\basisVectorInverseTransform': '\\overrightarrow{e_{#1}} = B_{#1}{}^{#2}\\widetilde{\\overrightarrow{e_{#2}}}',
  '\\covectorForwardTransform': '\\widetilde{\\alpha}_{#1} = F_{#1}{}^{#2}\\alpha_{#2}',
  '\\covectorInverseTransform': '\\alpha_{#1} = B_{#1}{}^{#2}\\widetilde{\\alpha}_{#2}',
  '\\linearMapForwardTransform': '\\widetilde{L}_{#1}{}^{#2} = F_{#1}{}^{#3} L_{#3}{}^{#4} B^{#2}{}_{#4}',
  '\\linearMapInverseTransform': 'L_{#1}{}^{#2} = B_{#1}{}^{#3}\\widetilde{L}_{#3}{}^{#4} F^{#2}{}_{#4}',
  
};

/** Options passed to `rehype-katex` at build time and to `katex.render` at runtime. */
export const katexOptions = {
  macros: katexMacros,
  // Render errors inline in red instead of failing the build — a broken formula in one
  // note should never block the whole site from building.
  throwOnError: false,
  errorColor: '#dc2626',
  strict: 'ignore' as const,
  trust: false,
};
