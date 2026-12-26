# Kundli Kyun: build plan

> Kundli matching that tells you why.

An open-source website that makes Vedic birth charts and explains every statement with the rule behind it. All calculation happens in the browser.

**Two modes**

1. **Match:** enter the bride's and groom's details, get the full compatibility analysis.
2. **My kundli:** enter one person's details, get their chart with everything in it described.

## How to work through this

- Do one phase at a time. At the end of each, run all tests, commit, summarise what changed and wait for my go-ahead.
- `starter/` is a working prototype. Read it before writing code. Its rule file, `site/readings.js`, is kept out of this repo, so the prototype page needs a private copy to run. Port its logic; do not rewrite the maths from memory.
- If a rule or table is ambiguous, ask me. Do not guess silently.
- **Never invent a source.** If you have not opened a text and found the rule, mark the rule `unverified`.

## What is in `starter/`

| Path | What it is |
|---|---|
| `site/engine.js` | Planet positions, ascendant, houses, 36-point score, doshas, dashas |
| `site/readings.js` | 77 theme rules, plus the personality, marriage, work and couple texts |
| `site/calibration.js` | Score distribution over 6,000 random births, used for percentiles. Created by `tools/calibrate.js` |
| `site/cities.js` | Birth places with coordinates and time zones |
| `site/index.html`, `site/app.js` | The prototype interface |
| `site/astronomy.js` | astronomy-engine 2.1.19 (MIT). Copied from npm |
| `tools/calibrate.js` | Regenerates `calibration.js` |
| `tools/make_charts.js`, `tools/compare_swisseph.py` | Accuracy test against Swiss Ephemeris |

## Stack

- Vite, React, TypeScript in strict mode
- Vitest for unit tests, Playwright for browser tests
- `astronomy-engine` from npm
- Static site on Vercel; GitHub Actions runs the tests and applies database migrations
- Rules live in Neon (Postgres) and are never committed here. A read-only Vercel function serves them, and the browser evaluates them
- No other backend, no accounts, no runtime AI
- Anonymous usage counts through GoatCounter (see Analytics)

```
src/
  engine/     pure functions, no UI imports
  rules/      the evaluator, and rule schema, no rules
  content/    descriptions, en first, hi later
  ui/         components, match page, solo page
migrations/   database tables, applied by GitHub Actions on main
tests/
tools/
docs/         method.md, adding-a-rule.md
```

## Calculation settings

Keep these as in the prototype and list them on the Method page.

- Sidereal zodiac, Lahiri ayanamsa, whole-sign houses, mean Rahu
- Vimshottari dasha with a 365.25-day year
- Historical time zones through `Intl` (for example, Singapore was UTC+7:30 before 1982)
- Unknown birth time: use noon, count houses from the Moon, hide the ascendant, and warn if the Moon's star or sign changed that day
- Latitudes beyond 66° are not supported; say so clearly

## Rule format

Rules are data, so a pandit can review them without reading code.

```json
{
  "id": "jobs.lord10-in-12",
  "theme": "jobs",
  "when": { "lordOf": 10, "inHouse": [12] },
  "points": 3,
  "because": "The 10th lord, {planet}, is in the 12th house",
  "source": null,
  "status": "unverified",
  "reviewedBy": null
}
```

- Conditions needed: lord of a house in a house, lord of a house in a sign type, planet in house, planet in sign, conjunction, aspect, dignity, ascendant sign, Moon sign, gana, and `all` / `any` / `not`.
- `status` is one of `unverified`, `sourced`, `reviewed`. `sourced` requires a text plus chapter or a URL. `reviewed` requires a name.
- Validate every rule against a JSON Schema before it is saved to Neon.
- Existing rules start as `unverified`.

## Mode 1: Match

**Input, per person:** name, birth date, birth time or "not known", birth place (search, or manual coordinates and time zone). Label the two forms Bride and Groom, because the Varna and Gana tables depend on it.

**Results, in this order**

1. Score out of 36 as the marigold, with all eight kootas and what each means
2. Mangal, Nadi and Bhakoot doshas, with every exception found
3. Themes for each person: travel, job changes, temper, independence, sensitivity, family, ambition, money, social
4. Where the two differ, biggest gap first, each with a question to discuss
5. Dasha periods side by side for 25 years
6. Both charts, with a link to each person's full solo reading

## Mode 2: My kundli

**Input:** the same form, once. No gender needed.

**Results**

1. **At a glance:** ascendant, Moon sign, birth star and quarter, current dasha, three strongest themes
2. **Charts:** birth chart and navamsa, North or South Indian style. Tapping a house or planet opens its description
3. **Who you are:** ascendant, ascendant lord, Moon sign, birth star
4. **All nine planets:** sign, degree, star, house, dignity, and what each means in that house and sign
5. **All twelve houses:** what the house covers, its sign, where its lord sits, planets in it, aspects on it, and a plain summary
6. **Life areas:** personality, family and home, education, work, money, love and marriage, travel, inner life
7. **Themes:** the same nine bars, with percentiles
8. **Yogas:** start with Gajakesari, Budha-Aditya, Chandra-Mangala, the five Mahapurusha yogas, Neecha Bhanga, Raja and Dhana yogas. Show only those present, with the exact condition met
9. **Mangal status and Sade Sati:** factual and calm, with dates for Sade Sati
10. **Timeline:** full dasha sequence, expandable to sub-periods, current one marked
11. **Method:** settings used, so the chart can be compared with a pandit's

A **Match with someone** button carries these details into Match mode.

**Content to write:** 9 planets × 12 houses (108), 9 planets × 12 signs (108), 12 house lords × 12 houses (144), 27 birth stars. One or two plain sentences each. Draft in batches of about 40 and let me review each batch.

## The "Why" feature

This is the point of the project, so it applies everywhere.

- Every statement has a "Why" that shows the chart fact, the rule and its review status.
- An **All rules** page lists every rule with points, source and status, searchable by theme.
- When rules conflict, show both sides.

## Design

**Feel:** a beautiful modern wedding invitation that happens to be an app. Lightly shaadi, very clean. If a screen looks busy, remove ornament before removing space.

**Where the shaadi touches go**

- **Marigold score:** the 36-petal flower is the hero of the results. Petals open one by one, once, in under 1.5 seconds.
- **Home page:** a slim marigold and mango-leaf toran (door garland) hangs across the top, with the name in Rozha One and "कुंडली क्यूँ?" beneath it.
- **The couple:** their two names are set like an invitation, joined by a small gathbandhan knot.
- **Section breaks:** one thin line with a single small paisley or lotus, only between major sections.
- **Form:** Bride and Groom panels sit under a soft jharokha (scalloped) arch.
- **My kundli:** the same style with one name and one arch, no couple motifs.

**Keep it clean**

- At most one ornament visible per screen. Results text, tables and forms sit on plain backgrounds.
- No mandala wallpaper, glitter, gold gradients, clip-art couples, Ganesh or other deity images, confetti or music.
- Draw every motif as original, simple flat SVG in one or two colours. Hide decorative ones from screen readers.

**System**

- Colours: rani pink `#c30f5b` leads, marigold `#ffb91d` for actions and highlights, wine ink `#3a0720` for text, white and pale rose `#fdeef4` for backgrounds, mango-leaf green `#2f6b3c` only inside the toran. Keep the prototype's dark theme.
- Type: Rozha One for names and headings, Mukta for everything else. Both support Devanagari. Self-host them.
- One idea per section, generous space, no boxes inside boxes.
- Phone first, no sideways scroll at 360px, 44px tap targets, WCAG AA contrast, full keyboard use. With reduced motion on, the flower appears already open.
- Before building all screens, make the home page and match results first and show me screenshots at phone and desktop size.

## Support link

- A small "Buy me a chai" link in the footer, on the Method page, and once at the end of the results. Also in the README and `.github/FUNDING.yml`.
- A plain link to my Ko-fi or Buy Me a Coffee page, kept in one config value. If the value is empty, show nothing.
- No embedded widget or third-party script, no pop-ups, and never shown beside a dosha or low score.
- Everything stays free. Donating unlocks nothing and changes no result.

## Analytics

Count what people use, never who they are or what they entered.

**Allowed events, and nothing else**

- `view-home`, `view-match`, `view-solo`, `view-rules`, `view-method`
- `match-completed`, `solo-completed`, `form-error`
- `why-opened`, `chart-style-changed`, `support-clicked`

**Rules**

- Never send names, birth dates, times, places, coordinates, time zones, scores, doshas, signs, stars or readings, even hashed, rounded or "anonymised". Date, time and place of birth together can identify a person.
- Event names are fixed strings from one typed list, with no free text or extra properties. Send a fixed path and title, never the real URL query, page title or form text.
- No cookies, visitor IDs, session recording or heatmaps.
- Self-host the small counting script or call the endpoint directly. Respect Do Not Track and Global Privacy Control, and add an off switch on the Privacy page.
- The site works fully if analytics is blocked. Off in development and in forks unless a site code is set.
- Privacy page in plain words: what is counted, what is not, who processes it, and that the provider's server receives the IP address and browser details as part of any web request.

## Boundaries

- No predictions of death, illness, infertility, divorce or disaster, and no remedies or gemstones for sale.
- No verdict such as "do not marry". Low scores say where points were lost.
- Varna is explained as a symbolic Moon-sign class, unrelated to a family's caste.
- Match mode is for adults: require both people to be 18 or older. In solo mode, hide love and marriage for anyone under 18.
- Birth details and results never leave the device and never appear in a URL. Nothing typed is saved in the browser. Only a private link, made on request and without birth details, reopens a result.
- State plainly that there is no scientific evidence that astrology predicts how a marriage will go.

## Phases

### 1. Engine
Port `engine.js` to typed modules.

**Done when**
- The sample couple gives 24.5: Varna 1, Vashya 1, Tara 1.5, Yoni 3, Graha Maitri 4, Gana 6, Bhakoot 0, Nadi 8. Bride: 14 Mar 1996, 07:25, Jaipur. Groom: 9 Jul 1994, 21:10, Pune
- The Yoni table is symmetric, and all eight kootas have table tests
- Across 400 random charts, every planet is within 30 arcseconds of Swiss Ephemeris and the ascendant within 5

### 2. Rules
Load the 77 rules into Neon and build the evaluator, schema and calibration script.

**Done when** the new evaluator gives the same scores as `starter/` on 1,000 random charts.

### 3. Match mode
Home page, form and results.

**Done when** browser tests cover a normal match, an unknown birth time, an unlisted city and each form error.

### 4. My kundli
Solo results, yogas, Sade Sati and the written content.

**Done when** all 387 descriptions exist, no chart in 1,000 random births shows a blank or broken sentence, and each yoga has one chart that has it and one that does not.

### 5. Why everywhere
All rules page, review status labels and Method page.

**Done when** a test confirms that every displayed statement links to a rule or table entry.

### 6. Launch
README, licence, CI, Vercel deployment, contributor guide, support link, analytics and Privacy page.

**README order:** marigold screenshot, one-line pitch, live demo link, one example of a comment and its rule, features, how to run it, accuracy results, how to add a rule, boundaries, licence.

**Done when** a new contributor can add a rule using only `docs/adding-a-rule.md`, and a browser test that completes both modes captures every network request and confirms that none contains anything typed in the form or any result.

### Later
Hindi, 10 poruthams for South Indian matching, switchable regional tables, comparing several matches, an npm package of the engine.

## Licence

MIT for this project. Keep the astronomy-engine MIT notice. Swiss Ephemeris (`pyswisseph`) is AGPL or commercial: use it only as a separate development test, and never bundle or ship it.
