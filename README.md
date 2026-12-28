# Portfolio of Ridha Gnounou

My personal website, in English and French. The first screen is a 3D room: a 3D version of me at a desk follows the mouse, and a one-minute game, "Guard the pipeline", shows what the scanners of [SecureShip](https://github.com/ridha-gn/SecureShip) do.

It is a static site. Node builds the pages without installing anything, and the browser gets plain HTML, CSS and a few scripts. The 3D part uses [three.js](https://threejs.org), stored in this repository.

- **No tracking.** No cookies, no analytics, nothing loaded from another site. Fonts, logos and three.js are served from here, and the GitHub calendar is read when the site is built, not by your browser. The game keeps your best score in your own browser.
- **Strict content policy.** Every page carries a Content Security Policy that forbids inline scripts, inline styles and outside sources.
- **Works without 3D.** A picture stands in for the avatar until the 3D scene is ready, and stays when the browser cannot run it. Without JavaScript the pages still read normally; only the game and the run chooser of the SecureShip replay are hidden.
- **Respects reduced motion.** If your system asks for less movement, the avatar stays calm and nothing plays by itself.
- **Checked before it is published.** A broken link, a missing image description or leftover placeholder text stops the release.

## See it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```
node serve.mjs
```

Open http://localhost:4321/. The page is rebuilt when you save a file; refresh the browser to see the change. Stop with `Ctrl+C`.

## Change the content

All text lives in `content/`. You never need to touch the templates to change words.

| To change | Edit |
|---|---|
| Text of the home page, menu, skills, education, terminal | `content/en/site.mjs` and `content/fr/site.mjs` |
| What the avatar says | `avatar` in the same two files |
| Commits, clues and messages of the game | `content/en/game.mjs` and `content/fr/game.mjs` |
| A project | `content/en/projects/<name>.mjs` and the same file in `content/fr/projects/` |
| Email, LinkedIn, GitHub, CV, site address | `site.config.mjs` |
| Results and links of the SecureShip replay, days of the learning challenges, certificates, links of the experience section | `content/shared.mjs` |

Always change the English and the French file together.

Inside a text you can write `` `code` ``, `*emphasis*` and `[a link](https://example.com)`. A normal apostrophe is turned into a typographic one for you. In French, put a non-breaking space before `: ; ! ? %`.

### Change your CV

The CV button opens the address in `cv` in `site.config.mjs`. To serve the file from this site instead:

1. Copy the PDF to `public/`, for example `public/ridha-gnounou-cv.pdf`.
2. In `site.config.mjs`, set `cv: 'ridha-gnounou-cv.pdf'`.

The buttons follow by themselves, and an empty `cv` hides them. The file will be public, so check that it holds no phone number or address you want to keep private.

### Update a learning challenge

In `content/shared.mjs`, under `challenges`, change `days` and put today's date in `read`.

### Add a project

1. Copy `content/en/projects/weather.mjs`, give it a new name, a new `slug` and an `order` (the position in the list).
2. Do the same in `content/fr/projects/`, with the same `slug` and `order`.

`wide: 'drawing'` makes a tile as wide as the page and shows its picture whole. A project with a `sections` list also gets its own case-study page. `policy-as-code.mjs` is a good example to copy.

To show a picture on the card, set `cover: '<name>'` and `coverAlt: 'What the picture shows'` in both files, and add the picture as below.

### Add a skill

In `skills` of `content/en/site.mjs` and `content/fr/site.mjs`, a skill is `['Name', 'Where I used it', 'logo']`. The logo is a file of `public/img/tools/`, without `.svg`. To show a logo on the small labels of the project cards too, add the name to `logos` in `content/shared.mjs`.

### Add a screenshot

1. Save it as WebP in two widths, 1400 and 800 pixels, as `public/img/<name>-1400.webp` and `public/img/<name>-800.webp`.
2. Add `'<name>': [1400, height]` to `images` in `content/shared.mjs`.
3. Use it in a project with `{ fig: '<name>', alt: 'What the picture shows', cap: 'The caption' }`.

Look at every screenshot before you add it: no keys, no tokens, no private names.

## Check it

```
node --test tests/game-rules.test.mjs
node build.mjs
node check.mjs
```

The first command plays the rules of the game without a browser.
The build stops if a picture has no description. `check.mjs` then reads the built pages and fails if a link or image is broken, a page has no title or description, something is loaded from another site, or placeholder text is left. GitHub runs the same commands on every pull request.

## Publish

`.github/workflows/pages.yml` publishes to GitHub Pages at https://ridha-gn.github.io/portfolio/ on every push to `main`, after the checks pass.

It needs one setting, once: **Settings > Pages > Build and deployment > Source: GitHub Actions**.

The same workflow runs every night to refresh the GitHub calendar. GitHub stops nightly runs after 60 days without a commit in the repository. You can switch them on again in the **Actions** tab. To refresh the numbers yourself, sign in with the [GitHub CLI](https://cli.github.com) and run `node activity.mjs`.

To update the site later: change the text, look at it with `node serve.mjs`, commit, and push to `main` or open a pull request.

To go back to an older version: revert the commit and push. The site follows `main`.

### Use your own domain

1. Buy or claim the domain and add it in **Settings > Pages > Custom domain**. GitHub shows the DNS records to create.
2. Change the default address in `site.config.mjs` to the new one, for example `https://example.com`.

## How it is built

```
build.mjs          builds content + templates into dist/
serve.mjs          local preview
check.mjs          quality checks on dist/
activity.mjs       reads my public GitHub activity into content/activity.json
site.config.mjs    address and contact links
content/           every text, one folder per language
src/pages, parts   HTML templates
src/styles         CSS, joined in name order
src/scripts        see below
avatar/            the Python code that makes the 3D model
tests/             the rules of the game
public/            files copied as they are: pictures, fonts, icons
```

| Script | What it does |
|---|---|
| `room.js`, `room3d.js` | The first screen. The 3D part loads after the page, and pauses when it is out of sight |
| `play.js`, `game.js`, `game-rules.js`, `game3d.js` | The game. It is downloaded when someone presses Play |
| `person.js`, `face.js`, `desk.js`, `kit3d.js`, `stage3d.js` | The avatar, its eyes and mouth, the objects on the desk, light and materials, and the quality control that keeps slow computers smooth |
| `badge.js`, `gate.js`, `nav.js` | The badge, the pipeline replay, the menu |
| `sky.js` | The moving dots behind the pages. They stop when the tab is hidden or the game is open, and stand still with reduced motion |
| `activity.js`, `terminal.js` | The labels of the GitHub calendar, the typing in the terminal |
| `avatar.bin`, `three.js` | The 3D model (about 450 KB) and the 3D library |

### The avatar

The avatar is not a photo and not a downloaded model. `avatar/sculpt.py` shapes it from simple forms, paints it and writes `avatar.bin`. You only need this to change how it looks:

```
pip install -r avatar/requirements.txt
python avatar/sculpt.py
```

Then copy `avatar/avatar.bin` to `src/scripts/avatar.bin`. The still pictures `public/img/avatar-*.webp` are screenshots of the same model, so take new ones if the look changes.

### The pipeline replay

The replay on the SecureShip page shows recorded runs of [SecureShip](https://github.com/ridha-gn/SecureShip). Nothing runs live: the results were read from GitHub and written in `content/shared.mjs`, and each one links to the real run.

## Limits

- GitHub Pages cannot send custom HTTP headers, so the content policy is set in the page itself. Rules that only work as headers, such as `frame-ancestors`, are not active.
- The checks do not visit other websites. Open the outside links yourself from time to time.

## Licences of other people's work

- Red Hat Text, Red Hat Mono and Bodoni Moda (on the badge): SIL Open Font License. The texts are in `public/fonts/`.
- Tool logos: [Devicon](https://devicon.dev) (MIT License) and [Simple Icons](https://simpleicons.org) (CC0). The details are in `public/img/tools/LICENSE.txt`. The logos belong to their owners.
- three.js: MIT License. The text is in `src/scripts/three.LICENSE.txt`, and it is published with the site.
