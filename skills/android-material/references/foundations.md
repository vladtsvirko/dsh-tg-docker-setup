# Foundations

Deep notes behind the non-negotiables in `SKILL.md`. Fetch the linked page for the current
wording: `https://developer.android.com/<path>.md`. Material 3 visual specs live on
`m3.material.io` (JavaScript-only, link for humans; the Compose docs carry the implementable
values).

## Color

Material 3 color is built on **HCT** (hue, chroma, tone), a perceptual model. A source color
generates five key colors — primary, secondary, tertiary, neutral, neutral-variant — each with
a tonal palette; roles are assigned from tones.

**Roles** (use the role, not the hex):

| Group | Roles |
|---|---|
| Primary | `primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer` |
| Secondary | `secondary`, `onSecondary`, `secondaryContainer`, `onSecondaryContainer` |
| Tertiary | `tertiary`, `onTertiary`, `tertiaryContainer`, `onTertiaryContainer` |
| Error | `error`, `onError`, `errorContainer`, `onErrorContainer` |
| Surface | `surface`, `onSurface`, `surfaceVariant`, `onSurfaceVariant`, `surfaceContainer*` |
| Utility | `outline`, `outlineVariant`, `scrim`, `inverseSurface`, `inverseOnSurface`, `inversePrimary` |

- Container/on-container pairs are tuned for accessible contrast; do not invent new pairs.
- **Dynamic color** (Material You, Android 12+) derives a scheme from the user's wallpaper or a
  content source. Always ship a custom light and dark scheme as the fallback.
- Do not mix several dynamic sources in one view.
- **Elevation** in M3 is mostly tonal: a higher surface gets a more prominent tone, with shadow
  as a secondary cue. In dark themes the overlay comes from the primary slot.
- Contrast: 4.5:1 small text; 3:1 large text and non-text. Check both themes and high contrast.
- Do not use color alone for state; pair it with icon, text, or shape.

HIG-equivalent pages: [color](https://developer.android.com/design/ui/mobile/guides/styles/color),
[themes](https://developer.android.com/design/ui/mobile/guides/styles/themes),
[M3 color system](https://m3.material.io/styles/color/system/overview).

## Typography

Roboto is the default Material 3 UI face; M3 Expressive adds **Google Sans Flex** for
expressive display type. Both are variable fonts with optical sizing.

| Role | Size / line height |
|---|---|
| displayLarge | 57 / 64 |
| displayMedium | 45 / 52 |
| displaySmall | 36 / 44 |
| headlineLarge | 32 / 40 |
| headlineMedium | 28 / 36 |
| headlineSmall | 24 / 32 |
| titleLarge | 22 / 28 |
| titleMedium | 16 / 24 |
| titleSmall | 14 / 20 |
| bodyLarge | 16 / 24 |
| bodyMedium | 14 / 20 |
| bodySmall | 12 / 16 |
| labelLarge | 14 / 20 |
| labelMedium | 12 / 16 |
| labelSmall | 11 / 16 |

- Body text never below **12sp**.
- Use `sp`, and let the system font scale apply; test at 200%.
- Keep line length 45–75 characters.
- Prefer the `Typography` roles in `MaterialTheme` over per-screen sizes.
- M3 Expressive supports editorial treatments (mixed sizes/weights) for expressive headlines;
  keep functional text on the standard scale.

Reference: [M3 typography](https://m3.material.io/styles/typography/overview),
[Compose Material 3](https://developer.android.com/develop/ui/compose/designsystems/material3).

## Shape

The M3 shape scale runs **extra-small → small → medium → large → extra-large → full**, defined
once in `MaterialTheme.shapes` and applied by components. Shape communicates hierarchy,
state, and brand; M3 Expressive adds **shape morph** for state transitions (for example a
button that changes shape when pressed).

- Use the shape roles instead of per-component corner radii.
- Keep radii consistent within a component family.
- Morph deliberately: it should explain a state change, not decorate.

Reference: [M3 shape](https://m3.material.io/styles/shape/overview-principles).

## Motion

- M3 defines motion **schemes** (standard and expressive), built on spring-based spatial motion
  and effects motion (fade/color), with shared easing and duration tokens.
- Prefer theme motion tokens and component transitions over ad-hoc curves.
- Motion explains a change: where a surface came from, what is now selected, what completed.
- Keep it brief and cancelable; never block input on an animation.
- M3 Expressive adds expressive motion for key moments; do not apply it to every interaction.
- Respect the system animation scale and remove-animations accessibility setting.
- Predictive back is a motion pattern with its own rules — see
  [patterns.md](patterns.md#navigation-and-back).

Reference: [M3 motion](https://m3.material.io/styles/motion/overview/how-it-works).

## Layout and adaptivity

Window size classes classify the **available window**, not the device:

| Class | Width | Height |
|---|---|---|
| Compact | < 600dp | < 480dp |
| Medium | 600–839dp | 480–899dp |
| Expanded | 840–1199dp | ≥ 900dp |
| Large | 1200–1599dp | — |
| Extra-large | ≥ 1600dp | — |

- Width usually matters more than height (vertical scrolling is normal), but check the height
  class too: a phone in landscape is medium width and compact height — two panes are a bad idea.
- Canonical layouts:
  - **List-detail** — a list with a detail pane at medium+ widths.
  - **Supporting pane** — primary content plus a secondary pane for related actions/info.
  - **Feed** — a single scrollable surface that reflows into columns.
- Grid: **8dp** for layout, components, and spacing; **4dp** for type and icons. Compact-screen
  margins are typically **16dp**.
- Use `WindowSizeClass` in Compose or the corresponding Views APIs; never `isTablet`.
- Test 360dp (small phones), compact/medium/expanded/large breakpoints, portrait and landscape,
  and fold/unfold postures.
- Preserve feature parity and state across configuration changes.

Reference: [Adaptive layouts](https://developer.android.com/design/ui/mobile/guides/layout-and-content/adapt-layout),
[Window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes).

## Edge-to-edge and system bars

- Apps targeting Android 15+ are **edge-to-edge enforced**: the status bar is transparent and
  content draws behind it; calling `enableEdgeToEdge()` keeps older versions consistent.
- Handle insets (`WindowInsets.systemBars`, `displayCutout`, `ime`, `gesture`) instead of
  fixed padding.
- Keep the gesture navigation bar transparent; do not paint a background behind it.
- Do **not** put touch targets or drag gestures under the system gesture insets.
- Protect legibility over imagery with a gradient/scrim, not an opaque bar.
- Account for the keyboard (IME) and display cutouts.

Reference: [System bars](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars),
[Edge-to-edge design](https://developer.android.com/design/ui/mobile/guides/layout-and-content/edge-to-edge).

## Accessibility

- **TalkBack**: every non-text control needs a label (`contentDescription` or Compose
  semantics); decorative images are `null`; group related elements.
- **Targets**: ≥48×48dp, ≥8dp apart, even when the icon is smaller.
- **Text**: ≥12sp body; scales to the user's setting without clipping; 45–75 characters per
  line.
- **Contrast**: 4.5:1 text, 3:1 large text and non-text.
- **Motor**: support Switch Access and Voice Access; never make a gesture the only path — offer
  an accessible action.
- **Vision**: support high contrast, bold text, and remove animations; do not use color alone.
- **Audio**: captions/transcripts; do not rely on sound alone.
- Test with TalkBack, Accessibility Scanner, and at the largest font size.

Reference: [Accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility).

## Icons and imagery

- Use **Material Symbols** (variable font): weight, fill, grade, and optical size adapt to text
  and theme.
- Use filled variants for selected/active states and outlined for idle, consistently.
- Keep icon buttons at least 48dp even when the glyph is 24dp.
- Use vector drawables; provide density-appropriate bitmaps only when vector is unsuitable.
- Decorative imagery gets `contentDescription = null`; meaningful imagery gets a description.

Reference: [Material Symbols](https://m3.material.io/styles/icons/overview).

## Writing

- Concise, specific, action-oriented labels (verbs for buttons).
- Errors next to the field: what happened, why, what to do.
- Sentence case is the common Material/Android convention; whatever you choose, apply it
  consistently.
- Avoid jargon, idioms, and "we"; localize with the product.
- Notification text: short title, one clear sentence, no sensitive data in previews.

Reference: [Writing](https://m3.material.io/foundations/content-design/style-guide/ux-writing-best-practices).
