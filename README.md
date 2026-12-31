# Blogify (Dockerized)

This project runs as a multi-container application with:

- `db` (PostgreSQL)
- `backend` (Node.js + Express API)
- `frontend` (React build served by Nginx)

See [Security model](docs/SECURITY.md) for access rules, JWT storage risks, browser tests and deployment assumptions.

## Docker Features Implemented

1. Persistent database storage using Docker volume `postgres_data`
2. Inter-container communication on a dedicated bridge network `blogify-net`
3. Basic security through env-file based secret configuration (`backend/.env.docker`)
4. Image optimization via slim alpine bases, multi-stage frontend and backend builds, and `.dockerignore`
5. Multi-container orchestration through `docker-compose.yml`
6. Logging and monitoring via Docker logs, healthchecks, and stats

## Important Files

- `docker-compose.yml`
- `backend/Dockerfile`
- `frontend/Dockerfile`
- `frontend/nginx.conf`
- `backend/.env.docker` (runtime env for Docker)

## Pre-Run Setup

1. Create your env file from the template:

   ```
   cp backend/.env.docker.example backend/.env.docker
   ```

2. Edit `backend/.env.docker` and set secure values:
   - `POSTGRES_PASSWORD` and `DB_PASSWORD` (must match)
   - Set `JWT_SECRET` to a fresh random key. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it private. Changing it invalidates existing login tokens.
3. Keep `backend/.env.docker` private (already ignored by `.gitignore`).

### Backend startup checks

Start Node from `backend/` to load its local `.env`. Supply a PostgreSQL `DATABASE_URL` or set `DB_HOST`, `DB_NAME`, `DB_USER` and `DB_PASSWORD` together. The host settings take precedence. The database port defaults to 5432 and the API port to 5000.

The server checks configuration before listening. It rejects missing settings, invalid ports, and JWT secrets shorter than 32 characters or matching common placeholders. These checks cannot establish randomness or database connectivity. CI generates its own temporary signing key.

### Database TLS

The bundled PostgreSQL service uses a private Docker network without TLS. For a TLS-enabled database set `DB_SSL=true` on the backend and use a hostname on the server certificate. Supply either the individual host settings or a PostgreSQL URL without SSL query parameters. The app rejects those parameters because [node-postgres connection-string settings](https://node-postgres.com/features/ssl) can override the TLS object.

For a private CA, mount its PEM bundle read-only and set `DB_SSL_CA_FILE` to the path inside the backend container. Otherwise Node uses its default trust store. Verification covers both the chain and the hostname. This applies to startup migrations and normal queries. Pointing the production Compose service at a managed database also requires replacing its internal DB host and dependency settings.

The backend temporarily overrides `node-pg-migrate`'s `glob` dependency to 15.0.20 to address advisories affecting its 14.x constraint. Remove the override when the migration library accepts a patched version. Recheck fresh, repeat and rollback migrations before updating.

### Database migrations

On startup the API applies pending SQL files from `backend/migrations/` before listening. PostgreSQL records completed versions in `public.pgmigrations`. A database lock serializes startup across replicas. Startup now requires a reachable database and permission to apply schema changes.

The baseline creates tables on a fresh database. On an existing installation it expects the original Blogify schema and keeps existing rows. It does not repair a manually modified schema. Back up existing data before upgrading. Keep the Postgres volume when updating Compose.

From `backend/`, run `npm run migrate:up` to apply pending changes manually using the configured database. In Compose, use `docker compose exec backend node db/migration-cli.js up` from the project root. The image has no npm.

For each change, add a new UTC timestamped SQL file with `-- Up Migration` and `-- Down Migration` sections. Leave applied files unchanged. Test both directions on a disposable database. With the API stopped, `npm run migrate:down` reverses one migration. The baseline refuses rollback to protect existing data. Starting the same application version again reapplies pending changes, so coordinate any rollback with the application version.

### Browser origins and request limits

Set `CORS_ORIGIN` to the exact frontend origin, including scheme and any non-default port, without a trailing slash. Local Compose explicitly uses `http://localhost:5173`. Production requires this setting. For Swarm, export it before deploying. Use your actual HTTPS origin on a public deployment. Requests with another Origin receive 403. Clients without an Origin still need normal authentication on protected routes.

Nginx limits `/api/` to 5 requests per second per client IP with a burst allowance of 20. Excess requests receive 429 and a one-second retry hint. Express separately enforces 100 API requests per minute and 5 failed logins per normalized email and client IP, 50 failed logins across accounts per IP, and 20 independent registration attempts per IP per 15 minutes. Successful logins release their slots. All signups count to discourage bulk account creation. Counters are local to each container. Clients behind the same gateway may share a quota.

## Commands To Run The Complete Project

From project root:

```powershell
cd blogify
docker compose build
docker compose up -d
docker compose ps
```

Open app:

- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:5000/health` (published on localhost only)

## Useful Runtime Commands

View logs:

```powershell
docker compose logs -f
docker compose logs -f db
docker compose logs -f backend
docker compose logs -f frontend
```

Container health and status:

```powershell
docker compose ps
docker inspect blogify-db --format='{{json .State.Health}}'
docker inspect blogify-backend --format='{{json .State.Health}}'
docker inspect blogify-frontend --format='{{json .State.Health}}'
```

Resource monitoring:

```powershell
docker stats
docker stats blogify-db blogify-backend blogify-frontend
```

Network inspection:

```powershell
docker network ls
docker network inspect blogify_blogify-net
```

Volume inspection (persistent storage):

```powershell
docker volume ls
docker volume inspect blogify_postgres_data
```

## Reproducible image builds

Node, Alpine, Nginx and PostgreSQL are pinned by multi-platform manifest digest. Refresh each digest deliberately after reviewing the release and running the stack checks. Keep PostgreSQL on major version 15 until a database upgrade is planned.

Patch 6.1 measured local Linux/amd64 builds with `docker image inspect --format '{{.Size}}' IMAGE`. The backend measured 300,281,411 bytes and the frontend 102,705,897 bytes. These are Docker Engine image sizes, not compressed download sizes. CI writes the current measurements to its job summary.

Patch 6.2 measured the multi-stage backend at 249,125,109 bytes on the same engine, a 17.0% reduction. The runtime copies Node and locked production modules into Alpine. It excludes npm, test files and local configuration. When updating Node, check the matching Alpine release and shared libraries.

After the dependency updates and security changes in Batch 6, the same local measurement returned 244,419,012 bytes for the backend and 102,723,480 bytes for the frontend. That is an 18.6% backend reduction from the pinned baseline. The frontend size was essentially unchanged.

## Image Scanning And Verification Commands

Scan local images with Docker Scout:

```powershell
docker scout quickview blogify-backend:latest
docker scout quickview blogify-frontend:latest
docker scout cves blogify-backend:latest
docker scout cves blogify-frontend:latest
```

Optional scan with Trivy (if installed):

```powershell
trivy image blogify-backend:latest
trivy image blogify-frontend:latest
trivy image postgres:15-alpine
```

To review a pin, run `docker buildx imagetools inspect` on its tag and compare the index digest with the Dockerfile or Compose file. Digest pinning fixes content but does not verify publisher identity.

## Single-host production Compose

Use `docker-compose.prod.yml` by itself. It pulls published images and has a separate database volume under the `blogify-prod` project. This does not transfer data from the development project. Back up the target database before upgrading. Use both images from the same successful main run, at or after the change to non-root Nginx.

1. Copy `.env.production.example` to `.env.production` on the host. Restrict access to the service operator. Generate independent random values for the database password and JWT key. Keep the database password consistent with the initialized volume.
2. Set `DOCKERHUB_USER`, the full published Git commit SHA as `IMAGE_TAG`, and `CORS_ORIGIN` to your exact HTTPS origin. Tags can be overwritten, so restrict registry write access. Log in to the registry if images are private.
3. Configure a host TLS proxy forwarding to `127.0.0.1:8080`. PostgreSQL and Express have no published host ports. This file provides no TLS certificate. Nginx currently sees the host proxy as its client, so configure trusted client-IP forwarding for the actual deployment before public traffic.
4. From the repository root run the following commands.

```sh
docker compose --env-file .env.production -f docker-compose.prod.yml config --quiet
docker compose --env-file .env.production -f docker-compose.prod.yml pull
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --wait
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

The backend runs pending migrations before serving requests. Application containers have read-only root filesystems with temporary storage at `/tmp`. Treat Docker administrator access as access to secrets. Avoid printing expanded Compose configuration. Use a managed secret store for the AWS deployment.

## Docker Hub publishing

Pull requests to main run CI checks without Docker Hub credentials. After a push to main passes CI, GitHub Actions publishes both images.

1. Create a [Docker Hub personal access token](https://docs.docker.com/security/access-tokens/) with Read and Write permissions for an account that can push to both image repositories.
2. In GitHub, open Settings → Secrets and variables → Actions. Add two repository secrets under these exact names.
   - `DOCKER_USERNAME` holds your Docker ID, which also supplies the image namespace.
   - `DOCKER_PASSWORD` holds the access token. Keep the token out of source files and logs.
3. Re-run the failed publish job or check the next push to main. Verify that both `blogify-backend` and `blogify-frontend` have the `latest` tag and the full commit SHA tag on Docker Hub.

The initial check catches missing or blank secrets. Docker Hub verifies the credentials at login and checks write access when each image is pushed.

## Stop / Cleanup Commands

Stop services:

```powershell
docker compose down
```

Stop and remove DB volume (destructive, deletes data):

```powershell
docker compose down -v
```

## Browser routes

Readers can share `/blogs/:id` for a published post. A draft link works only for the author. Sign in at `/login` to visit `/dashboard`, `/blogs`, `/my-posts`, `/write`, `/blogs/:id/edit` or `/profile`. Refreshing a link reloads its data from the API. Nginx serves the React app for these URLs.

## API Endpoints

All paths are under `/api`. "Auth" means `Authorization: Bearer <token>` is required.

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/register` | no | name, email, password (8-72 bytes) |
| POST | `/auth/login` | no | returns a JWT |
| GET | `/auth/me` | yes | Current account and private post counts |
| GET | `/blogs?page=1&limit=50` | no | newest first; `X-Total-Count` header; limit max 100 |
| GET | `/blogs/mine?page=1&limit=50` | yes | the logged-in user's posts |
| GET | `/blogs/:id` | optional | Drafts return 404 unless the author is signed in |
| POST | `/blogs` | yes | Set status to `draft` or `published` (default). PUT preserves status when omitted |
| PUT | `/blogs/:id` | yes | author only: 403 for others, 404 if missing |
| DELETE | `/blogs/:id` | yes | author only; returns 204; ratings are deleted too |
| GET | `/blogs/:id/comments` | no | Published posts only. Pass the returned `next` as `?before=` for older comments |
| POST | `/blogs/:id/comments` | yes | Text in `content`, 1–2000 characters |
| PUT | `/blogs/:id/comments/:commentId` | yes | Only the commenter can edit |
| DELETE | `/blogs/:id/comments/:commentId` | yes | Commenter or post author |
| POST | `/ratings` | yes | `{ blogId, rating: 1-5 }`, one rating per user per post |

Plus `GET /health` (outside `/api`) and `GET /` for a quick "is it running" check.
Errors are always JSON: `{ "message": "...", "errors": [...] }` for validation (400).
