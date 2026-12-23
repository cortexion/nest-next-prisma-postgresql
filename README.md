# Shared Map

Shared Map is a small full-stack application for creating named maps and adding location markers. A user can create a map, share its URL or slug, and build a marker list with Leaflet and OpenStreetMap.

The project has three parts:

- A Next.js web application
- A NestJS API
- A PostgreSQL database, managed through Prisma

## Features

- Create maps for Finland, the Nordic countries, the USA, or Australia and New Zealand
- Switch the interface between English, Finnish, and Swedish
- Add markers by clicking on the map
- Name and list markers
- Edit or delete a marker if you created it or if you created the map
- Delete a map if you created it
- Share a map using its public URL or slug

## Technology

| Part | Technology |
| --- | --- |
| Web | Next.js 16, React 19, Tailwind CSS |
| Map | Leaflet and React Leaflet |
| API | NestJS |
| Database | PostgreSQL |
| Database access | Prisma 7 |
| Package management | pnpm workspaces |

## Project structure

```text
apps/
  api/
    prisma/
      schema.prisma
      migrations/
    src/
      maps/
      prisma/
      common/
  web/
    app/
    components/
    i18n/
    lib/
    messages/
```

The web application runs on port `3001`. The API runs on port `3000` and exposes routes under `/api`.

## Requirements

- Node.js
- pnpm
- A PostgreSQL database

## Installation

From the project root, install dependencies:

```bash
pnpm install
```

Create `apps/api/.env` and set the PostgreSQL connection string:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
```

Create `apps/web/.env.local` and set the API URL:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

Keep database credentials outside source control.

## Database setup

The Prisma schema is in [apps/api/prisma/schema.prisma](apps/api/prisma/schema.prisma).

For a new database:

```bash
pnpm --dir apps/api exec prisma migrate deploy
```

The API build generates the Prisma client before compiling.

For an existing database that already has the current schema but was created outside Prisma migrations, mark the baseline migration as applied once:

```bash
pnpm --dir apps/api exec prisma migrate resolve --applied 20261026000000_initial_schema
```

After changing the Prisma schema, generate the client:

```bash
pnpm --dir apps/api exec prisma generate
```

## Deploying on Render

Create separate Node web services for the API and web app from the repository root on the `main` branch. Keep each service's root directory at the repository root so pnpm can use the workspace lockfile.

API service:

```text
Build: pnpm install --frozen-lockfile && pnpm --filter api build
Start: pnpm --filter api start:prod
Pre-deploy: pnpm --filter api exec prisma migrate deploy
```

Set `DATABASE_URL` to the Neon connection string. If using a pooled URL for the app, also set `DIRECT_URL` to Neon's direct URL for migrations. Set `WEB_ORIGIN` to the deployed web service's origin, without a trailing slash.

Web service:

```text
Build: pnpm install --frozen-lockfile && pnpm --filter web build
Start: pnpm --filter web start
```

Set `NEXT_PUBLIC_API_URL` to the API service URL with `/api` appended. This variable must be set before the web build.

## Running locally

Start the API:

```bash
pnpm --dir apps/api start:dev
```

Start the web application in another terminal:

```bash
pnpm --dir apps/web dev
```

Open `http://localhost:3001`.

## Using the application

1. Enter a map name on the home page.
2. Select a region.
3. Create the map.
4. Open the map and click a location to place a marker.
5. Enter the place name and save the marker.
6. Use the Edit or Delete controls beside a marker when permitted.

Localized map URLs use the locale prefix, for example:

- `http://localhost:3001/en`
- `http://localhost:3001/fi`
- `http://localhost:3001/sv`

## API

The API is available at `http://localhost:3000/api`.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/maps` | List active maps |
| `POST` | `/maps` | Create a map |
| `GET` | `/maps/:slug` | Get a map and its markers |
| `DELETE` | `/maps/:slug` | Delete a map |
| `POST` | `/maps/:slug/markers` | Add a marker |
| `PATCH` | `/maps/:slug/markers/:markerId` | Edit a marker |
| `DELETE` | `/maps/:slug/markers/:markerId` | Delete a marker |

Create map example:

```json
{
  "name": "My trip",
  "region": "finland"
}
```

Add marker example:

```json
{
  "name": "Helsinki",
  "lat": 60.1699,
  "lng": 24.9384
}
```

## Ownership

The application identifies ownership using the request IP address:

- Only the map creator can delete the map.
- The map creator or the marker creator can edit or delete a marker.
- The API verifies ownership on update and delete requests; hidden controls alone are not authorization.
- IP addresses are stored for ownership checks and are not returned to the web application.

This is a simple ownership model suitable for development or a small shared tool. It is not a substitute for user accounts in an application where strict identity, proxy changes, mobile networks, or public network addresses could affect ownership.

## Development commands

API:

```bash
pnpm --dir apps/api start:dev
pnpm --dir apps/api build
pnpm --dir apps/api test
pnpm --dir apps/api lint
```

Web:

```bash
pnpm --dir apps/web dev
pnpm --dir apps/web build
pnpm --dir apps/web lint
```

## Troubleshooting

### Maps return “Map not found”

Make sure the API is running on port `3000`, `NEXT_PUBLIC_API_URL` points to it, and the database contains the requested map.

### Prisma reports that `Marker.creatorIP` is missing

Apply [the marker ownership migration](apps/api/prisma/migrations/20261221182551_add_marker_creator_ip/migration.sql), then restart the API:

```bash
pnpm --dir apps/api exec prisma db execute --file prisma/migrations/20261221182551_add_marker_creator_ip/migration.sql
pnpm --dir apps/api start:dev
```

### The API cannot connect to the database

Check `DATABASE_URL` in `apps/api/.env`, confirm that the PostgreSQL host accepts connections, and verify the database credentials.
