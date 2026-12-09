# Deploying to Wasmer (h.e.wasmer.app)

## How deploys work today

The site is a Vite single-page app. Wasmer's GitHub auto-detection supports
Next.js/Astro-style frameworks; it does NOT build this Vite repo (a
"not compatible" message on a deployment attempt means Wasmer's builder
could not recognize or build the repo). Deploys are done manually:

    # on the machine that holds the Wasmer CLI config (app.yaml / wasmer.toml)
    git checkout main && git pull
    npm ci
    npm run build
    wasmer deploy

The repo intentionally contains NO app.yaml/wasmer.toml: the working
deploy config lives on the deploying machine. Do not commit one without
matching the existing app name/owner, or deploys will break.

## Verify after every deploy

    npm run verify:deploy

This compares the bundle hash the live site serves with the local `dist`
build and fails if they differ (catches "deploy silently did not happen"
and stale-cache confusion). Run it right after `wasmer deploy`, and again
a minute later if it fails (Wasmer rollout is not instant).

## Node version

- Vite 7 requires Node >= 20.19.0 (or >= 22.12.0). `package.json` `engines`
  and `.nvmrc` / `.node-version` (22.12.0) pin this so any builder or
  contributor picks a compatible Node.
- CI job `build-floor` runs the full build on Node 20.19.0 (the supported
  floor). If a future dependency raises the requirement, CI goes red here
  before Wasmer ever sees it.
