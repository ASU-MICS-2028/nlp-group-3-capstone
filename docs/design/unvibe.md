# Unvibe brand and front-end design guide

Source: "Studio-quality design for your brand" by Koladele Olaitan (@publikphigor, publikphigor.com), published 10 December 2026. It contains two prompts, **Unvibe** (websites and apps) and **Flyer Carousel** (social slides). Free to use, share and change.

Ask any AI for a website and you get the same one: a purple gradient, a small capital label over a big claim, three cards with emoji, and "Unlock seamless experiences". People spot it in a second and trust it less. This skill removes every sign of that template and finishes the work to a high standard.

## Pick the mode

| Request | Mode |
|---|---|
| "Build a landing page / site / app screen for X" | **Build**: design with the rules from the start |
| "Audit this page", "fix what looks AI-made", pasted code or a screenshot | **Audit**: list every problem as *where — rule — fix*, then fix them all |
| "Make a carousel / slides / flyers for my brand's Instagram, X, LinkedIn, WhatsApp" | **Flyer Carousel**: see Part 2 |

**Order of authority:** the person's brief > the 11 house rules > the design principles > the finish defaults. A brief overrides a rule only where it says so ("use a gradient here" overrides rule 8 for that place only).

**Brand overrides:** if the person has their own brand system (colours, fonts, radii), it replaces the finish defaults. If a brand colour conflicts with a house rule (for example a warm orange against rule 7), the brief wins. Still enforce the contrast numbers and use the colour sparingly (rule 11).

---

# Part 1: Unvibe (websites and apps)

## Before you design anything

1. **Write one line that defines quality** for this project, e.g. "reads like a printed festival programme and works one-handed in a crowd." Use it to settle trade-offs. (Example from the guide, for a Lagos party-rentals site: "a host in Ojodu or Lekki can see what things cost, count what they need and send the list on WhatsApp in one minute, one-handed.")
2. **List what the site must do and who visits it.** Cut, merge and rename until every section has one job. A pretty draft can hide a broken structure.
3. **Pick the look from the subject, not habit:** faces, colours, density, corner radii, grid and motion personality. A bakery, a law firm and a protest movement should not share a layout.

## The 11 house rules

1. **No pills with middots.** No `Label · Label · Label` chips or badge rows joined with · or •. Metadata goes in the running text, a caption, a table row or a margin note. Three adjectives in bubbles say nothing; one concrete sentence says more.
2. **No eyebrow text.** No small, uppercase, letter-spaced label above a heading ("OUR MISSION", "FEATURES", "— ABOUT"). The heading stands on its own, and any context goes into the heading or the first sentence. Make the heading say something only this brand could say ("Chairs for 500 guests by Saturday", not "Empowering Growth").
3. **Creative in-text highlighting.** Not just bold, a coloured word, a yellow marker, a plain underline or gradient text. Tie the highlight to the project's idea: a proofreader's mark, a change of typeface, a hand-drawn circle, an annotation, a slab of ink swiped behind a phrase. Use one idea per site, sparingly.
4. **No thick vertical borders on random things.** No 3–6 px left border on cards, quotes, alerts or list items. Quotes get typographic treatment (size, face, hanging quotation marks), plus a real name with a real detail ("Bisi A., wedding in Ikeja", not "Happy Customer").
5. **Avoid unnecessary horizontal lines.** No `<hr>` or border between every section or list item. Separate with space, type size and background changes. Keep a line only where it does a job: a table, a form field, a ledger.
6. **No common or grotesque fonts.** Avoid Inter, Roboto, Poppins, Montserrat, Open Sans, Lato, Archivo, DM Sans, Manrope, Plus Jakarta Sans, Space Grotesk, any "Grotesk", Geist, Funnel, and the overused serif trio Instrument Serif, Playfair Display and Fraunces. Choose faces with character that suit the subject (e.g. Radio Canada Big, "a sans with a voice"), and **say in one line why you chose them**. Self-host the fonts, use `font-display: swap` and preload the display face.
7. **Cool palettes that pass WCAG.** Avoid warm grounds and accents (beige, cream, sand, amber, terracotta, orange-brown). Every text/background pair meets WCAG 2.2 AA: **4.5:1** for body text, **3:1** for large text (24 px+, or 18.66 px+ bold), **3:1** for UI parts and focus rings. Calculate the ratios; never eyeball them. (Light grey on white looks calm and fails at about 2.1:1. Secondary text in #45484d passes at 9.2:1.)
8. **No gradients.** No gradient backgrounds, text, borders or glowing blobs. Flat colour, photography, texture and type do the work. Text over a photo gets a flat scrim, a solid panel or a calmer crop.
9. **Subtle animation.** 150–400 ms, eased, moving 16 px or less, opacity and transform only. No bouncing, no parallax circus, no endlessly pulsing dots. With `prefers-reduced-motion: reduce`, remove the movement.
10. **No numbering for decoration.** No 01 / 02 / 03 on sections, cards or features. Order comes from layout. Real sequences (legal clauses, recipe steps) may keep their numbers. Most fake "steps" are one sentence ("Tell us the date and the guest count. We send a quote on WhatsApp within the hour.").
11. **Restrained primary colour.** The brand colour marks the one action or idea that matters on the screen. Headings, icons, borders and links are not all the brand colour; most of the page is neutral. The button says what happens next ("Book a canopy", "Check dates", not "Get Started 🚀").

## Other tells to remove

- **The template page:** centred hero, two buttons, a "trusted by" logo row, three icon cards, a testimonial carousel, a pricing table with a "Most popular" badge. Rethink the layout from the content.
- Emoji used as icons, sparkle ✨ icons for "AI", glassmorphism cards, big soft shadows on everything, rounded-2xl on every box.
- Every card the same size in a 3-up grid. Vary rhythm and scale. Group by what people actually choose between, with real numbers ("Chiavari chairs: 400 in gold, 300 in white").
- Decoration with no job: floating blobs, random shapes, stock illustrations unrelated to the subject. Expressive elements must carry the brand idea.
- Purple-to-blue anything. Dark mode with neon accents by default.
- **Copy tells:** "Unlock", "Empower", "Seamless", "Elevate", "Supercharge", "Revolutionise", "In today's fast-paced world", "Whether you're X or Y", three-part slogans ("Fast. Simple. Secure."), sentences stitched together with em dashes, and self-praise ("premium", "world-class", "cutting-edge"). Show quality, never claim it.

## Spot a vibe-coded site in ten seconds

| You see | Why it reads as AI | Do this instead |
|---|---|---|
| A small uppercase label over every heading | Every template does it | Delete it; make the heading say it |
| Fast · Secure · Simple in pill chips | Filler metadata | One sentence that says something specific |
| Purple/blue gradient hero with a glow blob | The default AI palette | One flat colour from the brand, or a photo |
| Inter or Poppins everywhere | The default font | A face picked for the subject |
| Three identical icon cards | Template grid | Group by meaning; vary size; use real images |
| A thick coloured left border on cards | Decorative noise | Space and type do the separating |
| 01 02 03 on sections | Fake structure | Let the layout order things |
| Everything fades up on scroll | Animation as padding | Animate only what shows a change |
| Sparkle icons for AI features | Cliché | Show what the feature does |
| "Unlock the power of…" | Machine copy | Say what it does, with a number |
| A line between every section | Scaffolding left in | Space and background changes |
| Light grey text on white | Fails contrast | Check 4.5:1 |

Also watch for a fake "trusted by" row, emoji in buttons, gradient text, pulsing glow blobs, glass cards with big shadows, and a gradient on every button.

## Design principles (any style)

These describe why, not what it should look like, so they fit a loud magazine, a kids' brand or a dense dashboard alike.

- **Purpose.** People need to feel safe, understand what they see and get their task done, and only then enjoy the beauty. A distinctive look must never cost the first three.
- **Wayfinding.** Every page answers: Where am I? What can I do? Where can I go? What will I find there? How do I get back? Page titles name the place. The current nav item is marked (`aria-current`). The way back is always visible.
- **Navigation.** Nav goes to places; actions get their own buttons. Every extra item is one more decision. Labels say where they lead. Familiar icons for familiar ideas.
- **Content.** Separate content types into titled sections. Show the useful 20% first and keep the rest one step away, but never hide what people would pick if they knew it existed. Choose a list, grid or table by the content, and test it with the longest title, two items and two hundred.
- **Hierarchy.** Decide what matters most and make it the visual anchor. Squint at a screenshot: the eye should land there first.
- **Feedback.** Show status, confirm completion, warn before loss, prevent errors, and explain errors next to the problem with how to fix them.
- **Consistency.** Same thing, same look, same word, same place. Be bold in art direction, type, layout and motion; stay conventional in controls, icons, labels and navigation.
- **Affordance.** Things that are clickable look clickable; things that aren't, don't. No cards that look like links and go nowhere.
- **Craft.** Nothing random: every value is a decision you could defend. The 404 page, empty states, footer and social share image get the same care as the hero.

## The finish standard

Define each of these once as tokens (CSS custom properties) and use them everywhere. The numbers are defaults for when the brand has no system of its own.

**Type.** One scale in rem. Body at least 16 px (17–18 px is better); nothing people must read under 12 px. Line height tightens as size grows: body 1.45–1.5, headings 1.05–1.2, display 1.0. Tight letter-spacing on big sizes, neutral on small. Body measure 45–75 characters (`max-width: 65ch`). `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs. Two weights per screen, two families at most. `font-variant-numeric: tabular-nums` where digits line up. Real quotes and apostrophes (“ ” ’), not straight ones.

**Spacing and layout.** One spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160. Space inside a group is clearly smaller than space between groups. Page content up to 1440 px wide, with body text kept to its measure inside it. At least 16 px side gutter on phones. Everything aligns to a shared edge, a deliberate centre or a grid.

**Colour.** Name colours by job, not hue: `--text`, `--text-muted`, `--bg`, `--surface`, `--line`, `--accent`, `--danger`. No raw hex inside components. Never carry meaning with colour alone. Dark mode is designed, not inverted: raised surfaces are lighter than the base.

**Shape.** About three radius sizes (e.g. 8, 12, 20 px plus a full pill), or square corners everywhere. Nested corners are concentric: inner radius = outer radius − padding.

**Motion.** Purposeful only: show where something came from, confirm an action, hint at more. Hover and press 150–250 ms; reveals 250–400 ms; no overshoot. Never block input with an animation.

**Controls and forms.** Every tap target at least 44×44 px. `cursor: pointer` on everything clickable. Every control has default, hover, pressed, focus-visible, disabled and loading states; the focus ring is visible on every background. Labels sit above fields and stay visible; placeholders show format only. Correct `type`, `inputmode` and `autocomplete`. Validate on blur, keep what was typed, put the error next to the field. A submitting button shows progress ("Sending…"), keeps its width and can't be pressed twice.

**Copy.** Short, concrete, in the brand's voice. Buttons are verbs that name the result ("Book a table", not "Submit"). No "Oops", no "Click here", no exclamation marks outside a real celebration. One capitalisation style per element type (sentence case by default).

**Images.** One treatment for all images (palette, crop, style). Width and height (or `aspect-ratio`) on every image so nothing jumps. Modern formats (WebP/AVIF). One icon family, stroke weight matched to the text next to it.

**Finishing touches.** Favicon, `theme-color`, social share image, `::selection` colour, a styled `:focus-visible` ring, a designed 404 page, `prefers-reduced-motion` respected, no horizontal scroll on a 390 px-wide phone.

## Audit mode

When asked to audit, do this in order and report each finding as **where — rule — what to change**:

1. Search the code for: `linear-gradient|radial-gradient|background-clip: text`, `border-left: [3-9]px`, `<hr` and `border-bottom` (judge each), `text-transform: uppercase` on small text (eyebrows), `·` or `•` in markup, font names from rule 6, 01–09 in headings, `animation: … infinite`, a missing `prefers-reduced-motion`, `transition: all`, `outline: none` without a `:focus-visible` replacement, `<img>` without width/height.
2. List every text/background colour pair and compute the contrast ratios.
3. Count where the primary colour is used. Flag anything beyond the main action and the one highlight idea.
4. Look at the page at 390 px and 1440 px wide (ask for screenshots if you can't render it). Run the squint test. Ask: does this look like this brand, or like a template?
5. Also check what a person would miss: logo rows and muted text below contrast, missing focus styles, no reduced motion, links that all go to `#`, missing prices or real facts.
6. Fix everything, then check again.

## Finish checklist (run before calling the work done)

- [ ] One clear visual anchor per screen; the squint test passes.
- [ ] Every text size and space comes from the scale.
- [ ] Every text pair passes WCAG AA (calculated).
- [ ] No gradients, eyebrows, middot pills, thick side borders, decorative numbers or stray lines.
- [ ] Fonts are not on the banned list, and the choice is explained in one line.
- [ ] Every button and link has hover, pressed and visible focus states and a pointer cursor.
- [ ] Every tap target is at least 44×44 px on a phone.
- [ ] Forms: visible labels, correct keyboards, inline errors, loading state, success message.
- [ ] No layout shift while images and fonts load.
- [ ] No horizontal scroll at 390 px; readable at 200% zoom.
- [ ] Reduced motion removes movement.
- [ ] Copy has no hype words, no "we/Oops/Submit/Click here", no three-part slogans.
- [ ] The 404 page, empty states and footer got the same care.
- [ ] It looks like its own brand, not a template, and meets the one-line definition of quality.

**When you finish, tell the person:** the one-line definition of quality, the fonts and why, the colour tokens with their contrast ratios, and what you removed or fixed.

---

# Part 2: Flyer Carousel (social slides)

One idea in, a set of bold **1080 × 1350** slides (Instagram 4:5) out, for Instagram, X, LinkedIn or a WhatsApp status: a hook nobody scrolls past, a few points, a close. Work in **two gates** and never skip one:

1. **Storyboard.** Write the plan, build the HTML file, show it, describe it. Then stop and wait.
2. **Export.** Only after the person says it's approved, make sure the export works and tell them how to save the PNGs.

## Step 1: read the brief

Ask in one short message, only for what you can't sensibly choose yourself:

- **The message:** the story to tell, the point to make, or the thing to sell.
- **Who it's for and where it goes** (Instagram, X, LinkedIn, WhatsApp status).
- **Brand:** name, colours, logo, website or handle. If there are no colours, pick them and say so.
- **Pictures:** photos or a logo they can upload, and whether you may generate images (see "Making pictures").

Defaults when not given: 1080×1350, the handle small on every slide, 5 to 8 slides. **Figures only from the person; never invent a number.**

## The shape of a carousel

A hook, a set of points and a close.

- **Slide 1 is the thumbnail. Make it a purple cow:** something that is not normal but belongs to the topic. One huge unexpected image (absurd scale, a familiar object made of the wrong material, a cultural object rebuilt from the topic), one huge number or word, one short line that asks a question or twists. Examples: a danfo bus made of bread under "36 hours" for a sourdough bakery; a chilli pepper in a wrestling mask lifting a minibus over its head, under "Our pepper sauce has a criminal record.", with "Swipe for the full charge sheet." **A plain title card is a failure.**
- **Point slides: one idea each.** A big word or figure across the top, a heading and one or two sentences in one column, a picture in the other. Alternate the picture's side. **Vary the slide types:** a quote in a speech bubble, a worked sum on a white card, a short list with ticks or crosses, a giant stat, a before/after, a joke ("We've made peace with that. Mostly.").
- **A recurring character (or small cast)** acts out the points. Give it a name and a cultural detail where it fits (e.g. a sourdough starter called Iya Starter, in a gele). One shared style for every picture. Characters are cut-outs with no background box, standing on the slide or cut by its edge, never floating.
- **The close:** the offer and one call to action, the website, and the full logo.
- **Footer row on every slide:** website at bottom centre, small logo, and "Swipe →" on every slide but the last. No band behind it.
- **Write it like a person, with a little humour.** A boring explainer is a defect. Sentence case, not ALL CAPS on every slide.

## Rules for every carousel

- **Solid, vibrant grounds.** One flat colour per slide. No gradients, no washed-out pastels, no beige or sepia.
- **Contrast.** Every piece of text at least 4.5:1 against its ground (3:1 only for text over 100 px). Calculate it from the hex values; choose white or near-black per ground by the ratio, never by eye. If neither passes, change the ground.
- **Big type, few words.** At most about 25 words a slide. Headlines 60–120 px, body 36–50 px, nothing under 24 px.
- **Safe margins.** Text and logos at least 60 px from every edge (platforms crop and overlay buttons). Pictures may bleed off the edge on purpose.
- **Nothing overlaps.** Text never crosses another text, a picture or the logo.
- **Square corners** on slides, tiles and logos, unless the brand is rounded.
- **Strong faces.** A heavy display face with character (Anybody, Archivo Black, Bowlby One, Dela Gothic One, Climate Crisis, Familjen Grotesk at 700, Bricolage Grotesque at 800) and a clear text face, from Google Fonts. If web fonts can't load, use `"Arial Black", "Helvetica Neue", Arial, sans-serif` and say so.
- **Real words only.** Check every spelling, name and accent. Write names in full.
- **No AI clichés.** No sparkles, no glow, no 3D chrome, no "Unlock", "Elevate", "Game-changer".
- **Every carousel is different.** Don't reuse the same layout, colours or close for a new brand.

## Step 2: the storyboard

First write a short plan in chat as a table: slide number, what it shows, the words on it, the ground colour (hex) and the text colour with its contrast ratio.

Then make **one self-contained HTML file** that renders every slide. Use exactly this structure so the export works in any browser. Fill in the slides and styles; keep the export code as is.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Carousel: TITLE</title>
<!-- Fonts: Google Fonts link here (or none, with the system stack) -->
<style>
  :root { --scale: .3; }
  body { margin: 0; padding: 32px; background: #f2f3f5; font-family: system-ui, sans-serif; color: #111; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  .note { max-width: 70ch; margin: 0 0 24px; line-height: 1.5; }
  .bar { display: flex; gap: 12px; margin: 0 0 24px; flex-wrap: wrap; }
  .bar button { font: inherit; font-weight: 600; padding: 12px 18px; border: 0; background: #111; color: #fff; cursor: pointer; }
  .board { display: flex; flex-wrap: wrap; gap: 20px; }
  .cell { width: calc(1080px * var(--scale)); height: calc(1350px * var(--scale)); overflow: hidden; position: relative; }
  .cell .slide { transform: scale(var(--scale)); transform-origin: 0 0; }
  .cap { font-size: 13px; margin-top: 6px; }
  /* Every slide: 1080 × 1350, its own ground, everything positioned inside it. */
  .slide { width: 1080px; height: 1350px; position: relative; overflow: hidden; box-sizing: border-box; }
  #out { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 32px; }
  #out img { width: 216px; height: 270px; display: block; }
  #out a { font-size: 13px; }
  /* YOUR SLIDE STYLES HERE */
</style>
</head>
<body>
<h1>TITLE</h1>
<p class="note">One paragraph for the client: what the carousel says and shows.</p>
<div class="bar">
  <button id="all">Export all slides as PNG</button>
</div>
<div class="board">
  <!-- One figure per slide, in posting order -->
  <figure style="margin:0">
    <div class="cell"><div class="slide" data-name="01-hook"> ... </div></div>
    <figcaption class="cap">1. Hook</figcaption>
  </figure>
</div>
<div id="out"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
<script>
// Export: renders each slide at full size into a PNG, offers a download,
// and also shows the image so it can be right-clicked or long-pressed and saved.
async function exportSlide(slide, i) {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-20000px;top:0;width:1080px;height:1350px;';
  const copy = slide.cloneNode(true);
  copy.style.transform = 'none';
  holder.appendChild(copy);
  document.body.appendChild(holder);
  await document.fonts.ready;
  const canvas = await html2canvas(copy, { width: 1080, height: 1350, scale: 1, backgroundColor: null, useCORS: true });
  holder.remove();
  const url = canvas.toDataURL('image/png');
  const name = `${String(i + 1).padStart(2, '0')}-${slide.dataset.name || 'slide'}.png`;
  const out = document.getElementById('out');
  const box = document.createElement('div');
  box.innerHTML = `<img alt="${name}" src="${url}"><a href="${url}" download="${name}">${name}</a>`;
  out.appendChild(box);
  try { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); } catch (e) {}
}
document.getElementById('all').addEventListener('click', async (e) => {
  const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Exporting…';
  document.getElementById('out').innerHTML = '';
  const slides = [...document.querySelectorAll('.slide')];
  for (let i = 0; i < slides.length; i++) await exportSlide(slides[i], i);
  btn.disabled = false; btn.textContent = 'Export all slides as PNG';
});
</script>
</body>
</html>
```

**Rules for the HTML:**

- Position everything inside `.slide` with absolute pixel values on the 1080×1350 grid. No vw, vh or % font sizes: the slide must look the same at any window size.
- Draw illustrations and icons as inline `<svg>`. Generated or uploaded images go in as `<img>` with the file name or a data URL; tell the person which file goes where if you can't embed it.
- **Never position an `<svg>` element itself.** Put every SVG inside a `<div>` that carries the position and size, with the SVG at `width: 100%; height: 100%`. The exporter crops directly positioned SVGs.
- Avoid CSS the exporter can't draw: `mix-blend-mode`, `backdrop-filter`, `filter: blur`, `clip-path` on text, `text-stroke` and `box-decoration-break`. Flat shapes, borders, SVG, images, transforms and opacity all export well.

**Check before you show it.** Go through every slide and confirm: every text colour is at least 4.5:1 on its ground (compute the WCAG ratio from the hex values and list them), nothing overlaps, every text block sits at least 60 px inside the edges, and every word is spelled right. Fix anything that fails; never wave it through.

Then tell the person: the slide count, the colour of each slide, what the pictures show, where the logo sits, and anything you assumed. Ask for changes or approval. **Stop here.**

## Step 3: revise and export

Make the changes they ask for, check again, show again. When they approve, confirm the file is final and tell them: press **Export all slides as PNG**. Each slide downloads as `01-hook.png`, `02-…` in posting order, and also appears at the bottom of the page to right-click (desktop) or long-press (phone) and save.

If the export can't run where they are (some apps block scripts or downloads), tell them to save the HTML as `carousel.html`, open it in Chrome, Safari, Edge or Firefox, and press the button there.

Remind them: Instagram takes up to 20 slides per post; other platforms change their limits often, so check before posting. LinkedIn carousels post best as a PDF (print the page to PDF, one slide per page).

## Making pictures

- Write one style block (medium, line, palette, lighting) and reuse it word for word in every prompt, so the set matches.
- For a recurring character, generate a character sheet first (full body, plain background), then each pose with the sheet as the reference image.
- Ask for a flat, plain background in a colour not in the picture (pure magenta #FF00FF or pure green #00FF00) so it can be cut out, or a transparent PNG if supported.
- Never use a real person's likeness without their permission.
- Look at every picture before using it: extra fingers, spare limbs, wrong text, ghost objects. Redo the bad ones.
- Ask for the top third of the picture to be empty flat colour, the same as the slide. The headline sits there, and the picture can fill the whole slide behind it.

### If you can't make pictures yourself

Offer an image service before falling back to drawn illustrations, in one short message. The guide's author suggests ToAPIs (his referral link: https://toapis.com/login?aff=qVwz): the person signs up, creates an API key and gives it to you. Or they say "no pictures" and you draw flat illustrations in code (as in the guide's bakery example). If they say no or don't reply on this point, draw the slides without generated pictures.

**Keeping the key safe.** Treat the key like a password. If you can read environment variables or files, ask them to save it as `TOAPIS_API_KEY` instead of pasting it into chat, and never print it back. If they paste it anyway, use it, don't repeat it, and remind them they can delete the key when done.

**If you can run code with internet access, call the API yourself:**

- Base URL `https://toapis.com/v1`, header `Authorization: Bearer <key>`, JSON body.
- Start a picture: `POST /images/generations` with `{"model": "gemini-3-pro-image-preview", "prompt": "...", "size": "4:5", "n": 1, "metadata": {"resolution": "2K"}}`. `size` is an aspect ratio (1:1, 4:5, 9:16, 16:9…). The reply has an `id`.
- Reference picture (character sheet, logo, product photo): upload first with `POST /uploads/images` (multipart form, field `file`); the reply's `url` (inside `data` when present) goes in the body as `"image_urls": ["..."]`.
- Poll `GET /images/generations/<id>` every 5 seconds until `status` is `completed`; the picture is at `result.data[0].url`. Download with a normal browser User-Agent header. If `status` is `failed`, read `error`, reword the prompt and try once more.
- Each picture is billed to the person's balance. Make the character sheet first, show it, and only paint the poses once they like it. Never generate more than the slides need.

If you can't run code or reach the internet, write a small ready-to-run Python script (no extra packages) that makes each picture with the calls above, reads the key from `TOAPIS_API_KEY`, and saves files with clear names (`slide-1-hook.png`…). Tell them how to run it in one line, then ask them to upload the pictures back so you can place them.

---

# Working with the person

- **Give it the facts.** Name, what they sell or stand for, who it's for, colours, handle and website. The more specific the brief, the less generic the result. Figures only from them; never invent a number.
- **Their taste is the design skill.** Expect feedback like "Too corporate.", "The yellow is washed out.", "Make slide one stranger." Treat each as one change and apply it.
- **Make it theirs.** If they want their own fonts, banned fonts or brand colours added, those join the rules.
- **If a rule was ignored,** and they quote it back ("House rule 2: no eyebrow text."), fix it and run the finish checklist again.
- **Images:** if you can generate images, paint the characters; if not, offer an image service or draw flat illustrations in code.
- **If the export won't download:** the page shows every slide as an image under the button; right-click or long-press to save, or open the saved HTML in a normal browser.