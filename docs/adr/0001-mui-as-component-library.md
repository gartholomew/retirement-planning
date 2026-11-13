# MUI as the component library

v1 uses MUI (Material UI 9) for its components and styles, although the component-library research recommended Mantine. The owner reviews every line of agent-written code and already reads MUI fluently, and that fluency outweighs Mantine's advantages for this app.

## Considered options

- **Mantine 9**, the research's pick: plain CSS files with no styling at runtime, a built-in number input with prefix, suffix and thousands separator, 20 installed packages, all MIT. Against it: one maintainer wrote 86% of a year's commits, and the owner would be learning it while reviewing.
- **shadcn/ui on Base UI**: the smallest measured bundle, but about 950 lines of copied component source to own and review, plus Tailwind.
- React Aria Components, Chakra, Ant Design, Fluent and PrimeReact each fell short on styling, dependency weight, bundle size or licensing. See the [component-library primer](https://github.com/gartholomew/retirement-planning/blob/research/component-libraries/docs/research/component-libraries.md).

## Consequences

- Emotion CSS-in-JS runs in the browser, so the site's Content Security Policy needs `style-src 'unsafe-inline'`, a named exception to its own-origin rule.
- MUI has no number field. Ours is MUI's documented copy-in built on Base UI's `NumberField`, which adds `@base-ui/react`.
- Charts and date pickers come from MUI X's free tier, which requires `@mui/material` anyway. Data Grid is the upgrade for richer tables, and its pinning is a paid feature.
- MUI releases a breaking major version about once a year. Versions are pinned and upgraded deliberately.
