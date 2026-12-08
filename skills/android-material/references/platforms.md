# Platforms

Design for the window, posture, input, and distance — not for a device name. Fetch the platform
page at `https://developer.android.com/design/ui/<family>/...md`.

## Phone

- Compact width (<600dp) in portrait; medium width and compact height in landscape.
- One-handed reach matters: primary actions near the bottom, navigation in the navigation bar.
- Respect edge-to-edge insets; no controls under the status bar, cutout, or gesture area.
- Standard back and predictive back; no custom back button.
- 48dp targets, 12sp minimum body text, 16dp side margins.
- Test small phones (360dp) and large phones; test font scale at 200%.

References: [Mobile design](https://developer.android.com/design/ui/mobile),
[Layout basics](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-basics).

## Tablet and foldable

- Medium and expanded widths; resizable windows and split-screen.
- Use canonical layouts: list-detail, supporting pane, feed. Do not stretch a phone layout.
- Handle **postures**: book, tabletop, flat; and fold/unfold without losing state or features.
- Keep panes readable: a two-pane layout on a compact-height window is wrong even at medium width.
- Support keyboard, pointer, and stylus where they add value; do not require them.
- Multitasking: drag and drop, and continuity when the window resizes.

References: [Adapt layouts](https://developer.android.com/design/ui/mobile/guides/layout-and-content/adapt-layout),
[Adaptive apps](https://developer.android.com/develop/adaptive-apps),
[Adaptive quality](https://developer.android.com/docs/quality-guidelines/adaptive-app-quality).

## Desktop and ChromeOS

- Large and extra-large widths; resizable, multi-window, keyboard- and pointer-first.
- Provide window controls and predictable resizing; content reflows instead of stretching.
- Support keyboard navigation, focus rings, and standard shortcuts.
- Hover and context menus are expected; touch is secondary.
- ChromeOS: phone-style apps run in a window — test resizing and mouse input.
- Large-screen layouts get a navigation rail or drawer, not a bottom bar.

## Wear OS

- Glanceable, standalone, seconds-long interactions; one or two tasks.
- Surfaces: watch face complications, tiles, notifications — often more used than the app.
- Inputs: touch, rotating crown, voice, hardware buttons; support offline use.
- Round displays: keep critical content within the safe circle; test in both round and square.
- Text and targets scale up; keep labels short.
- Quality tiers: adaptive-ready, optimized, differentiated.

References: [Wear principles](https://developer.android.com/design/ui/wear/guides/get-started/design-for-wearables/principles),
[Wear quality](https://developer.android.com/docs/quality-guidelines/wear-app-quality).

## TV

- 10-foot UI: large type, few choices per screen, strong focus states.
- D-pad navigation with instant, obvious focus feedback; no touch gestures.
- Content first; avoid dense text and small controls.
- TV is communal: be careful with personal data and accounts on screen.
- Keep content inside the overscan-safe area.
- Leanback patterns: browse → detail → play, with predictable back behavior.

Reference: [Design for TV](https://developer.android.com/design/ui/tv),
[TV quality](https://developer.android.com/docs/quality-guidelines/tv-app-quality).

## XR (headsets and glasses)

- Comfort first: place primary content within about a **41° field of view**; avoid forcing head
  or neck movement.
- Home Space apps launch about **1.75m** from the person; panels default to **32dp** rounded
  corners and depth behaviors.
- Targets: **56×56dp** recommended, 48dp visual affordance, 8dp minimum spacing.
- Use Material 3 components and adaptive layouts; spatial UI is an enhancement, not a rewrite.
- Test readability at distance and angle, contrast in varied lighting, and motion comfort.
- XR glasses (augmented) favor short, glanceable, context-anchored content.

Reference: [XR visual design](https://developer.android.com/design/ui/xr/guides/visual-design),
[XR quality](https://developer.android.com/docs/quality-guidelines/android-xr).

## Android for Cars

- Driving safety is the constraint: use the Car App Library templates, not custom screen
  layouts, for driving apps.
- Glanceable, high-contrast, large targets; minimize text and interaction depth.
- Voice is a first-class input; support it for core tasks.
- Parked and passenger experiences can be richer, but must be clearly separated from driving.
- Respect driver-distraction rules and the platform's template restrictions.

Reference: [Android for Cars design](https://developer.android.com/design/ui/cars),
[Car quality](https://developer.android.com/docs/quality-guidelines/car-app-quality).
