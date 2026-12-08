# Google Play quality

Google's quality guidelines are the vendor's auditable bar. They are stricter than "it looks
Material" and are used for Play featuring decisions. Fetch the current pages:
`https://developer.android.com/quality.md` and `.../docs/quality-guidelines/core-app-quality.md`.

## Four pillars

| Pillar | What it means | Where design touches it |
|---|---|---|
| Core value | Useful or fun | Onboarding, empty states, core flow clarity |
| User experience | Easy to use; delightful when great | The design guidelines in this skill |
| Technical quality | Stable, fast, efficient, right-sized | Loading/error states, startup, jank |
| Privacy and security | Safe by design | Permission timing, data shown in notifications and previews |

A great app hits all four; a great-looking app that fails privacy or stability is not a great app.

## Core app quality — user-experience IDs

The page defines stable IDs (`Consistent_UX`, `Touch_Target_Size`, …) with matching tests. Use
them in audit reports so fixes are traceable.

### Usability

- `Consistent_UX` — consistent experience on every form factor and flow; interruptions
  (notification, call, network change) do not break it.
- `App_Switcher` — backgrounding and returning from Recents restores the flow.
- `Sleep_Resume` / `Lock_Resume` — pause/resume correctly on screen off and lock.

### User interface

- `Display_State_Parity` — portrait, landscape, folded, and unfolded expose the same features.
- `Fullscreen_Display` — fills the window; no letterboxing from configuration changes.
- `Orientation_Transitions` — rapid rotation/fold transitions keep state and render correctly.

### Visual quality

- `Graphic_Quality` — no distortion, blurring, or pixelation; vector drawables where possible.
- `Line_Length` — text blocks limited to **45–75 characters**.
- `Theme_Support` — light **and** dark themes, including web content in WebViews.

### Navigation

- `Back_Button_Nav` — standard back; no custom on-screen back prompts.
- `Back_Gesture_Nav` — gesture navigation for back and home.
- `State_Preservation` — state survives backgrounding, sleep, and relaunch; short absence
  restores exactly, long absence restores or starts from a sensible default.

### Notifications

- `Notification_Quality` — relevant, channeled, correctly prioritized, grouped, timed out,
  persistent only for ongoing events; no ads or cross-promotion.
- `Conversation_Quality` — `MessagingStyle`, direct reply, conversation shortcuts, bubbles.

### Accessibility

- `Touch_Target_Size` — at least **48dp**.
- `Visual_Contrast` — **3:1** large text and graphics; **4.5:1** small text (<18pt, or <14pt
  bold).
- `Content_Description` — every non-`TextView` UI element has a description.

## Adaptive app quality

Three tiers, each additive:

| Tier | Name | Requirement |
|---|---|---|
| 3 | Adaptive ready | Runs correctly at every window size and posture; no letterboxing, no lost state. |
| 2 | Adaptive optimized | Uses the extra space: two-pane/canonical layouts, navigation rail/drawer. |
| 1 | Adaptive differentiated | Deliberately better on large screens: multitasking, drag and drop, keyboard, continuity. |

Checklist pages: `.../adaptive-app-quality/tier-3.md`, `tier-2.md`, `tier-1.md`.

## Per-form-factor guidelines

| Form factor | Guidelines |
|---|---|
| Widgets | `.../quality-guidelines/widget-quality` |
| Wear OS | `.../quality-guidelines/wear-app-quality` |
| Android TV | `.../quality-guidelines/tv-app-quality` |
| Android for Cars | `.../quality-guidelines/car-app-quality` |
| Android XR | `.../quality-guidelines/android-xr` |
| PC games | `.../games/playgames/checklist` |

Each adds form-factor-specific requirements (sizing, focus, offline behavior, session handling)
on top of core quality.

## Functional, performance, privacy and security sections

The core page continues beyond UX: audio, video, sharing, background services, performance,
stability, SDKs, battery, permissions, data and files, backup/restore, identity, app components,
networking, WebViews, execution, cryptography, Play policies, store listing, and user support.
For a design review, read those sections when the screen touches the corresponding capability
(media, background work, permissions, sign-in) — they contain concrete requirements a visual
review would miss.

## Using quality in a review

1. Map each finding to a quality ID when one exists; otherwise to the design page.
2. Separate **Play-blocking** (policy, content descriptions, target size) from **featuring**
   (adaptive tier, polish).
3. State the tier the app currently meets and the next tier's gaps.
4. Do not claim a quality ID passes without running its test.
