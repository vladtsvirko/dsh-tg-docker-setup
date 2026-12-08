# Components

Use Material 3 components and let the theme drive color, type, and shape. Google's quality
guidelines explicitly prefer Material components over custom ones for consistency.

Fetch a component's page at `https://m3.material.io/components/<slug>/overview` (human-facing;
the site is JavaScript-only) or the Compose catalog at
`https://developer.android.com/develop/ui/compose/designsystems/material3.md`.

## Action

| Component | Slug | Use | Key rule |
|---|---|---|---|
| Buttons | `buttons` | Primary, secondary, and tertiary actions | Filled = highest emphasis; text = lowest; one primary action per view. |
| Icon buttons | `icon-buttons` | Compact actions in bars and lists | Always give an accessibility label; 48dp target even with a 24dp icon. |
| FAB | `floating-action-button` | The single most important action on a screen | One per screen; does not replace navigation. |
| Extended FAB | `extended-fab` | FAB with a text label | Use when the icon alone is ambiguous. |
| FAB menu | `fab-menu` | A few related primary actions | Short list; do not hide essential actions behind it. |
| Button groups | `button-groups` | Related actions or selection | Standard vs connected variants; keep labels parallel. |
| Split button | `split-button` | A default action plus alternatives | The default must be the safe, common choice. |

## Containment

| Component | Slug | Use | Key rule |
|---|---|---|---|
| Cards | `cards` | Grouping related content and actions | Use elevation or outline, not both arbitrarily; one card = one topic. |
| Dialogs | `dialogs` | Critical decisions or blocking information | Keep short; actions are specific verbs; destructive actions are marked. |
| Bottom sheets | `bottom-sheets` | Secondary tasks and options from the bottom edge | Standard vs modal; drag handle and dismiss affordance. |
| Side sheets | `side-sheets` | Secondary surfaces at medium+ widths | Do not cover the only navigation. |
| Carousel | `carousel` | Browsing a set of visual items | Keep items scannable; do not auto-advance essential content. |
| Tooltips | `tooltips` | Explaining an unfamiliar icon | Short; never the only label. |
| Dividers | `divider` | Separating list content | Prefer spacing before adding a line. |
| Lists | `lists` | Homogeneous rows | One item per row; leading/trailing slots stay consistent. |

## Communication

| Component | Slug | Use | Key rule |
|---|---|---|---|
| Badges | `badges` | Counts and status on an icon | Small numbers only; never the sole carrier of critical information. |
| Progress indicators | `progress-indicators` | Determinate/indeterminate work | Show determinate when progress is known. |
| Loading indicator | `loading-indicator` | M3 Expressive loading state | Use for short waits; pair with content skeletons where possible. |
| Snackbars | `snackbar` | Brief, low-priority feedback | One action max; do not stack; do not use for errors that need a decision. |

## Navigation

| Component | Slug | Use | Key rule |
|---|---|---|---|
| Navigation bar | `navigation-bar` | 3–5 top-level destinations on compact widths | Always visible on parent views; icon + label. |
| Navigation rail | `navigation-rail` | Top-level destinations at medium widths | A small, stable set; keep labels visible for the active item. |
| Navigation drawer | `navigation-drawer` | Top-level destinations at expanded widths | Modal or standard; keep the hierarchy shallow. |
| Tabs | `tabs` | Sibling views within a destination | A small set of siblings; primary vs secondary; attached to the app bar. |
| Top app bar | `app-bars` | Title, navigation icon, actions | Variants: small, medium, large, flexible; one title. |
| Bottom app bar | `app-bars` | Actions anchored to the bottom | Do not duplicate the navigation bar. |
| Toolbars | `toolbars` | Contextual actions (M3 Expressive) | Few, relevant actions; overflow the rest. |
| Search | `search` | Finding content | Search bar with suggestions; results as you type when cheap. |

## Selection

| Component | Slug | Use | Key rule |
|---|---|---|---|
| Checkbox | `checkbox` | Multiple independent choices | Label clickable; indeterminate state where relevant. |
| Radio button | `radio-button` | One choice from a small set | Pre-select a sensible default; do not use for on/off. |
| Switch | `switch` | Immediate on/off setting | Applies immediately; never require a Save. |
| Chips | `chips` | Filters, input tokens, suggestions | Assist, filter, input, suggestion variants — pick by purpose. |
| Segmented buttons | `segmented-buttons` | 2–5 mutually exclusive options | Keep labels short; not for navigation. |
| Sliders | `sliders` | Continuous values | Show the value; provide a precise input alternative. |

## Text input

| Component | Slug | Use | Key rule |
|---|---|---|---|
| Text fields | `text-fields` | Free text | Visible label, helper text, inline error; correct keyboard type. |
| Scroll fields | `scroll-fields` | Long option sets (M3 Expressive) | Keep the selected value visible. |
| Date picker | `date-pickers` | Choosing a date | Use the system picker; validate ranges inline. |
| Time picker | `time-pickers` | Choosing a time | Respect the user's 12/24-hour setting. |

## Rules that prevent most component defects

1. Use the Material component, not a custom look-alike; Play quality prefers it and it carries
   accessibility, ripple, and theme behavior.
2. One primary action per screen; secondary actions are visually quieter.
3. Every icon-only control has a label; every control has a pressed, disabled, and focused state.
4. Destructive actions are marked (error color) and confirmed when irreversible.
5. Empty, loading, error, and offline states are part of the component spec.
6. Use theme color roles, type roles, and shape roles — no literals.
7. Test every component at the largest font size, in dark theme, and with TalkBack.
8. Components in a bar must not sit under system gesture insets.
