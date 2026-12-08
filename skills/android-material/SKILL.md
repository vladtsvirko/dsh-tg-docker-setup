---
name: android-material
description: Apply Google's Android design guidance and Material 3 (M3 Expressive) when designing, reviewing, or auditing Android UI — phones, tablets, foldables, Wear OS, TV, XR, Auto, ChromeOS — covering layout, color, type, components, accessibility, and Google Play quality checks.
whenToUse: Use when the user asks for an Android app or screen, Material 3 / Material You / M3 Expressive styling, a design review against Google's guidelines, Jetpack Compose or View UI decisions, adaptive or edge-to-edge layouts, or Google Play app-quality checks.
---

# Android design and Material 3

Google's vendor guidance comes in three layers, all public:

| Layer | What it governs | Source |
|---|---|---|
| **Android design** | Platform conventions: navigation, system bars, adaptive layout, notifications, accessibility | <https://developer.android.com/design> |
| **Material 3** | The visual system: color, type, shape, motion, components (current evolution: **M3 Expressive**) | <https://m3.material.io> |
| **Play quality** | The auditable quality bar Google uses for featuring and review | <https://developer.android.com/quality> |

A design that looks Material but ignores the platform layer (back, insets, adaptive) is still
wrong. A design that follows the platform but not Play quality is still risky to ship.

## Three modes

| Mode | Do |
|---|---|
| **Design** | Start from the form factor and window size class, then platform patterns, then Material 3 components and tokens. Produce a screen spec a Compose developer can build. |
| **Review** | Audit against the checklist at the end plus the Play core-quality IDs. Report *what*, *why*, *fix*, and the doc link. Treat accessibility and navigation failures as blockers. |
| **Implement** | Prefer Compose Material 3 (`androidx.compose.material3`) and system components over pixel copies. Use theme roles (`MaterialTheme.colorScheme`, `typography`, `shapes`) instead of literals. |

## Fetch the current guidance first

Every Android doc has a Markdown twin. Append `.md` (the docs' own links use `.md.txt`):

```
https://developer.android.com/<path>.md
```

- Section indexes: `https://developer.android.com/design/llms.txt`,
  `.../quality/llms.txt`, `.../design/ui/mobile/llms.txt`.
- The `llms.txt` files list titles and `.md.txt` URLs — use them to find the right page.

**Material 3 is different:** `m3.material.io` is an Angular app that renders only with
JavaScript, so fetching a page returns a shell. Use m3 for human-facing links and component
names; take exact rules from `developer.android.com` (the Compose Material 3 page and the
design guides) and say when a specific m3 spec is unverified.

Why fetch: the guidance moves. M3 Expressive (2025+) added research-backed changes to theming,
components, motion, and type and complements the Android 16 visual style; edge-to-edge became
enforced for apps targeting Android 15; window size classes gained large and extra-large
breakpoints. Pre-Expressive Material 2 memory is stale.

## What Google means by quality

Play's four pillars, used for featuring decisions:

1. **Core value** — useful or fun.
2. **User experience** — easy to use; the design guidelines live here.
3. **Technical quality** — stable, fast, efficient, well-sized.
4. **Privacy and security** — safe by design.

The design checklist in this skill covers pillar 2 and the parts of 3–4 that surface in UI
(permissions, notifications, data handling). [references/quality.md](references/quality.md)
maps the rest.

## Platform fit

| Platform | Primary input | Design center of gravity | Avoid |
|---|---|---|---|
| Phone | Touch, one hand | Compact width (<600dp), thumb reach, quick tasks | Desktop density; targets under 48dp |
| Tablet / foldable | Touch, keyboard, pointer, stylus | Medium/expanded widths, canonical layouts, posture changes | Stretched phone layout; ignoring fold state |
| Desktop / ChromeOS | Pointer + keyboard | Large/extra-large widths, resizable windows, menus, shortcuts | Touch-only assumptions |
| Wear OS | Touch, crown, voice | Seconds-long tasks, tiles and complications, offline | Multi-step flows on the watch |
| TV | D-pad remote | 10-foot UI, focus, few choices, large type | Dense text; touch gestures |
| XR | Gaze, hands, controller | Comfort, 56dp targets, ~41° field of view | Content that forces neck movement |
| Auto | Touch, voice, hardware | Glanceable, template-driven, driving-safe | Complex custom UI while driving |

Per-platform detail: [references/platforms.md](references/platforms.md).

## Non-negotiables

### Units and density

- **dp** for layout, **sp** for text; never px in specs.
- Provide vector drawables and density-appropriate assets; test at 360dp and at the largest
  supported width.
- Baseline grid: **8dp** for layout, components, and spacing; **4dp** for icons and type.
  Compact-screen margins are typically **16dp**.

### Targets

- Every touch target is at least **48×48dp**, even when the visible icon is smaller.
- In XR, 56×56dp is the recommended target, with a 48dp visual affordance.
- Leave at least 8dp between adjacent targets.

### Typography

- Body text is never smaller than **12sp**.
- Use the Material 3 type scale rather than ad-hoc sizes:

| Role | Size / line |
|---|---|
| displayLarge / Medium / Small | 57/64, 45/52, 36/44 |
| headlineLarge / Medium / Small | 32/40, 28/36, 24/32 |
| titleLarge / Medium / Small | 22/28, 16/24, 14/20 |
| bodyLarge / Medium / Small | 16/24, 14/20, 12/16 |
| labelLarge / Medium / Small | 14/20, 12/16, 11/16 |

- Let fonts scale with the user's font-size setting; reflow rather than clip.
- Keep text blocks to **45–75 characters** per line.

### Contrast

- **4.5:1** for small text.
- **3:1** for large text (18pt+, or 14pt+ bold) and for non-text UI such as icons and surfaces.
- Check light, dark, and increased-contrast themes; never encode meaning in color alone.

### Layout and adaptivity

Window size classes (width; height is classified separately):

| Class | Width |
|---|---|
| Compact | < 600dp |
| Medium | 600–839dp |
| Expanded | 840–1199dp |
| Large | 1200–1599dp |
| Extra-large | ≥ 1600dp |

- Design **by available window size**, not by device type — never `isTablet` logic.
- Use canonical layouts: list-detail, supporting pane, feed.
- Preserve feature parity and state across rotation, fold/unfold, and window resize; no
  letterboxing.
- Test compact (360dp), medium, expanded, and large/extra-large.

### Edge-to-edge and system bars

- Apps targeting Android 15+ are edge-to-edge by default: content draws behind the status and
  navigation bars. Handle insets with `WindowInsets`, not hard-coded padding.
- Keep the gesture navigation bar transparent; do not add a background to it.
- Never place touch targets or drag gestures under the system gesture insets.
- Use `enableEdgeToEdge()` for backward compatibility; protect legibility over imagery with a
  scrim or gradient.

### Navigation and back

- Rely on the **system back** gesture/button; do not draw an in-app back button.
- Support **predictive back** (opt in via `android:enableOnBackInvokedCallback`) so people can
  preview the destination before committing.
- Distinguish **up** (hierarchy) from **back** (history): use an up arrow only to move up a
  level, never as a substitute for back.
- Bottom navigation bar: **3–5 destinations**, primary destinations only, always present on
  parent views. Use a navigation rail at medium widths and a drawer at expanded widths.
- Tabs for sibling views; app bars for title and actions.

### Color and themes

- Assign **color roles** (primary, on-primary, primary-container, surface, on-surface,
  outline, error…) and tokens, never hard-coded hex.
- Support light and dark themes, and dynamic color (Material You) on Android 12+, with a
  custom fallback scheme when dynamic color is unavailable.
- Do not mix multiple dynamic sources in one view.

### Accessibility

- Label every non-text control for TalkBack; set decorative images to `null`.
- Group related elements so screen-reader traversal is logical.
- Support Switch Access, Voice Access, and full keyboard navigation; never make a gesture the
  only way to complete an action.
- Respect font scale, bold text, high contrast, and remove-animations settings.

### Writing

- Concise, specific labels; verbs for actions.
- Error messages say what happened and what to do, next to the field.
- Avoid jargon; localize with the product, not around it.

## Patterns

- **Notifications**: use channels with the right importance; ask permission in context; group
  related notifications; provide actions; never use notifications for ads or cross-promotion.
- **Permissions**: request the minimum, in context, with a rationale; degrade gracefully when
  denied.
- **Settings**: sensible defaults; only rarely changed options in settings; distinguish
  device-level from in-app settings; use the system Settings app only for the most rarely
  changed items.
- **State restoration**: survive process death and relaunch; restore the last state on
  Recents, or a sensible default after a long absence.
- **Sharing**: use the Android sharesheet and direct-share targets, not a custom grid.
- **Picture-in-picture** for video; **widgets** for glanceable data with canonical layouts.
- **Onboarding**: brief, skippable, tied to the first real task.

Details: [references/patterns.md](references/patterns.md).

## Components

Use Material 3 components and let the theme drive them.

| Need | Components |
|---|---|
| Action | Buttons (filled, tonal, outlined, text), icon buttons, FAB / extended FAB / FAB menu, button groups, split button |
| Containment | Cards, dialogs, bottom sheets, side sheets, carousels, tooltips, dividers |
| Communication | Badges, progress and loading indicators, snackbars |
| Navigation | Navigation bar, rail, drawer, tabs, top app bar, bottom app bar, search |
| Selection | Checkbox, radio button, switch, chips, segmented buttons, sliders |
| Text input | Text fields, search bar, date/time pickers |

Full catalog with m3 slugs and rules: [references/components.md](references/components.md).

## Google Play quality checks

The core-quality IDs that surface in design review (full list in
[references/quality.md](references/quality.md)):

- Consistent experience on all form factors; background/foreground and sleep/lock resume.
- Display parity across orientations and fold states; fills the window; no state loss.
- Graphics crisp at all densities; line length 45–75 characters; light **and** dark theme.
- Standard back navigation (button and gesture); state preserved across back/recents.
- Notifications relevant, channeled, grouped, actionable, and non-promotional.
- Touch targets ≥48dp; contrast 4.5:1 / 3:1; content descriptions on non-text elements.
- Adaptive tiers: basic (adaptive-ready), optimized, differentiated.

## iOS-to-Android anti-patterns

Porting an iOS design one-to-one is the most common vendor-guideline failure:

- iOS bottom tab bar copied as an Android tab bar: use a navigation bar (3–5 destinations) and
  a top app bar instead.
- Text **Cancel/Done** in the app bar where Android expects a close/up icon.
- A custom back button in the app bar instead of system back.
- Segmented control where Android uses tabs; action sheet where Android uses a bottom sheet;
  iOS share sheet instead of the Android sharesheet.
- 44pt targets (Android minimum is 48dp), iOS-style type, or a large title on every screen.
- Ignoring edge-to-edge insets, predictive back, and fold/posture changes.

## Review checklist

1. Targets ≥48dp with ≥8dp spacing.
2. Body text ≥12sp; type scale respected; text scales without clipping.
3. Contrast 4.5:1 / 3:1 in light, dark, and high-contrast themes.
4. Color roles and tokens, not hex; dynamic color has a fallback.
5. TalkBack labels, grouping, and decorative images handled.
6. 8dp grid and 16dp compact margins; no fixed dp around scalable text.
7. Compact, medium, expanded, and large layouts all work; no `isTablet` branching.
8. Rotation and fold/unfold preserve state and parity; no letterboxing.
9. Edge-to-edge with correct insets; no targets under gesture insets.
10. System back works; predictive back supported; up ≠ back.
11. Navigation bar 3–5 items; rail/drawer at larger widths.
12. Notifications: channels, permission timing, grouping, actions, no promotions.
13. Settings and permissions follow context and defaults.
14. Line length 45–75 characters; text readable at 200% font scale.
15. No iOS conventions copied by accident; no custom back or fake system bars.

Formal audit: [references/review-checklist.md](references/review-checklist.md).

## When the target is not native Android

- **Web app**: Material 3 has web implementations, but the enforceable baseline is WCAG 2.2 AA.
  Keep the same principles (48px-ish targets, 4.5:1, reduced motion); do not fake Android
  chrome on desktop.
- **Compose Multiplatform / Flutter**: the same guidance applies; use the platform-adaptive
  widgets so Android conventions are not overwritten by iOS ones.

## Companion: Google's own Android skills

Google's task-focused agent skills (edge-to-edge, adaptive layouts, Compose migration, Wear,
TV, XR, navigation, performance, security, Play policy) are installed alongside this one from a
pinned `android/skills` snapshot. They are complementary, not competing:

- **This skill** decides *what* the UI should be and audits it against vendor guidance (design
  and review modes).
- **The official skills** carry the *how* for their specific workflow (implementation steps,
  Compose APIs, migration procedures). When a task is an implementation task in their scope,
  load the matching official skill and follow it.
- The official skills are listed by their own names (`edge-to-edge`, `adaptive`,
  `migrate-xml-views-to-jetpack-compose`, `wear-compose-m3`, …). Their upstream is
  <https://github.com/android/skills> (Apache-2.0); the setup pins the commit in
  `vendor/android-skills/UPSTREAM.md`.

## References

| File | Load when |
|---|---|
| [references/foundations.md](references/foundations.md) | Deep detail on color, type, shape, motion, layout, insets, accessibility, writing. |
| [references/patterns.md](references/patterns.md) | Navigation, back, notifications, settings, permissions, state, sharing, widgets. |
| [references/components.md](references/components.md) | Choosing or specifying a Material 3 component. |
| [references/platforms.md](references/platforms.md) | Phone, tablet/foldable, desktop, Wear, TV, XR, Auto. |
| [references/quality.md](references/quality.md) | Play quality pillars, core-quality IDs, adaptive tiers, per-form-factor guidelines. |
| [references/review-checklist.md](references/review-checklist.md) | Running a formal audit, with severity and a report template. |

## Attribution

This skill summarizes and links Google's public design and quality documentation. Google owns
that content; do not paste long excerpts into code or docs. Link the page instead.
