# Review checklist

Use this for a formal audit. Report findings, not a rewritten design. Every finding gets a
severity, evidence, fix, and a link to the guideline (and a quality ID when one exists).

## Severity

| Level | Meaning | Examples |
|---|---|---|
| **Blocker** | People cannot complete the task, or the app violates a Play requirement. | Touch target <48dp; unlabeled icon button; content under the status bar; back gesture broken; contrast 2:1. |
| **Major** | The task works but is error-prone, inaccessible for a group, or clearly non-adaptive. | Letterboxed on tablets; no dark theme; state lost on rotation; navigation bar with 6 items. |
| **Minor** | Friction or inconsistency; the task still succeeds. | Inconsistent corner radii; non-Material dialog; labels not parallel. |
| **Nit** | Polish. | Slightly off 8dp spacing. |

## How to test

- **TalkBack**: traverse every screen; controls are announced with a label, role, and state;
  decorative images are skipped; traversal order is logical.
- **Font scale**: set the largest font size (and largest display size); nothing clips, overlaps,
  or becomes unreachable; body ≥12sp at default.
- **Contrast**: measure text (4.5:1) and large text/icons/surfaces (3:1) in light, dark, and
  high-contrast themes.
- **Window sizes**: 360dp, 600dp, 840dp, 1200dp+, portrait and landscape; rotate at least three
  times; fold/unfold on a foldable; resize a freeform window.
- **Back**: hardware/gesture back from every screen; opt in to predictive back and verify the
  preview and cancel; verify up ≠ back.
- **State**: enable "Don't keep activities", background and return; kill and relaunch; verify
  editable state, scroll, and navigation survive (or restore sensibly).
- **Insets**: enable gesture navigation and a display cutout; verify no control sits under the
  gesture area, status bar, or cutout; keyboard does not cover the focused field.
- **Notifications**: trigger every type; check channel, importance, grouping, actions, lock-screen
  preview, and that nothing promotional is sent.
- **Quality IDs**: run the matching core-quality test (`T-*`) rather than eyeballing.

## Checklist

### Accessibility

- [ ] Every target ≥48dp and ≥8dp apart, including icon buttons.
- [ ] Body text ≥12sp; text scales to 200% without clipping or overlap.
- [ ] TalkBack labels on all non-text controls; decorative images `null`; logical grouping.
- [ ] Contrast 4.5:1 text, 3:1 large text and non-text, in light, dark, and high contrast.
- [ ] No meaning conveyed by color alone.
- [ ] Every action reachable without a gesture-only path; accessibility actions provided.
- [ ] Reduced motion / remove animations honored; no flashing content.

### Layout and adaptivity

- [ ] 8dp grid; 16dp compact margins; no fixed heights around scalable text.
- [ ] Works at 360dp, 600dp, 840dp, and large/extra-large widths.
- [ ] Fold/unfold and rotation preserve feature parity and state; no letterboxing.
- [ ] Canonical layout used at expanded widths (list-detail, supporting pane, feed).
- [ ] Navigation switches bar → rail → drawer by width, not device type.
- [ ] Text blocks 45–75 characters; content readable at large widths.

### Edge-to-edge and navigation

- [ ] Content draws edge-to-edge and respects system bar, cutout, IME, and gesture insets.
- [ ] Gesture navigation bar transparent; no background painted behind it.
- [ ] No touch targets or drag gestures under the gesture insets.
- [ ] System back works everywhere; predictive back previews and cancels correctly.
- [ ] Up arrow only for hierarchy; no custom back button.
- [ ] Navigation bar 3–5 destinations; tabs for siblings; app bar for title/actions.

### Visual and theming

- [ ] Color roles/tokens, not hex; light, dark, and high-contrast themes all intentional.
- [ ] Dynamic color supported with a custom fallback scheme.
- [ ] Type uses the Material 3 scale and `Typography` roles.
- [ ] Shape uses the theme's shape roles; morph only for meaningful state changes.
- [ ] Elevation uses tonal surfaces consistently; no arbitrary shadows.
- [ ] Icons from Material Symbols with consistent fill/weight; crisp at all densities.

### Components and content

- [ ] Material components used instead of custom look-alikes.
- [ ] One primary action per screen; destructive actions marked and confirmed.
- [ ] Text fields have visible labels, helper text, and inline errors.
- [ ] Empty, loading, error, and offline states are designed.
- [ ] Copy is concise, specific, and localizable; errors say what to do.

### Notifications, settings, permissions

- [ ] Notification channels, importance, grouping, and actions are correct; no promotions.
- [ ] Permission requested in context with a rationale; denial degrades gracefully.
- [ ] Settings have sensible defaults and correct device-vs-in-app placement.
- [ ] Lock-screen previews do not leak sensitive data.

### Play quality

- [ ] Core-quality IDs relevant to the screen pass (or are listed as unverified).
- [ ] Adaptive tier stated; gaps to the next tier listed.
- [ ] Form-factor quality guidelines checked where applicable.

## Report template

```
## Android design review — <screen/flow> — <form factor(s)>

**Blockers**
1. <finding> — <evidence> — <fix> — <quality ID / doc link>

**Major**
…

**Minor / Nits**
…

**Quality**
- Core IDs passing: …
- Adaptive tier: <3/2/1>; gaps: …

**Passed**
- …

**Unverified**
- <what could not be tested, and why>
```

Cite pages as `https://developer.android.com/<path>` (append `.md` to fetch the text) or
`https://m3.material.io/components/<slug>`.
