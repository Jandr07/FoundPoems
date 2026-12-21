# Found Poems

Run `npm start` with Node.js 20 or newer and open [the local preview](http://127.0.0.1:5173/). No package installation or external services are needed. The server listens on this computer only. You can also open `index.html` directly to try the reading features.

## Drawing

The tree draws itself and stays centered until you scroll. A pair of leaves turns as you explore each branch. Only opening the branch reveals its poem. Tap the trunk for today’s selection.

Scroll down to watch single leaves fall from the branches, catch a breeze and rise into the title. Ink spreads from each leaf to form *Found Poems*. Scroll back up to return the leaves to their twigs. On wider screens, the hills and foreground grasses move at different speeds.

On wide screens, hover over a ridge, a grove or the grasses to wake the drawing. Click or tap a spot to open a poem. You can also Tab through the landscape after the branches and press Enter to read.

The nine-dot button holds sound, project information and the unlocked archive. Tap the sun by the date to replay. Click the paper or press a key to skip the drawing. Direct poem links and reduced-motion preferences bypass the intro. Use the local server for the animation, since browsers can block canvas access on file URLs.

## Reading

- The daily selection rotates at local calendar-day boundaries on page load. Follow a word to another poem containing it. If no other poem uses that word, the reader prioritizes unseen poems.
- The illustration has a common ink drawing and a different set of twigs and ink leaves for each browser. The browser saves its seed and the IDs of poems visited. The archive appears after two different poems.
- Archive search matches words and phrases across line breaks. The link icon copies the current poem URL. Localhost links work only on the machine running the site.
- The breeze is synthesized in the browser and starts muted. The page respects reduced motion settings.

## Editing the collection

Poems live in Firebase (Firestore, project `foundpoems-7748d`). Edit them at `/admin` (sign in with Google; only the UID in `firestore.rules` can write). Tick **Published** and save. The live site updates by itself within about a minute: on Vercel, `/collection.js` is rewritten to `api/collection.js`, which builds it from Firestore and caches it for 60 seconds. No push is needed.

If Firestore is unreachable, the API serves the snapshot in `data/poems.json`. Refresh that snapshot (and the local preview's `collection.js`) now and then with `npm run publish-poems`, then commit. The local server (`npm start`) serves the static `collection.js`. Each poem has a permanent three-digit ID that powers its link and is never reused. “Take down” in `/admin` erases the poem's text and keeps the ID reserved, so its old link stays dead and can never point at a different poem. The “Nº” readers see is separate: it is the poem's position among the poems published right now, so it never has gaps. Unticking **Published** hides a poem the same way but keeps its text as a draft. The optional `note` shows as “Behind the poem”. Keep names and contact information out of public poems.

## Contributors

Poets sign in with Google at `/contribute` and send poems for review (stored in the Firestore `submissions` collection, readable only by the author and the editor). In `/admin` → **Submissions** the editor can fix line breaks, then **Publish** (creates the next poem and shows it on the site within a minute) or **Decline** with an optional note the poet sees. Authors can edit or withdraw a poem while it's pending. Poem documents never hold personal data, since published ones are public.

## Private requests

“Who wrote this?” requests go to `POST /requests`. On Vercel that is `api/requests.js`, which saves them to the private Firestore `requests` collection; read them in `/admin` → **Requests**. When a poem came from a contributor who agreed to forwarding, the request shows their email so the editor can pass it on. The local server (`npm start`) still writes `requests.jsonl`, which is gitignored. No mail is sent automatically.

Firestore security rules live in `firestore.rules`. Firebase doesn't read them from git: paste changes into Firestore → Rules → Publish.

[Illustration and prompts](ART.md) · [EB Garamond license](assets/OFL.txt)
