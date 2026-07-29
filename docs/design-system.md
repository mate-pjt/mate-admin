# Design System

## Source

The initial tokens and Pretendard font are synchronized from `mate-pjt/mate-frontend` commit
`9c0867dbde5cab04d4616fd2554d6b781e494f4c`.

`src/lib/design/tokens.css` is the source of truth in this repository until both applications
adopt a shared design-token package. React components are not copied into Mate Admin.

## Shared Product Language

- Pretendard is the default font.
- The primary blue, grayscale, semantic colors, font sizes, weights, and zero letter spacing
  follow Mate Frontend.
- Component corners stay at 8px or less unless an existing product component requires
  otherwise.
- Status never relies on color alone; text accompanies success, warning, and failure colors.

## Administrator Density

Mate Admin shares the product identity but not the consumer layout density. Operational
screens prioritize compact tables, stable columns, filters, status labels, and predictable
navigation. Large marketing sections, decorative backgrounds, and oversized cards are not
part of the administrator interface.

Common Svelte components are implemented only when an actual screen needs them. Their visual
contract should be checked against Mate Frontend's Storybook and source tokens at that time.
