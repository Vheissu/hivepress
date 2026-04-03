# HivePress

HivePress is a pnpm monorepo for building Hive blockchain frontends with a CMS-style architecture. The project borrows the extension model from WordPress, but targets Hive-native UI concerns such as feeds, profiles, wallets, communities, witnesses, proposals, notifications, search, plugins, and themes.

At a high level:

- `packages/frontend` is the Aurelia single-page app
- `packages/backend` is the Fastify API and local admin/state layer
- `packages/core` contains shared types, DI tokens, plugin contracts, and registries
- `packages/plugin-*` provide modular feature packages
- `packages/theme-default` contains the default visual theme

## Current Status

The repository already contains a strong foundation:

- Hive feed, profile, post detail, wallet, communities, proposals, witnesses, notifications, login, settings, and search screens
- A Fastify backend with routes for auth, config, drafts, templates, scheduled posts, notifications, moderation, analytics, plugins, themes, search, and image proxying
- Core registries for plugins, components, routes, menus, widgets, and settings
- Multiple feature packages that implement plugin contracts
- SQLite-backed local state for admin/configuration features

This repo is not a finished drop-in replacement for an existing Hive frontend yet. Some extension points are in place before full runtime assembly is complete. The project is best understood as a framework-oriented foundation that is already usable for development, prototyping, and incremental productization.

## What Changed Recently

This repo now has a cleaner baseline:

- `pnpm build` succeeds across the workspace
- `pnpm test` no longer fails just because a package has no tests yet
- frontend search now uses the backend `/api/search` endpoint instead of a fake tag proxy
- frontend config loading now matches the backend contract
- backend config values support structured JSON, not only strings
- backend auth middleware exits correctly after sending `401` or `403`
- the editor plugin now registers its service in DI
- the app shell now reads real site config for branding and footer links
- notifications use the real API contract and support authenticated polling when a backend JWT is available

## Tech Stack

- Node.js 20+
- pnpm workspaces
- TypeScript
- Aurelia 2
- Vite
- Fastify
- Better SQLite3
- `@hiveio/dhive`
- Vitest

## Repository Layout

```text
.
├── package.json
├── pnpm-workspace.yaml
├── packages
│   ├── backend
│   ├── core
│   ├── frontend
│   ├── plugin-analytics
│   ├── plugin-communities
│   ├── plugin-editor
│   ├── plugin-hive-engine
│   ├── plugin-notifications
│   ├── plugin-proposals
│   ├── plugin-seo
│   ├── plugin-wallet
│   ├── plugin-witnesses
│   └── theme-default
├── DESIGN.md
├── tech-spec.md
└── mocks
```

## Package Guide

### `packages/core`

Shared runtime contracts and models:

- plugin manifests and plugin context
- DI tokens for Hive, auth, notifications, and site config services
- route, menu, widget, settings, and component registries
- core Hive domain models such as posts, accounts, communities, proposals, witnesses, and notifications

### `packages/frontend`

Main Aurelia application:

- route definitions for the current shell app
- reusable components such as post cards, comments, navbar, avatar, vote button, widgets, and markdown rendering
- frontend services for Hive RPC access, auth, notifications, markdown, and site config
- Vite-based dev and production build

### `packages/backend`

Fastify API and local state layer:

- JWT-based auth verification endpoint
- site config persistence
- drafts, templates, and scheduled posts
- notifications and moderation queues
- analytics ingestion and summary endpoints
- plugin/theme state APIs
- search index and query endpoints
- image proxy endpoint
- SQLite bootstrapping and schema initialization

### Feature Plugins

- `plugin-analytics`: analytics dashboard and client analytics service
- `plugin-communities`: community cards, headers, rules, and community-oriented UI
- `plugin-editor`: markdown editor, templates, beneficiaries, and draft helpers
- `plugin-hive-engine`: Hive Engine wallet-oriented UI
- `plugin-notifications`: notification bell and notification list UI
- `plugin-proposals`: DHF proposal cards and voting surfaces
- `plugin-seo`: SEO service and metadata helpers
- `plugin-wallet`: wallet overview plus transfer, power, and delegation modals
- `plugin-witnesses`: witness table and witness-voting UI

### `packages/theme-default`

Default theme styles and theme package metadata.

## Requirements

- Node.js `>=20.0.0`
- pnpm `9.15.4` or compatible

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start the frontend

```bash
pnpm dev
```

This runs the Vite frontend on `http://localhost:3000`.

### 3. Start the backend

In a second terminal:

```bash
pnpm dev:backend
```

This runs the Fastify backend on `http://localhost:3001`.

### 4. Run both together

```bash
pnpm dev:all
```

## Workspace Commands

From the repository root:

```bash
pnpm dev
pnpm dev:backend
pnpm dev:all
pnpm build
pnpm build:frontend
pnpm build:backend
pnpm test
pnpm lint
pnpm clean
```

## Environment Variables

The backend reads configuration from `packages/backend/src/config.ts`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | Fastify listen port |
| `NODE_ENV` | `development` | Environment mode |
| `DB_TYPE` | `sqlite` | Storage backend selector |
| `SQLITE_PATH` | `./data/hivepress.db` | SQLite database path |
| `DATABASE_URL` | empty | PostgreSQL connection string |
| `MONGODB_URL` | empty | MongoDB connection string |
| `MONGODB_DB_NAME` | `hivepress` | MongoDB database name |
| `RPC_NODES` | built-in list | Comma-separated Hive RPC nodes |
| `JWT_SECRET` | generated at startup | JWT signing secret |
| `IMAGE_PROXY_ENABLED` | `false` | Enables image proxy endpoint behavior |
| `SEARCH_INDEX_ENABLED` | `false` | Enables search indexing features |
| `ANALYTICS_ENABLED` | `true` | Enables analytics tracking |
| `DEBUG` | `false` | Extra debug behavior |

Example:

```bash
PORT=3001 \
SQLITE_PATH=./packages/backend/data/hivepress.db \
JWT_SECRET=change-me \
RPC_NODES=https://api.hive.blog,https://api.openhive.network \
pnpm dev:backend
```

## Backend API Overview

Current route groups:

- `/api/auth`
  - `POST /challenge`
  - `POST /verify`
  - `GET /me`
- `/api/config`
  - `GET /`
  - `GET /:key`
  - `PUT /`
  - `DELETE /:key`
- `/api/drafts`
- `/api/templates`
- `/api/scheduled-posts`
- `/api/notifications`
- `/api/moderation`
- `/api/analytics`
- `/api/plugins`
- `/api/themes`
- `/api/search`
- `/api/image-proxy`

Most admin or user-specific endpoints rely on JWT auth. The frontend currently performs best-effort backend token exchange after Keychain sign-in so APIs such as notifications can work when the backend auth round-trip succeeds.

## Database

The default development database is SQLite via Better SQLite3.

Tables currently initialized by the backend include:

- `site_config`
- `users`
- `drafts`
- `templates`
- `scheduled_posts`
- `notifications`
- `mod_actions`
- `mod_rules`
- `analytics_views`
- `widget_placements`
- `menu_items`
- `plugin_state`
- `search_index`

## Frontend Architecture

The frontend currently combines two layers:

1. A directly assembled Aurelia app shell in `packages/frontend`
2. A reusable extension model from `packages/core` and the `plugin-*` packages

Important frontend services:

- `HiveService`: reads from Hive RPC nodes and handles failover
- `AuthService`: client login/session state plus best-effort backend JWT exchange
- `NotificationService`: notification polling and read-state updates
- `SiteConfigService`: local and backend-backed site configuration
- `MarkdownService`: markdown rendering helpers

## Plugin Architecture

The extension model lives in `packages/core`:

- `IHivePressPlugin`
- `IPluginManifest`
- `IPluginContext`
- `PluginManager`
- `RouteRegistry`
- `MenuRegistry`
- `WidgetRegistry`
- `SettingsRegistry`
- `ComponentRegistry`
- `HookRegistry`

Plugins can:

- register services into the Aurelia container
- add routes
- add menu items
- register settings pages
- override components
- register widgets
- add hooks

The feature packages in `packages/plugin-*` implement this contract. Runtime assembly is partially implemented in core, while the main frontend shell is still assembled explicitly. If you want full plugin-driven bootstrapping, the next logical step is wiring the frontend startup path through `PluginManager`, route composition, menu composition, and site-config-driven enablement.

## Theme Architecture

Themes are represented separately from plugins. The default theme currently ships as `packages/theme-default` and contains the base CSS theme definitions. Backend theme routes manage theme activation state and theme configuration persistence.

## Search

There are now two distinct search-related pieces:

- the backend `/api/search` endpoint, backed by the local `search_index` table
- the frontend search UI, which now queries that endpoint directly

If you want richer search in production, you will likely want:

- chain-to-index synchronization
- background indexing jobs
- better ranking than `LIKE` + recency
- user/community/tag result types

## Notifications

Notifications are stored in the backend database and served from `/api/notifications`.

Frontend behavior:

- polls the API for live notifications
- marks individual notifications as read
- marks all notifications as read
- clears unread counts locally

Because notifications are JWT-protected, they work best when the backend auth exchange succeeds during login.

## Development Notes

- The frontend uses `@hiveio/dhive`, which increases the main client bundle size.
- The current production build completes successfully, but Vite warns that the main bundle is large.
- Search, config, notifications, and editor-related wiring are now aligned more closely between frontend and backend.
- The repo still needs real automated tests. The workspace test command is configured to pass when no tests exist so that development is not blocked, but that is not a substitute for coverage.

## Recommended Next Steps

If you want to keep pushing HivePress toward production readiness, the highest-value next steps are:

1. add real unit and integration tests for frontend services, backend routes, and plugin registries
2. wire the frontend bootstrap through `PluginManager` so enabled plugins drive runtime route/menu/component composition
3. move more hardcoded shell data into backend-backed site configuration
4. add background jobs or sync tasks for notifications, indexing, and analytics aggregation
5. split the frontend bundle more aggressively to reduce the main chunk size

## Related Docs

- [DESIGN.md](./DESIGN.md)
- [tech-spec.md](./tech-spec.md)

## License

MIT. See [LICENSE](./LICENSE).
