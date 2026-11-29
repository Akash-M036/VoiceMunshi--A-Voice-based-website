# VoiceMunshi

VoiceMunshi is a browser-based React app. Its current features run without an API key;
the ledger is stored in the browser's local storage.

## Run with Docker Compose

Requirements: Docker Desktop (or Docker Engine with the Compose plugin).

From the project directory:

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). No `.env` file or real API
keys are needed. Compose uses port `8080` by default. To change it, copy
`.env.example` to `.env` and set `APP_PORT` to an available host port.

Stop the app with:

```sh
docker compose down
```

## Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `APP_PORT` | No | `8080` | Host port mapped to the container's HTTP port 80. |

No API keys are currently required. Do not put real secrets in `.env.example`
or commit a local `.env` file.

## Public deployment

This prototype is a static frontend with no server-side API or required API
keys. The repository includes a GitHub Actions workflow that builds and
publishes the site to GitHub Pages on pushes to `main`.

After the first push, enable Pages in the repository settings:

1. Open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Check the **Actions** tab for the deployment to finish.
4. If a run failed before Pages was enabled, open **Actions → Deploy to GitHub Pages → Run workflow** and run it on `main`.

The public URL for the supplied repository will be
`https://akash-m036.github.io/VoiceMunshi--A-Voice-based-website/`. Keep the
repository public and the Pages deployment enabled through evaluation. HTTPS is
required for browser microphone access.

The local Docker Compose setup remains available for evaluation or for running
the app on your own server.

### Deploy the container on a server

The container serves the production build on port 80. For a stable public URL,
run this Compose project on an always-on server with a public IP or domain, and
put an HTTPS reverse proxy in front of it. Keep the service running with
`docker compose up -d --build`; configure the proxy to send traffic to the
container on port 80.

This prototype stores accounts and ledger entries in each visitor's browser;
it does not synchronize data between devices or visitors.
