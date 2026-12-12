# Mesora Blocks v2 work order

Dec 12, 2026 · @Eugene

## How to use this doc

This is the team plan and the brief for Claude Code. Each person owns one work package. Everyone works from the same shared contracts, so the parts can be built in parallel and joined later.

To hand a work package to Claude Code:

1. This file is the Markdown copy of the team's shared doc. When the doc changes, export it again and replace this file.
2. Start Claude Code in the repo with the prompt below, filling in your work package and name.
3. Review its survey and plan before letting it change code.

```text
Read docs/WORK_ORDER.md. You are working on <WP number and name>, owned by <name>.

Step 1: If docs/SURVEY.md does not exist yet, do the "Starting point" survey and write it there. Stop and show me the survey before changing any code.

Step 2: Propose a short plan for my work package: files you will add or change, how you will test it, and anything in the shared contracts you think needs to change. Wait for my approval.

Step 3: Build it on a branch named feat/<wp-slug>, in small commits with tests. Use the mocks from WP0 for any part owned by someone else. Never change files in shared/contracts without telling me first, because other teammates depend on them. Update docs/ as you go.
```

The roles below are a proposal until the team confirms them.

## Goal and scope

Mesora Blocks v2 lets a non-developer describe an app by voice, or show a picture of it, and get back a working full-stack app at a live URL, without ever seeing code. It builds on the current Mesora Blocks backend API builder.

Must have in v2:

- **Voice-first input.** One large record button. A small text box stays as a fallback for noisy places, people who can't speak, and demo-day failures.
- **Spoken follow-up questions.** The agent asks one short question at a time, by voice and on screen. Before building, it reads back a short summary of what it understood and asks for confirmation.
- **Full app generation.** Frontend plus backend, using the existing per-project SQLite sandbox, deployed to a preview URL.
- **Live preview in the centre of the workspace.** The built app is shown where code used to be.
- **Change by pointing.** Users circle parts of the preview or pin comments on them, say or type the change, and apply all their changes as one round.
- **Build from images.** Users can upload screenshots or photos of paper sketches, and the agent builds to match.
- **Self-checking.** The agent confirms the app builds, passes smoke tests and renders correctly before showing it.

Stretch goals, only after the above works:

- **WhatsApp:** send a text or voice note and get the app's URL back.
- **Local languages:** Twi first, then Ewe, for users who don't speak English.

Out of scope for v2: showing or editing code in the main UI (a hidden export or developer view is fine), payments inside generated apps, and custom domains for users.

## Starting point

v2 continues from the Prosit 2 code, which was copied with its history into this capstone repo, `nlp-group-3-capstone`. Prosit 2 itself stays frozen in `nlp-group-3-prosit-2`. What the team knows today:

- The agent runs on the Claude Agent SDK. The older hand-built `feat/agent-pipeline` branch is archived and should not be built on.
- Each generated project gets its own SQLite database, and generated code runs in a read-only sandbox with no network access.
- The Prosit Builder UI is the team's sample UI and the base for the v2 workspace.
- Eugene's solo prototype (`prototype-v0`) lives in his personal repo `eugene-sew/mesorablocks`. It can be used as a reference, but the team repo is the source of truth.

Before any code changes, Claude Code does this survey once and writes the results to `docs/SURVEY.md`:

1. Map the repo: frontend framework, backend framework, where the agent code lives, how projects are stored, and how generated APIs are run and served.
2. Describe the current agent loop: its tools, system prompts, and how the sandbox limits are enforced.
3. Check whether generated APIs are deployed anywhere today and how their URLs are produced.
4. List every UI panel that shows code, since v2 replaces these with the live preview.
5. Run the app locally and write the setup steps into the README if they are missing.
6. Propose a folder layout for v2, including a `shared/contracts` module, and list the main risks.
7. Stop and wait for review.

## Team roles

The work is split into four parallel work packages, one owner each, plus a shared first step. Eugene also leads integration, so the parts come together on `main` at every milestone. This split is a proposal: swap owners to match strengths before starting.

| Owner | Work package | Owns | Stretch |
| --- | --- | --- | --- |
| Eugene Sewor | WP1 Workspace and platform | Workspace UI, live preview, annotation layer, deploy and hosting, integration; WP5 publish safety | WP6 WhatsApp |
| Henry Kofi Brandoh | WP2 Voice pipeline | Speech-to-text, follow-up dialogue, read-back, text-to-speech | WP7 Twi and Ewe |
| Liza Aikins | WP3 Image to spec | Image and sketch upload, image-to-design-spec, comparison against the reference | WP7 Twi and Ewe (data and testing) |
| Henry Olletey | WP4 Build and edit engine | Spec-to-code generation, element IDs, applying change rounds, self-verification | Help with WP5 checks |
| Everyone | WP0 Contracts and mocks | Shared data shapes and mock services, done first | — |

Each owner reviews the pull requests that touch their area. Changes to `shared/contracts` need approval from everyone whose package uses that contract.

## Architecture and contracts

Every input, whether voice, text or image, is turned into one confirmed `AppSpec`. The build engine only ever reads specs and change requests, so the voice, image and WhatsApp channels can all plug into the same engine.

The main flow:

1. **Input:** a voice recording, typed text or uploaded images (WP1 captures them, WP2 and WP3 interpret them).
2. **Intent:** speech-to-text, follow-up questions, and image-to-design-spec produce a draft `AppSpec` (WP2, WP3).
3. **Confirm:** the agent reads back the spec and the user approves it (WP2).
4. **Build:** the Agent SDK generates the frontend and backend from the spec (WP4).
5. **Verify:** build, smoke tests, screenshots and, for image builds, comparison with the reference (WP4, WP3).
6. **Deploy:** a versioned preview URL (WP1).
7. **Preview and annotate:** the user circles or pins parts and records the change (WP1, WP2).
8. **Change round:** a `ChangeRequest` goes back to the build engine as targeted edits, and the flow returns to step 5 (WP4).

Shared contracts live in `shared/contracts` as TypeScript types plus JSON Schema, with example payloads. WP0 writes them first.

| Contract | What it carries | Produced by | Used by |
| --- | --- | --- | --- |
| `AppSpec` | App name and purpose, app type, pages, data entities and fields, user actions, style tokens, input source (voice, text or image), confirmation flag | WP2, WP3 | WP4 |
| `DesignSpec` | Layout regions, components, colours, fonts, spacing, which parts of the image to copy; merged into `AppSpec` | WP3 | WP2, WP4 |
| `ChangeRequest` | Project ID, base version, round number, and items: element IDs, box coordinates, cropped screenshot, instruction text, optional audio | WP1, WP2 | WP4 |
| `BuildResult` | Project ID, version, preview URL, screenshots, check results, a one-sentence summary to read aloud | WP4 | WP1, WP2 |
| `BuildEvent` | Status updates streamed to the UI: queued, building, checking, deploying, ready, failed | WP4, WP1 | WP1 |

Element ID rule: every meaningful element in a generated app carries `data-mesora-id="<page>.<component>.<n>"`. IDs must stay the same across edits unless the element is removed, because annotations depend on them.

WP0 also ships mocks: a fake speech-to-text that returns a fixed transcript, a fake build that returns a sample app and `BuildResult`, and a fake image-to-spec. Each owner can then work without waiting on the others.

## Frontend stack and design

The Mesora workspace and every generated app use the same frontend stack. That gives the build engine one target and gives the team one set of skills.

| Layer | Choice |
| --- | --- |
| Build tool | Vite |
| UI | React with TypeScript |
| Styling | Tailwind CSS. Colours, type, spacing and corner radii are design tokens (CSS variables) wired into the Tailwind config, never raw hex values in components |
| State | Zustand, with one store per feature area (recording, annotations, project and versions) rather than one global store |
| Charts | Chosen in WP0 (see below) |
| Data for generated apps | The existing per-project SQLite sandbox |

The chart library is picked in WP0 by building the same chart, styled with the design tokens, in the top two candidates:

- **Recharts:** React components drawing SVG, easy to style, and widely used, so the agent writes it reliably. This is the suggested default, because generated apps mostly need simple bar and line charts on small data.
- **Apache ECharts** (through `echarts-for-react`): better for large or complex datasets; use it only if a template needs that.
- **visx:** low-level building blocks with full control, but much more code for every chart.
- **Nivo:** good-looking defaults, but harder to bend to a custom design system.

Default design system: Eugene will share it (Apple-style). When it arrives, it goes in `docs/design/` as tokens, and both the workspace and generated apps use it by default. A user's own request for their app still overrides it.

Design rules: everything the platform builds follows the Unvibe guide by Koladele Olaitan, so generated apps don't look like AI templates. The order of authority is: the user's request for their app, then the team design system, then the Unvibe house rules, then its finish defaults. Where the design system conflicts with a rule (for example a warm colour), the design system wins, but contrast limits still apply. The rules that matter most for generated apps:

- No gradients, glowing blobs, glass cards, or emoji and sparkle icons.
- No small uppercase labels above headings, no rows of pill chips joined by dots, no decorative 01, 02, 03 numbering, no thick coloured left borders, no lines between every section.
- No default fonts such as Inter, Roboto, Poppins or Montserrat, unless the design system specifies them.
- Text passes WCAG AA, calculated not eyeballed: 4.5:1 for body text, 3:1 for large text and UI parts.
- The brand colour marks only the main action; most of the screen stays neutral.
- Animations last 150 to 400 ms, use only opacity and transform, and stop when the user has reduced motion turned on.
- Tap targets are at least 44 by 44 px, and every control has hover, pressed, focus, disabled and loading states.
- Buttons say what happens next ("Book a time", not "Submit"), and copy avoids hype words like "Unlock" or "Seamless".

WP4 adds these rules to the agent's system prompt and to its self-check: an automated design check that flags gradients, banned fonts, uppercase labels above headings and small tap targets, and calculates contrast for every text colour pair before a build counts as passing. The full guide is saved in the repo as `docs/design/unvibe.md`.

## Work packages

Each package lists the tasks for Claude Code and when the package counts as done. Rules for every package: work on its own branch, write tests, use the WP0 mocks for other people's parts, and keep API keys in environment variables, never in code.

### WP0 Contracts and mocks (everyone, first)

- [ ] Write the five contracts in `shared/contracts` as TypeScript types and JSON Schema, with one example payload each.
- [ ] Write mock services for speech-to-text, image-to-spec and the build engine that return the example payloads.
- [ ] Add a contract test that validates every example against its schema.

Done when all four owners have approved the contracts and the mocks run locally.

### WP1 Workspace and platform (Eugene)

- [ ] Replace the code panels with a centre preview: a sandboxed iframe showing the deployed version, with a version switcher.
- [ ] Add the large record button, a small text fallback, and a status timeline driven by `BuildEvent`.
- [ ] Build the annotation layer over the preview: draw circles or boxes, drop comment pins, attach a voice or text instruction to each.
- [ ] Resolve each annotation to element IDs. Inject a small script into generated apps that answers the parent page with the `data-mesora-id` values inside a box, and capture a cropped screenshot of the area.
- [ ] Add an "Apply changes" button that sends all pending annotations as one `ChangeRequest`.
- [ ] Set up preview hosting with a URL per project and version, plus rollback to the previous version.
- [ ] Add a hidden developer view and a "download code" export.

Done when a user can record a request, watch the build status, use the app in the centre, annotate it, apply a round, and see the new version.

### WP2 Voice pipeline (Henry Kofi Brandoh)

- [ ] Record audio in the browser and upload it. Put speech-to-text behind one interface so the provider can be swapped later (needed for Twi and Ewe).
- [ ] Build the conversation manager: ask the fewest follow-up questions needed, one at a time, then output a draft `AppSpec`.
- [ ] Read back a short spec summary by text-to-speech, with the same text on screen, and wait for a yes or a correction.
- [ ] Keep it responsive: play a short acknowledgement within about one second and stream audio where possible.
- [ ] Attach transcripts to annotation items, and resolve words like "this" or "here" to the element the user just circled.
- [ ] Record 20 to 30 test requests from the team in Ghanaian-accented English and report the word error rate.

Done when a spoken request produces a confirmed `AppSpec` and follow-up questions are spoken and shown.

### WP3 Image to spec (Liza Aikins)

- [ ] Accept PNG and JPG uploads, including phone photos of paper sketches, and treat several images as screens of one app.
- [ ] Turn each image into a `DesignSpec`: layout regions, components, colours, fonts and spacing.
- [ ] Ask what to copy from the image (whole design, layout only, colours only, or content) through the WP2 dialogue.
- [ ] Compare the built page's screenshot with the reference, list the biggest differences, and allow at most two fix rounds. Log a similarity score.
- [ ] Collect 10 test images (screenshots and sketches) and record how close each build gets.

Done when an uploaded screenshot or sketch produces an app with a recognisably similar layout and colours.

### WP4 Build and edit engine (Henry Olletey)

- [ ] Generate a frontend and backend from a confirmed `AppSpec` with the Agent SDK. Use the stack in "Frontend stack and design" and the existing SQLite sandbox for data.
- [ ] Start with templates for four app types: booking form, simple inventory, order taking, and sign-up list.
- [ ] Add `data-mesora-id` to every meaningful element and keep IDs stable across edits.
- [ ] Apply a `ChangeRequest` as targeted edits to the files behind the given element IDs, not a full rebuild.
- [ ] Self-check before reporting success: the build passes, every page loads with no console errors, forms submit to the API, and screenshots are taken with Playwright. Retry up to three times, then report failure clearly.
- [ ] Return a `BuildResult` with a one-sentence summary for read-back.

Done when a spec produces a deployed app that passes the checks, and a change round edits only what was asked.

### WP5 Publish safety (Eugene, with Henry Olletey)

Details are in "Publishing safety" below. Done when a test page that copies a bank login is held, not published.

### WP6 WhatsApp (stretch, Eugene)

- [ ] Start Meta business verification for the WhatsApp Cloud API early, since approval takes time.
- [ ] Receive text and voice notes by webhook and pass them into the same pipeline.
- [ ] Reply with the preview URL and a screenshot. Treat replies as change requests for the latest app.

### WP7 Twi and Ewe (stretch, Henry Kofi Brandoh and Liza Aikins)

- [ ] Find and test speech-to-text options for Twi first, then Ewe, behind the WP2 interface.
- [ ] Keep the read-back step so users can catch transcription errors before a build.
- [ ] Measure word error rate on a small recorded test set for each language.

## Phases

The work runs in five phases, and every phase ends with a working end-to-end demo on `main`, so there is always something to show. Dates are left open until the team agrees on the submission deadline.

1. **Phase 0, foundation:** the repo survey, WP0 contracts and mocks, and branches set up. Gate: all four owners approve the contracts.
2. **Phase 1, voice to app:** an English spoken request, follow-up questions, read-back, build and live preview, for the four template app types. Gate: a teammate who did not build it can make a working booking form by voice alone.
3. **Phase 2, change by pointing:** annotations, change rounds and versioned previews. Gate: three rounds of changes on one app without breaking it.
4. **Phase 3, build from images:** screenshot and sketch upload with the comparison loop. Gate: 7 of the 10 test images give a recognisably similar app.
5. **Phase 4, polish and safety:** spoken replies everywhere, faster responses, publishing safety and the demo script. Gate: the full demo script runs twice in a row without help.

Stretch, only after Phase 4 passes: WhatsApp (WP6), then Twi and Ewe (WP7).

If time runs short, Phases 1 and 2 are the core product. Everything after them can be cut.

## Publishing safety

Every generated app is hosted on the team's domain, so one abusive app can get the whole domain flagged by browsers or taken down by the host. These light checks protect it and take about a day to build:

- [ ] **Publish-time scan:** before an app goes live, check for password or card fields alongside a known brand's name or logo. If found, hold the app for review instead of publishing it.
- [ ] **No brand copying:** generated apps never use another company's name or logo, even when an uploaded image contains one.
- [ ] **Report link:** every hosted app shows a small "Report this page" link.
- [ ] **Takedown:** one command or admin button takes an app offline.
- [ ] **No anonymous publishing:** users sign in before publishing (later, the WhatsApp number counts as identity), and every app is logged against its owner.
- [ ] **Rate limits:** cap builds and published apps per user per day.

The write-up should include a short section on misuse and how the platform limits it.

## Definition of done and demo

v2 is done when someone who has never seen code can build, change and share a working app, mostly by voice, in under ten minutes.

The demo script:

1. Press the record button and say: "I run a barbershop in Ho. I want customers to book a time and leave their phone number."
2. Answer one or two spoken follow-up questions, then confirm the read-back.
3. Watch the status timeline and see the booking app appear in the centre. Make a test booking in it.
4. Circle the submit button and say "make this bigger and green." Pin a comment on the header saying "add opening hours." Apply the round.
5. Show the new version, then use the version switcher to show the old one.
6. Upload a photo of a paper sketch for a second screen and show the result next to the sketch.
7. Open the preview URL on a phone.
8. Show a fake bank login request being held by the safety check.

Also required before submission:

- [ ] Every work package's tests pass on `main`.
- [ ] The README covers setup, environment variables and the architecture.
- [ ] The word error rate from WP2 and the image results from WP3 are written up for the report.

## Open questions

- [ ] What is the submission deadline and demo date? The phase dates depend on it.
- [ ] Does everyone agree with the role split?
- [ ] Where will previews be hosted, and what is the monthly budget?
- [ ] Which speech-to-text and text-to-speech providers will we use, and who pays for the API keys?
- [ ] When will Eugene share the default design system, and does it come as tokens, a Figma file or a written guide?
- [ ] Are the four template app types the right ones for our users?
- [ ] Which parts does ICS554 grade most heavily? If the NLP parts carry the most weight, WP2 needs more time than the others.
- [ ] Should anything from `prototype-v0` be brought into the team repo?
