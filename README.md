# Personal site

A static personal website built with [Astro](https://astro.build), with a hand-drawn pixel-art look. All art is drawn in CSS or small SVGs in this repo. It has three pages:

- **Home** (`/`): a game-style title screen with your name, bio and menu buttons over a slowly spinning cube panorama made from six of your own in-game screenshots (`public/panorama/`, shown by `src/lib/panorama.ts`).
- **Advancements** (`/advancements/`): a branching tree of milestones. Drag to pan and scroll to zoom on desktop. On phones it turns into a vertical list. Click any square for details.
- **Resume** (`/resume/`): shows the resume exactly as the PDF looks, with Open and Download buttons. A PDF download is also linked in the header and footer of every page.

## Run it locally

You need Node.js 22.23.4 or newer.

```sh
npm install
npm run dev       # http://localhost:4321 with live reload
npm run build     # builds the static site into dist/
npm run preview   # serves dist/ to check the production build
```

## Where to edit things

| What | File |
| --- | --- |
| Name, bio, email, GitHub and LinkedIn links | `src/data/site.json` |
| Advancement nodes | `src/data/advancements.json` |
| About page (bio, stats, currently, inventory) | `src/data/about.json` (set `placeholder` to false once filled in) |
| Link preview image (iMessage, LinkedIn) | `public/og.jpg` (1200×630) |
| Resume PDF | `public/resume.pdf` (replace the file and keep the same name) |
| Resume page preview | `public/resume-preview.png`, page 1 of the PDF as an image. After replacing the PDF, regenerate it with `pdftoppm -png -r 200 -singlefile public/resume.pdf public/resume-preview` |
| Images for nodes | `public/images/` |
| Pixel icons | `src/lib/icons.ts` |
| Colours and fonts | `src/styles/global.css` |

## Adding advancements

Every node lives in `src/data/advancements.json`, inside the `"nodes"` list. The tree lays itself out automatically, so you never set positions by hand. To add a node, copy an existing one, give it a new `id`, and set `parent` to the `id` of the node it should branch from.

```json
{
  "id": "first-paper",
  "parent": "first-lab",
  "title": "First Paper",
  "description": "Co-authored a workshop paper on ...",
  "date": "May 2023",
  "icon": "scroll",
  "status": "unlocked",
  "links": [{ "label": "PDF", "url": "https://example.com/paper.pdf" }],
  "images": [{ "src": "/images/figure.png", "alt": "Main result" }]
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Unique name, letters, numbers and dashes. |
| `parent` | yes | The `id` of the node this one grows from. Exactly one node, the root, has `null`. |
| `title` | yes | Shown under the square and at the top of the panel. |
| `description` | no | A sentence or two for the panel. |
| `date` | no | Any text, such as `"2024"` or `"Mar 2024"`. |
| `icon` | no | One of `house`, `flask`, `book`, `scroll`, `chart`, `dice`, `coin`, `hammer`, `gear`, `star`, `trophy`, `lock`. Defaults to `star`. |
| `status` | no | `"unlocked"` (default) or `"locked"`. Locked nodes are greyed out, show a padlock and read "Coming soon". |
| `color` | no | A hex colour. Set it on a branch node (a direct child of the root) to colour that whole branch. |
| `links` | no | A list of `{ "label": "...", "url": "..." }` shown as buttons in the panel. |
| `images` | no | A list of `{ "src": "...", "alt": "..." }`. Put image files in `public/images/` and write the path as `/images/name.png`. |

Children appear in the order they are listed in the file. The direct children of the root are the main branches (Research, Projects & Competitions, Programs), so adding a new branch is just a new node whose parent is the root id (`georgia-tech`).

If something is wrong, such as a duplicate `id`, a `parent` that doesn't exist or an unknown icon, `npm run build` stops with a message that names the node.

To draw a new icon, add an 8×8 grid to `ICONS` in `src/lib/icons.ts`. Each character is one pixel and maps to a colour in `PALETTE`, and `.` is transparent.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds the site and publishes it every time you push to `main`.

1. Create a repository on GitHub and push this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push a commit, or run the workflow from the **Actions** tab. When it finishes, the site URL appears on the workflow run and under **Settings → Pages**.

### User site or project site (the base path)

GitHub Pages serves a site at one of two kinds of address, and Astro needs to know which one so links and assets point to the right place. The workflow works this out from the repository name, so usually you don't have to do anything.

| Repository name | Site address | Base path |
| --- | --- | --- |
| `<username>.github.io` (user site) | `https://<username>.github.io/` | `/` |
| anything else, such as `website` (project site) | `https://<username>.github.io/website/` | `/website` |

It does this by setting the `SITE_URL` and `BASE_PATH` environment variables, which `astro.config.mjs` reads. To build a project site locally with the same paths:

```sh
BASE_PATH=/website npm run build && npm run preview
```

Every internal link goes through the `url()` helper in `src/lib/url.ts`, so it picks up the base path. Use it for any new link or image you add to a page (`href={url('/resume/')}`). Paths in `advancements.json` images are prefixed for you.

### Custom domain

To use your own domain, set it up under **Settings → Pages → Custom domain**, then add two repository variables under **Settings → Secrets and variables → Actions → Variables**: `SITE_URL` set to `https://yourdomain.com` and `BASE_PATH` set to `/`.

## Changing the panorama

Take six screenshots from one spot with the HUD hidden and FOV 90: facing north, east, south and west, then straight up and straight down. Crop each to a centred square, then save them in `public/panorama/` as JPGs named by direction:

| File | View |
| --- | --- |
| `nz.jpg` | north |
| `nx.jpg` | east |
| `pz.jpg` | south |
| `px.jpg` | west |
| `py.jpg` | up |
| `ny.jpg` | down |

## Art and fonts

The home page panorama is made from your own screenshots. Every icon, frame and background texture elsewhere on the site is original, drawn in this repo with CSS and SVG rectangles. The heading font is [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), an open-source font (SIL Open Font License) bundled through `@fontsource/pixelify-sans`. Body text uses your system font for readability.

## Small delights

`src/lib/delights.ts` adds three extras on every page:

- **Click sounds**, off by default. Visitors turn them on with the "Sound" toggle in the header (or the top-right corner on the home page). The sounds are generated in the browser, so there are no audio files.
- **Advancement toasts** for site milestones: first visit, visiting every page, opening the resume PDF, and opening every trip on the About page. Progress is saved in the visitor's browser (localStorage).
- **An easter egg:** type the Konami code (↑ ↑ ↓ ↓ ← → ← → B A), or tap the name on the home page 7 times.

## Day and night

The home panorama follows the visitor's local clock: blue sky by day, orange at dawn and dusk, and the original night scene after dark. `public/panorama/sky-*.png` are masks (white = sky) used to recolour the sky. Add `?time=day`, `?time=dusk` or `?time=night` to the home page URL to preview a time.

## Visitor stats

The site can count visitors with [GoatCounter](https://www.goatcounter.com) (free, no cookies). Create a site there, turn on "Allow adding visitor counts on your website" in its settings, and put its code (the part before `.goatcounter.com`) in `goatcounter` in `src/data/site.json`. The home page then shows the total next to the advancements count.
