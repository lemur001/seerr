# media-mcp fork of Seerr

This branch (`media-mcp`) is Seerr with personal recommendations and a few
Discover additions. It is based on a Seerr release tag (currently v3.5.2), not
on `develop`, so the database stays compatible with the matching stock
release and you can switch back at any time.

The recommendation engine is a separate project:
[MCP-for-Radarr-Sonarr-SABnzbd-Plex](https://github.com/lemur001/MCP-for-Radarr-Sonarr-SABnzbd-Plex).
Without it the fork behaves like stock Seerr plus the release badges and
Discover filters.

## What it adds

| Feature | Where |
|---|---|
| **For You** row at the top of Discover and a **For You** page (tabs: For You, Passed, Not interested, Watched) | `src/components/MediaMcp/ForYou*` |
| **Pass** and **Not interested** on recommended titles; **Recommended for you** box with the reasons on movie and series pages | `ForYouCard`, `ForYouNote` |
| Requested titles show **Added** with download and Plex progress until Plex reports them watched | engine side |
| **In theaters** / **Coming soon** badges on cards and movie pages, from TMDB release dates for your streaming region | `ReleaseBadge` |
| **Hide from Discover**: each user picks genres and keywords they never want to see (Settings, General) | `HiddenContentSettings`, `server/lib/mediaMcp.ts` |
| Trending also respects the user's Discover Language and hidden genres | `server/routes/discover.ts` |

Requests always go through Seerr's normal Request button, so permissions,
quotas and approvals work as usual. The fork never asks the engine to request
anything.

Each person's recommendations come from their own Plex watch history, matched
by their Plex account.

## Configuration

| Environment variable | |
|---|---|
| `MEDIA_MCP_URL` | Engine API, e.g. `http://host.docker.internal:3002` |
| `MEDIA_MCP_API_KEY` | The engine's `MEDIA_MCP_API_KEY` |

Per-user Discover filters are stored in `<config>/media-mcp.json`, outside
Seerr's database and `settings.json`. Stock Seerr ignores the file.

## Keeping the fork small

Every change to an upstream file is marked with a `media-mcp fork` comment.
New code lives in `src/components/MediaMcp/`, `server/lib/mediaMcp.ts`,
`server/routes/mediaMcp.ts` and `src/pages/foryou.tsx`. To move to a new
Seerr release:

```bash
git fetch upstream --tags
git rebase --onto vX.Y.Z v3.5.2 media-mcp   # replay the fork onto the new release
pnpm i18n:extract && pnpm typecheck && pnpm build
```

## Building

The Seerr Docker build works unchanged:

```bash
docker build -t seerr-media-mcp:local .
```

Building outside Docker on an older Linux (glibc before 2.38) needs the SQLite
module compiled locally: `cd node_modules/.pnpm/sqlite3@*/node_modules/sqlite3 && npx node-gyp rebuild`.
