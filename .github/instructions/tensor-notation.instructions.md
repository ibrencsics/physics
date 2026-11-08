---
name: Tensor Notation
description: "Use when writing or editing tensor algebra notes, basis transformations, vector and covector notation, or indexed tensor components."
applyTo: "src/content/notes/tensorAlgebra/**/*.mdx"
---

# Tensor Notation

<!--
- Write basis vectors as `e_i` and `\\widetilde{e}_i` (without `\\vec`) in case there is both in the same equation. If there is only one basis present, and the original formula has `\\vec{e}_i`, then keep the `\\vec` notation.
-->
- ALWAYS use the katex macros from katex.ts if there is an existing macro for the notation you want to use.
- for vectors use \overrightarrow
- If there is a basis vector e and e tilde in the same equation, write e tilde like $\widetilde{\overrightarrow{e_j}}$
- Denote dual basis covectors by `\\epsilon^i` (and `\\widetilde{\\epsilon}^i`), not `e^i`.
- For tensor components with multiple indices, order the index labels alphabetically from left to right, regardless of whether an index is upper or lower. Preserve each index's intended variance; do not raise or lower indices just to reorder them. For example, use `T^i{}_j` when `i` is upper and `j` is lower, and `T_i{}^j` when `i` is lower and `j` is upper.
