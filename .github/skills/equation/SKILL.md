---
name: equation
description: Transcribe an equation from an attached image into KaTeX and insert it below a specified line in the active document. Use when explicitly invoked to convert an equation without interpretation.
argument-hint: [line number]
user-invocable: true
disable-model-invocation: true
---

# Equation transcription

When invoked as `/equation <line number>`, use the supplied 1-based line number as the insertion point.

1. If the line number is missing or invalid, ask for a valid line number before editing.
2. Transcribe the equation visible in the attached image into KaTeX, preserving its symbols, notation, order, and layout exactly as shown. Do not interpret, solve, simplify, correct, or complete it.
3. Insert the equation immediately below the specified line in the active document. Preserve all existing content and follow the surrounding math formatting where needed. If the active document cannot be identified, ask which file to edit.
4. Make only this insertion. Do not add commentary or explanation.
