# Patterns

Flow-level guidance. Fetch the linked page for current wording:
`https://developer.android.com/<path>.md`.

## Navigation and back

Android has three distinct navigation concepts; conflating them is a common defect:

- **Back** — moves backward through history. It is owned by the system: the back button, the
  back gesture, or predictive back. Never draw an in-app back arrow for this.
- **Up** — moves up one level in the hierarchy. Use the up arrow in the app bar on child views,
  and only when the parent exists.
- **Parent destinations** — top-level sections exposed by the navigation bar, rail, or drawer.

Rules:

- Bottom **navigation bar**: 3–5 primary destinations, always present on parent views, labels
  plus icons. Never overflow into a "More" item.
- At **medium** widths, prefer a navigation rail; at **expanded** widths, a navigation drawer
  (or a rail that expands). Keep the content pane readable.
- **Tabs** are for sibling views within a destination, attached to the app bar.
- The **top app bar** holds the title, navigation icon (up, drawer, or none), and actions;
  modal surfaces use a close icon instead.
- Preserve state when navigating back; the back stack should return exactly where the person
  was.
- Deep links land on the right content and have a sensible back stack.

**Predictive back**: opt in with `android:enableOnBackInvokedCallback="true"`. During the
gesture, preview the destination (scale/fade the current surface); if the person releases
before the commit threshold, restore the original state. For full-screen surfaces the
fade-through threshold is 35% — at that point the exiting surface has faded out and the entering
one begins. Do not put drag targets under the back-gesture edge insets.

Reference: [Predictive back](https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back),
[Navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns).

## Notifications

- Ask for notification permission **in context** and explain the value; do not prompt at first
  launch for non-essential notifications.
- Use **channels** per kind of notification, with the correct importance; one channel for
  everything defeats the user's controls.
- Use the right template: standard, big text, big picture, progress, media, messaging, call.
- Messaging apps use `MessagingStyle`, direct reply, conversation shortcuts, and bubbles.
- Group related notifications; set timeouts for transient ones; keep persistent only for ongoing
  events.
- Actions perform a useful task without opening the app; do not add an action that only opens
  the app.
- Never use notifications for ads, cross-promotion, or unrelated products — Play prohibits it.
- Keep sensitive content out of lock-screen previews; respect the user's sensitivity setting.
- Handle stale notifications: update or cancel when the underlying state resolves.

Reference: [Notifications](https://developer.android.com/design/ui/mobile/guides/home-screen/notifications).

## Permissions

- Request the minimum, at the moment of use, with a short rationale.
- Explain the benefit before the system dialog; never block the whole app on a permission that
  only one feature needs.
- Degrade gracefully: a denied permission must leave the rest usable.
- Handle "don't ask again" with a path to Settings.
- Review Play's permissions policy before adding sensitive access.

Reference: [Permissions](https://developer.android.com/guide/topics/permissions/overview).

## Settings

- Ship defaults that work; settings are for exceptions.
- Put frequently changed, context-specific options in the flow where they matter; put global,
  rarely changed options in a settings screen.
- Use the system Settings app only for the most rarely changed, system-level items.
- Keep a consistent settings structure: overview → subsection; list rows with a clear state.
- Dependencies between settings should be explicit (a setting that requires another is disabled
  or hidden with an explanation).
- Label by outcome, not implementation ("Download over Wi-Fi", not "Use Wi-Fi only mode flag").

Reference: [Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings).

## State restoration and lifecycle

- Preserve editable state, scroll position, and navigation state across rotation, fold/unfold,
  and window resize.
- Survive process death: persist what matters and restore it.
- On return from Recents, restore the exact last state.
- After a long absence, restore the prior state or start from a sensible default — either is
  acceptable, but choose deliberately.
- Do not lose user input because a configuration change recreated the screen.

Reference: [Core app quality — navigation](https://developer.android.com/docs/quality-guidelines/core-app-quality).

## Sharing

- Use the Android **sharesheet** and direct-share targets; do not build a custom share grid.
- Provide the right MIME types and a preview when the system supports it.
- Respect the user's chosen targets and ranking.

Reference: [Sharing](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns).

## Picture-in-picture and multitasking

- Video and live content should support PiP with polished enter/exit transitions.
- In multi-window, keep controls reachable and content readable at compact widths.
- Handle focus changes and pause/resume correctly.

Reference: [Picture-in-picture](https://developer.android.com/design/ui/mobile/guides/home-screen/picture-in-picture).

## Widgets

- Widgets are glanceable: one job, a few data points, a clear tap target into the app.
- Use canonical widget layouts and size classes; test every supported size.
- Provide configuration only when needed; sensible defaults otherwise.
- Keep updates efficient and predictable.

Reference: [Widgets](https://developer.android.com/design/ui/mobile/guides/widgets).

## Onboarding

- Keep it short, skippable, and tied to the first real task.
- Do not repeat it on later launches; make help findable.
- Ask permissions during onboarding only when the app cannot function without them; otherwise
  ask in context.

Reference: [Quality — user experience](https://developer.android.com/quality/user-experience).

## Search

- Use a search bar (M3) with a clear placeholder, suggestions, and recent queries where useful.
- Results update as people type when cheap; otherwise show a clear search action.
- Rank relevant results first; offer filters for broad corpora.

Reference: [Search](https://m3.material.io/components/search/overview).
