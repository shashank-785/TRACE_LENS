# TRACE LENS design system

This file explains the visual and interaction rules behind the interface so changes stay consistent. Update it whenever tokens, components or layout rules change.

## Principles

1. **Whitespace first.** Content sits in few, large surfaces. A card is used only when it groups something the user acts on (the pull request list, the selected pull request, the findings). Summary numbers are plain text, not cards.
2. **One bold moment.** The overview hero shows a code change and the documentation line it contradicts, joined by a glowing trace. Everything else stays quiet.
3. **Honest by default.** Illustrations and the demo are labelled as samples. Findings are described as "evidence-backed", never as confirmed truth. The results page states whether a result was rule-based or AI-assisted.
4. **Real data only in live mode.** Sample numbers exist only inside the demo preview.
5. **Plain language.** Sentence case, active verbs, buttons that say what they do. "Connect repository" is used instead of "Analyze repository" because that button validates a repository and lists pull requests; analysis happens per pull request.

## Tokens (defined in `style.css`, `:root`)

| Token | Dark | Use |
| --- | --- | --- |
| `--bg` | `rgb(8, 7, 13)` | Page background |
| `--bg-2` | `rgb(17, 13, 25)` | Inputs, inset panels, sidebar gradient |
| `--card` | `rgb(23, 17, 33)` | Surfaces |
| `--purple` / `--violet` | `rgb(157, 78, 221)` / `rgb(190, 125, 255)` | Brand, glow, active states |
| `--primary` | `#8e42d6` | Primary button fill (white text, about 5:1 contrast) |
| `--text` / `--muted` | `rgb(248, 245, 255)` / `rgb(160, 151, 175)` | Text |
| `--ok` / `--warn` / `--danger` / `--low` | green / amber / red / periwinkle | Status and severity |

Light theme values live under `:root[data-theme="light"]`; every colour in components comes from tokens, so both themes share one set of rules.

Type: **Bricolage Grotesque** for headings, **Figtree** for interface text, **JetBrains Mono** only for code, file paths and diffs. No all-caps labels.

Radius: 16px surfaces, 12px controls, 999px pills. Spacing follows multiples of 4px; view content is capped at 1120px.

## Layout

* `.shell` is a two-column grid: a sticky sidebar (256px, 76px collapsed) and `.main`.
* Below 900px the sidebar becomes an off-canvas drawer opened from the top bar.
* The dashboard (`index.html`) shows one **view** at a time, chosen by the URL hash: `#overview`, `#pull-requests`, `#documentation`, `#settings`, `#demo`. Old links (`#livePullRequests`, `#liveDocumentation`) are mapped to the new views. Routing lives in `shell.js`.
* Analysis results and document upload are separate pages that share the same shell markup.

## Components

* **Buttons:** `.btn-primary` (one per screen area), `.btn-secondary`, `.btn-ghost`. Disabled buttons drop to 45% opacity.
* **Surfaces:** `.surface` with `.surface-head`.
* **Pull request rows:** `.pr-row` buttons inside a list; the selected row uses `aria-current="true"`.
* **Findings:** `<details class="finding sev-high|medium|low">`. Severity colour is also stated in text, so colour is never the only signal.
* **Skeletons:** `.skeleton` blocks shown while pull requests load and while analysis runs.
* **Empty states:** `.empty` with a title and one sentence that says what to do next.

## Motion

Motion is limited to: the trace line drawing once on the overview, findings revealing in sequence after an analysis completes, skeleton shimmer, and hover/focus transitions. All of it is disabled under `prefers-reduced-motion`.

## Accessibility

Visible focus rings on every control, `aria-live` status messages, `aria-current` on navigation and the selected pull request, labelled form fields, 44px minimum target height for primary controls, and no information conveyed by colour alone. Headings that receive focus after navigation use `tabindex="-1"` and show no ring.

## Changing the UI safely

* Element IDs are an API between HTML and the scripts (`live-dashboard.js`, `analysis-results.js`, `script.js`). Keep them when restyling.
* `backend/test/backend.test.js` asserts some HTML and script strings (for example `id="liveRepositoryForm"`, `id="demoDashboard" hidden`, "Document upload is unavailable"). Run the backend tests after editing markup.
* New frontend files must be added to `backend/src/routes/frontend.js`.

## Changelog

* **UI redesign:** new design system and sidebar shell; overview hero with the trace illustration; pull request workspace with search, filters and file and documentation lists; expandable findings with a rule-based or AI-assisted note; loading skeletons; demo preview condensed and clearly labelled; `shell.js` added. API calls and analysis behaviour are unchanged.
