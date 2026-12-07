# inv

A Pokémon TCG card browser. Pick an era, pick a set, get the cards with current market prices
from [TCGdex](https://tcgdex.dev). Or browse by Pokémon, or by illustrator, and star cards to keep
them in a favorites list that follows you across devices once you sign in. Favorites can be given a
priority and shared as a read-only link, and shopping lists split one order between several people.

Live at [inv.siffert.io](https://inv.siffert.io)

<p align="center">
  <img src="docs/screenshot.png" width="70%" height="70%">
</p>

## About this project

This is an old weekend project. It started as an attempt at a mobile-first website and turned into a
card list somewhere along the way. It is not actively maintained and I do not care for it much — I
had an AI rework it so it is not quite as bad as it was. Expect rough edges.

inv is an unofficial fan project. It is not affiliated with, endorsed by or sponsored by Nintendo,
The Pokémon Company, Creatures, Game Freak, Cardmarket or TCGplayer. Pokémon and all related names
and images are trademarks of their respective owners.

## Running it

```
npm install
npm run fetch-data
npm run dev
```

The site does not call the TCGdex API from the browser. It reads a snapshot of all sets and cards
from `data/`, which `npm run fetch-data` downloads through the public TCGdex API. Run it once before
starting the dev server. TCGdex needs no API key. Prices are only available per card, so a run
requests every card individually and takes a while. Pokémon TCG Pocket sets are skipped, as they
have no market prices.

Sign-in works out of the box against the Firebase project named in `.env`. For your own project,
see [Accounts](#accounts).

## Scripts

```
npm run dev            # dev server on :3030
npm run build          # typecheck, then production build into dist/
npm run start          # serve dist/ on 127.0.0.1:3030 behind nginx (what the server runs)
npm run preview        # serve dist/ on localhost only
npm run fetch-data     # refresh the set and card snapshot in data/
npm run build-indexes  # rebuild pokemon, artist and search indexes from the card files, no network
npm run typecheck      # tsc for the app and for vite.config.ts
npm run lint           # eslint
npm run format         # prettier
```

A pre-commit hook runs the formatter and linter.

## Deploying

The server runs `npm start`, which serves the **built** output from `dist/`. Build before
restarting, or there will be nothing to serve:

```
git pull
npm install
npm run build
pm2 restart inv
```

`data/` lives outside `dist/`, so a rebuild keeps the snapshot. Refresh it daily with a pm2 cron job,
started once from the repository directory on the server:

```
pm2 start npm --name inv-fetch-data --cron-restart "0 4 * * *" --no-autorestart -- run fetch-data
pm2 save
```

Each file is written to a temporary path and renamed into place, so the site keeps serving the
previous data while a refresh runs, and a failed set keeps its previous file.

`.env` is tracked and holds the public Firebase config. Server-only overrides go into `.env.local`,
which git ignores and Vite loads on top.

`npm run dev` is for local work only. Do not run it as the public server: it ships unbundled source,
and its hot-reload WebSocket makes phones prompt for local network access.

## How it works

- **React + Vite + TypeScript**, SCSS modules for styling.
- **Snapshot** in `data/`: `sets.json` holds every set plus `generatedAt` (when prices were
  fetched), `indexedAt` (when the card files and indexes were last written) and `eurPerUsd`, the ECB
  reference rate used to compare TCGplayer prices with Cardmarket ones. `cards/<setId>.json` holds
  each set's cards sorted by trend price. `pokemon.json` and `artists.json` index the same cards by
  Pokémon and by illustrator, with per-entry card files under `pokemon/` and `artists/`. A small
  Vite plugin serves the directory under `/data` in both `dev` and `preview`.
  `npm run build-indexes` regenerates the indexes from the card files already on disk, which is
  enough after a change to the index shape.
- **TanStack Query** fetches the snapshot and persists it to IndexedDB so a revisit is instant.
  Card and index queries are keyed by `indexedAt`, so any rebuild drops the old copies. The
  persisted cache carries a `buster` string in `main.tsx`; bump it whenever the shape of `sets.json`
  or the card files changes.
- **Modes**: the toggle top left cycles Sets, Pokémon and Artists, and reads Favorites while you are
  there. Each mode remembers its last page.
- **Search** filters the list you are on. "All cards named …" opens `/search?q=` with every matching
  card across every set, built from `data/search.json`.
- **Links**: the selected set and the open card live in the URL (`/market?set=<setId>&card=<cardId>`),
  so they can be shared.
- **Prices** come from TCGdex, which mirrors the Cardmarket and TCGplayer price guides. A card
  without a Cardmarket price shows its TCGplayer market price instead, in USD and tagged as such.
  Card details show a table with a row per printing and a column per marketplace, linking to each
  product page. Prices can be older than the snapshot; each card shows when its price was last
  updated. Cardmarket links filter for English near-mint offers, with a second link to German
  listings, and a PriceCharting search link sits below the table.
- **Totals** add up the displayed prices of a list. Cards priced only in USD are converted to EUR at
  `eurPerUsd` and counted in, and the total notes how many were converted.
- **Sorting** offers price, number, name, rarity and release date, plus priority on favorites. The
  choice is stored in `localStorage`, once for browsing and once for favorites, which default to
  priority.
- **Priorities**: a favorite can be marked as asap, urgent, normal or later from its tile or the card
  details.
- **Language**: the menu switches between English and German. It changes the interface and shows
  German set and card names where the snapshot has them, and is stored in `localStorage`.
- **Image overrides** replace a card image that TCGdex lacks or gets wrong. Admins set an image URL
  per card from the card details; the URLs live in `config/cardOverrides`. `npm run fetch-data`
  downloads them to `data/images/overrides/` and lists them in `data/overrides.json`, after which the
  site serves its own copy. A card whose original image has started working again is flagged to
  admins.
- **Variants**: the snapshot keeps which printings a card has (holo, reverse, 1st edition) and, where
  TCGdex names it, the holo pattern. The search box matches them, so "cosmos" finds the cosmos holos
  of a set.
- **Card grids** use `content-visibility: auto` so off-screen tiles cost almost nothing, and images
  load lazily with their aspect ratio reserved.
- **Theming** is a `data-theme` attribute on `<html>`. The menu cycles System, Light and Dark;
  System is the default and follows the OS preference live. An explicit choice is stored in
  `localStorage`. An inline script in `index.html` applies it before first paint.
- **Favorites** live in `localStorage` for guests and in Firestore for signed-in users. Firebase is
  loaded lazily, so guests never download it.

## Accounts

Sign-in is Google only, through Firebase Auth. It exists to sync favorites across devices, to
share them, and to keep shopping lists. No profile data is stored; the account id is the only thing that reaches the database,
plus the name you type when you share your favorites.

The Firebase web config lives in `.env` as `VITE_FIREBASE_*` keys. Those values are public by
design; access is controlled by `firestore.rules`.

To set up a new Firebase project:

1. Create a project, add a Web app, and copy its config into `.env`.
2. Authentication → Sign-in method: enable Google. Authentication → Settings: add the site domain
   to the authorized domains.
3. Firestore: create a database (Standard edition, production mode).
4. Deploy the rules:

```
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules
```

`.firebaserc` names the project and `firebase.json` points at the rules file.

### How favorites are stored

One document per user at `users/<uid>`, with a single field, `favorites`, a map keyed by card id:

```json
{
  "favorites": {
    "sv03-125": { "setId": "sv03", "addedAt": 1762436400000, "urgency": "asap" },
    "swsh4-25#Cracked Ice Holo": {
      "setId": "swsh4",
      "addedAt": 1762438000000,
      "cardId": "swsh4-25",
      "print": "Cracked Ice Holo"
    }
  }
}
```

`setId` tells the favorites page which card files to load, `addedAt` keeps the order. A favorite for
one specific printing is keyed `cardId#print`. `urgency` is the priority (`asap`, `urgent`, `normal`
or `later`); a favorite without it counts as `normal`.

- **Writes**: starring is a `setDoc` with `merge: true` on that one key, unstarring an `updateDoc`
  with `deleteField()`. There is no read-modify-write, so two devices never overwrite each other.
- **Reads**: one `onSnapshot` listener on the document while signed in.
- **Offline**: Firestore's persistent cache is enabled, so toggles work without a connection and
  sync when it returns.
- **Rules**: a user may read and write only `users/<their own uid>`, and only when the document holds
  exactly one key, `favorites`, holding a map.
- **Merge**: on the first sign-in on a device that already has guest favorites, a dialog offers to
  add them to the account.

Code: `src/util/ui/favorites/cloudFavorites.ts` holds the Firestore calls,
`FavoritesProvider.tsx` next to it switches between local and cloud and runs the merge,
`src/util/firebase/app.ts` initialises the SDK.

### How sharing works

A signed-in user can share their favorites as a read-only link, `/shared/<token>`. The token is the
id of a document in `shares/`:

```json
{
  "owner": "<uid>",
  "name": "Name shown to viewers",
  "favorites": { "sv03-125": { "setId": "sv03", "addedAt": 1762436400000 } },
  "updatedAt": 1762436400000
}
```

`favorites` is a copy of the user's map in the same shape. Viewers need no account.

- **Sync**: while a share exists, the owner's client listens to it and rewrites `favorites`
  whenever it differs from their own list, so the link stays current. Only `setId`, `addedAt`,
  `cardId`, `print` and `urgency` are copied.
- **Finding your share**: a query on `owner`, so the token is not stored in `users/<uid>`.
- **Stopping**: deletes the document; the link then finds nothing. Sharing again creates a new token.
- **Rules**: anyone may `get` a share by its token, but only the owner may `list` theirs, so tokens
  cannot be enumerated. Only the owner may create, change or delete it, `owner` cannot change, and
  the document holds exactly `owner`, `name` (1–40 characters), `favorites` (a map) and `updatedAt`.

- **Viewing**: `/shared/<token>` listens to the document, so the page follows the owner's changes
  live. Priorities shown there are the owner's and read-only; the star on a card adds it to the
  viewer's own favorites. A small `?` next to both explains this.

Code: `src/util/ui/favorites/cloudShares.ts` holds the Firestore calls, `ShareProvider.tsx` next to
it keeps the share in sync, `src/Pages/Shared/Shared.tsx` is the viewer page and provides
`SharedListContext`, which card tiles, the card list and the priority panel read the owner's
priorities from.

### How lists are stored

Shopping lists are for one order that is split between several people, for example a Cardmarket
order shared with a friend to save shipping. They are separate from favorites and need an account.
Each list is a document at `users/<uid>/lists/<listId>`:

```json
{
  "name": "Order with Alex",
  "people": ["Me", "Alex"],
  "items": {
    "<itemId>": {
      "cardId": "sv03-125",
      "setId": "sv03",
      "qty": 2,
      "person": "Alex",
      "boughtQty": 1,
      "addedAt": 1762436400000
    }
  },
  "createdAt": 1762436400000,
  "updatedAt": 1762436400000
}
```

`people` are plain names the order is split between; no account is needed for them. `boughtQty`
(0 to `qty`) records how many copies have been bought, since an order does not always arrive at
once; items written before it existed carry `bought: true/false` instead, which is read as all or
nothing and removed on the next write to that item. An item may also carry `print` for one specific
printing. The same card for the same person is one item whose
`qty` grows; the same card for two people is two items. The list page folds those back into one
row per card, with a line per person showing what they want and have bought. Cards are added from
the card details, where a picker chooses the list and one or more people at once.

- **Writes**: every change is an `updateDoc` on the fields it touches (`items.<itemId>.qty` and so
  on) plus `updatedAt`. Renaming or removing a person rewrites the `person` of their items, or
  deletes them, in the same update.
- **Reads**: one `onSnapshot` listener on the `lists` collection while signed in.
- **Rules**: only the owner may write their lists or list them, and only the owner may read a list
  unless it is shared (see below). A list holds `name` (1–40 characters), `people` (a list of at
  most 10), `items` (a map of at most 500), `createdAt`, `updatedAt` and, while shared, `shareToken`
  (a string). Item fields are not checked by the rules.

Code: `src/util/ui/lists/cloudLists.ts` holds the Firestore calls, `ListsProvider.tsx` next to it
exposes the lists and their actions. The pages are `/lists` (`src/Pages/Lists/Lists.tsx`) and
`/lists/<listId>` (`ListDetail.tsx`), reached through the Favorites / Lists tabs on the favorites
page.

### How sharing a list works

A list can be shared as a read-only link, `/shared/list/<token>`. Unlike shared favorites, nothing is
copied: the link points at the list itself, so viewers always see its current state.

- **Pointer**: sharing creates `listShares/<token>` holding `{ "owner": "<uid>", "listId": "<listId>" }`
  and sets `shareToken` on the list, both in one batch. The token is a random document id.
- **Viewing**: `/shared/list/<token>` reads the pointer once, then listens to the list document. No
  account is needed.
- **Stopping**: deletes the pointer and removes `shareToken` in one batch; the link then finds
  nothing. Sharing again creates a new token, so an old link stays dead. Deleting a shared list
  deletes its pointer too.
- **Rules**: anyone may `get` a pointer by its token, nobody may list pointers, and only the owner
  may create one (for a list that exists) or delete it. Pointers are never updated. Anyone may `get`
  a list whose `shareToken` names an existing pointer that points back at that same owner and list.
- **What viewers see**: the whole list document, so every field on a list is public while it is
  shared, including fields added later. The owner's uid is visible in the pointer, as it is in
  shared favorites; access is controlled by the rules, not by hiding it.

Code: `subscribeToSharedList`, `shareList` and `stopSharingList` in `cloudLists.ts`, the viewer page
`src/Pages/Lists/SharedList.tsx`, the owner's dialog `ListShareDialog.tsx`. Both pages render
through `ListView.tsx`, which has a read-only mode.

### Admin

A single admin role, granted by hand in the Firebase Console by creating `roles/<uid>` with
`admin: true`. Nobody can write roles from the app. Documents under `config/` are readable by
everyone and writable only by admins; `config/cardOverrides` holds the image overrides.
`src/util/admin/AdminProvider.tsx` exposes `isAdmin` through `AdminContext`.

## Known gaps

- There is no test suite.
- Prices are whatever TCGdex reports and are not validated.
- A card removed from the account can be offered again by the merge dialog on a device that still
  holds it as a guest favorite.

## License

Copyright 2026 Fabian Siffert

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).
