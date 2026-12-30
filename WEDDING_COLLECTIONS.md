# Wedding collections

## Combined wedding stories

Keep one canonical URL per couple. Start with the PA Supabase procedure
`TOV wedding collections — authoring and publishing`. Keep each gallery
record in `data/weddings`. Add `data/stories/<slug>.json` with a verified venue
and location (empty if unknown), a two-part heading and three short scenes.
See `ia-jared.json`. The renderer is `wedding_story.py` with
`templates/wedding-story.html`. Blackwell and Belle Gardens remain individually
maintained. Their inline main films are local web renditions. Refresh those
explicitly when replacing a Drive master.

Select three visually distinct moments from the actual approved film.
For each scene use an object with a short verbatim `quote` and a verified
`speaker`. Listen to the recording. Check the words, context and voice,
especially with multiple speakers in toasts. Keep source times privately.
Vary the mood across stories. Let the quotes stand alone without narration.
Never invent or paraphrase. If the audio is unclear, find a different line.
Export silent, inline-ready H.264 MP4 loops in `weddings/<slug>/story/`
as 1.mp4, 2.mp4 and 3.mp4. Trim off transitions, blend the end into the
opening and inspect the wrap. Extract each matching JPEG from the first
decoded frame of the final loop. If replacing media, version the URLs to
avoid old cached stills. Keep motion noninteractive and captions visible.
Wait for playback before fading up and pause outgoing clips immediately.
Check reduced motion, cold starts, narrow and landscape phones and desktop.
Test every hash and portrait film. Withdraw story media as well as the page
when removing a publication. Avoid committing unapproved drafts.

The top Films menu and all-films links now open `/weddings/`; the original
`films.html` portfolio is available as Highlights from collection navigation.
The archive includes every identified wedding collection with at least one
uploaded delivery film, including one-film and partial collections. Names come
from Drive and dates from Supabase; unknown wedding dates are omitted. Empty
folders do not get empty public pages.

For navigation-only edits to city pages, run
`python3 build_location_pages.py --navigation-only`. The live city pages contain
later editorial changes that the original full generator does not yet include;
do not run its default full rebuild merely to change navigation.

Luke approved public viewing and live publication on September 10, 2026.
Each published film has anyone-with-link viewer access. Folder permissions
are preserved; the site never links to delivery folders. Film titles have no descriptive captions and the page has no Drive
file/folder link. Preserve this presentation for future collections. Drive's own
embedded player can still expose its native file controls; it is not a mechanism
for hiding video file URLs from viewers.

## Architecture

- Google Drive owns the original videos. The page streams Drive's `/preview`
  player directly, with one active iframe. No private files, API keys,
  or Supabase credentials are shipped to visitors.
- Selected covers are stored at `images/weddings/covers/<slug>.jpg` and used
  by archive cards and couple-page social previews. Each record keeps its cover
  source and frame timestamp. These choices survive changes in playback order.
  Records without a selected cover fall back to the main-film thumbnail at
  `images/weddings/<first-drive-id>.jpg`. No expiring image URLs reach visitors.
- A small record per couple is stored as JSON in Supabase `memory`, tagged
  `tov-wedding-gallery`. Its checked-in copy is `data/weddings/<slug>.json`.
- `build_weddings.py` validates those records and generates `/weddings/` and
  `/weddings/<slug>/index.html`. Shared `weddings.css` and `weddings.js` control
  the archive and fallback layout. A new couple requires data, not new page code.
- The archive searches names/date and reveals 24 cards at a time. It loads no
  video players. Each couple loads only its own seven (or other number of) film
  metadata records. Tested with 350 collections.
- Video content stays live in Drive. New files are NOT silently published:
  an AI adds verified files to the couple's record, then regenerates/publishes.
  Replacing a file's content while preserving its Drive ID updates playback.
- Drive still controls the actual player UI and availability. These embeds
  depend on Drive's sharing, processing, and traffic limits. Switching video
  hosting later should extend the shared renderer, not rebuild every page.

## AI authoring workflow

1. Read the Supabase note `TOV wedding collections — authoring and publishing`
   and the repo's `WEDDING_COLLECTIONS.md`. Find the couple in `weddings` for
   verified names/date; do not export contact, payment, or contract fields.
2. Find their delivered-video folder in personal Drive. Use a direct folder
   listing; keyword search can miss uploaded videos. Select finished videos
   deliberately, excluding raw footage, contracts, alternate drafts, and
   unrelated files. Read each file's permission metadata.
3. Create/update a `memory` reference titled `TOV wedding gallery — <slug>`,
   tagged `tov-wedding-gallery` and `takeonevisuals`; body is ONLY valid JSON
   matching the existing record. `schema_version` is 1. Use a stable unique
   lowercase slug, adding date if names collide. Do not rename existing slugs.
4. Mirror that JSON into `data/weddings/<slug>.json`. Export only this allowlisted
   data. The exact useful query is:

   ```sql
   select body::jsonb as gallery
   from memory
   where kind = 'reference' and status = 'active'
     and tags @> array['tov-wedding-gallery']
     and title = 'TOV wedding gallery — rachel-ryan';
   ```

   The AI can write the returned object directly; no database password is needed.
5. Keep `status: "draft"` until publication is authorized and every selected
   video is playable by the intended audience. Use `python3 build_weddings.py
   --preview` locally to include drafts. Preview output is NOT a privacy boundary
   and MUST NOT be committed or pushed. It is marked noindex for indexing only.
6. For public playback, each selected Drive file needs `anyone`/`reader` access.
   Luke authorized public viewing and this full archive expansion. For later
   work outside that scope, obtain authorization before exposing restricted files. Use file-level
   grants with `allowFileDiscovery: false`; never expose the whole delivery
   folder or give editing access. Preserve all existing permissions. Check an
   anonymous preview as well as permission metadata. A logged-in owner seeing a
   video is not proof that public playback works.
7. Set the record to `published` in Supabase and its JSON copy. Run:

   ```sh
   python3 sync_wedding_thumbnails.py
   python3 build_weddings.py
   python3 -m unittest discover -s tests -p 'test_weddings.py'
   node --check weddings.js
   python3 sync_wedding_thumbnails.py --check
   python3 build_weddings.py --check
   ```

8. Commit only relevant files. Follow the Supabase `Clean pushes to a shared
   live site` runbook: rebase immediately before pushing, regenerate/check after
   rebase, push without force, confirm GitHub Pages deployed that commit.
9. Verify the live archive, direct couple URL, and film links (`#ceremony`, etc.).
   Save the current live URLs and state in the Supabase authoring note.

## Record rules

Array order is film order; the first video opens by default. Each video needs a
stable `id`, viewer-facing `title`, verified `drive_id`, `landscape` or `portrait`
format, and short factual `description`. Dates use YYYY-MM-DD or `null` when unverified. Never use an upload date as
a wedding date. Undated collections sort after dated collections. No guessed venue,
runtime, or wedding details. Unknown fields, unsafe slugs, and duplicate film IDs
are rejected. Set status to `draft` to withdraw a collection on the next build;
the generator removes only its own generated pages.

The public site does not query the personal Supabase database at visitor runtime.
The existing memory table's protections remain intact. Future automation can use
the same record export/build flow without exposing private business records.

## Covers and incomplete deliveries

The first `videos` entry opens by default. A separately chosen `cover` is stable
even when more films are delivered or their order changes. Luke requested
flattering, deliberately selected covers on September 10, 2026. All 19 original
collections have selected covers: 14 existing YouTube designs, four stills from
local or media-library copies, and one frame captured from the Drive player.

Optional `cover` metadata has exactly three fields:

```json
{"source": "drive", "video_id": "ID_OF_A_FILM_IN_THIS_COLLECTION", "time_seconds": 2370}
```

`source` is `drive`, `youtube`, or `twelvelabs`. YouTube uses its 11-character
video ID and `time_seconds: null`; Drive uses a film ID already in the record;
TwelveLabs uses its 24-character video ID and a nonnegative frame timestamp.
Save the selected JPEG to `images/weddings/covers/<slug>.jpg` before building.
Choose clear faces, flattering expressions and lighting, kisses, or first-dance
moments. Inspect the actual image and avoid fades, motion blur, player controls,
and unrelated guests. Keep only the JPEG and public provenance in the repo,
never signed stream URLs, keys, or local media-library details.

`sync_wedding_thumbnails.py --check` verifies all selected covers exist. Even
`--refresh` preserves selected covers; it refreshes only automatic fallback
thumbnails. Missing selected images fail validation instead of silently
reverting to an opening frame. To change a selected cover, deliberately replace
its JPEG and update the source metadata.

To add a newly delivered film, update the same record and rebuild. New couples
can be published with one film. Prefer a finished wedding film when available,
but a ceremony or highlight can open a partial collection.

September 10 inventory: Cole & Caitlin's delivery folder is empty. Jennifer's
latest ceremony (v4) and the loose `Wedding Video Final.mov` from June 2022
need confirmed couple names. Do not guess their identities. Excluded raw
footage, superseded edits, photos, and unrelated commercial/family uploads.
Moriah & Dane includes their latest wedding film and nine delivered video
messages. Video book versions are labeled separately.

## Titled film thumbnails

Use a flattering still from each film with soft blur, centered white serif
lettering and enough contrast at phone size. The lead image uses the couple's
names. Additional images identify the film or message number. Match the
existing cards in images/weddings/titles/<slug>/<film-id>.jpg. Use 16:9,
1200×675 for the archive and 720×405 for alternate films. Keep each URL
public, unique and stable. data/wedding-titles.json selects the archive
and sharing image independently of playback order. Keep original curated
covers as fallbacks. For a new couple, add the mapping and every thumbnail
together. Recheck the two manually maintained pages separately.

These cards belong in the archive and individual film choices. Keep the
inline player directly operable. Never use a titled or blurred poster for
a silent story loop. Those posters must match the decoded first frame.

## Video search

Record the first public TOV publication timestamp for the lead film in
data/wedding-publications.json with the supporting release commit, verified
runtime in seconds and matching film and Drive IDs. Do not use the wedding
date or a recent build timestamp. Leave an unverified record out until verified.
build_weddings.py generates one VideoObject per recorded lead film and its
matching entry in weddings/sitemap.xml. Keep decorative loops out of both.
Review city links when adding collections. Validate generated files and
submit updated sitemaps in Search Console. A successful submission does
not confirm that a page or its video has been indexed.
