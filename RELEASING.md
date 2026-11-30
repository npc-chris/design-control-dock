# Releasing & Chrome Web Store CI/CD

**Design Control Dock** uses annotated semver git tags (`vX.Y.Z`) paired with a **manually triggered** GitHub Actions workflow ([`.github/workflows/release-webstore.yml`](./.github/workflows/release-webstore.yml)) to package, test, release on GitHub, and publish updates to the Chrome Web Store via Chrome Web Store API v2.

> **Manual trigger only:** The release workflow listens exclusively to `workflow_dispatch` — it **never** runs automatically on pull requests or branch pushes.

---

## Versioning & Package Alignment

There are two version manifests in the repository:

| File | Scope | Current Version |
| :--- | :--- | :--- |
| [`package.json`](./package.json) | CLI / npm package (`design-control-dock`) | `4.1.0` |
| [`extension/manifest.json`](./extension/manifest.json) | Chrome Web Store MV3 item (`abdnejdlnojlfpndkfceflinkleknjkn`) | `4.0.0` |

Before cutting a new extension release tag:
1. Bump `"version"` in both `extension/manifest.json` and `package.json` (Chrome Web Store rejects uploads whose manifest version is not strictly higher than the previous uploaded/published version).
2. Update [`STORE_LISTING.md`](./STORE_LISTING.md) if screenshots, permissions, or store copy changed.
3. Run the packer so `extension/dock.js`, `extension/mesurer-bundle.js`, and `design-control-dock-extension.zip` match root files.

---

## One-Time Chrome Web Store API v2 Setup

Configure the following in your GitHub repository under **Settings → Secrets and variables → Actions**:

### Repository Variables (Optional)
- `CWS_EXTENSION_ID` — Defaults to `abdnejdlnojlfpndkfceflinkleknjkn` if omitted.

### Repository Secrets (Required for Live Upload / Publish)
- `CWS_PUBLISHER_ID` — Publisher ID from the Chrome Web Store Developer Dashboard (**Account / Publisher Settings**).
- **OAuth2 credentials** (with `https://www.googleapis.com/auth/chromewebstore` scope):
  - `CWS_CLIENT_ID`
  - `CWS_CLIENT_SECRET`
  - `CWS_REFRESH_TOKEN`
- *(Alternative for Workload Identity Federation / OIDC)*: provide `CWS_ACCESS_TOKEN` directly instead of the three OAuth2 client secrets.

All Chrome Web Store HTTP calls live in the zero-dependency script [`scripts/publish-cws.mjs`](./scripts/publish-cws.mjs), which targets Google's current **Chrome Web Store API v2** endpoints (`upload` → `:fetchStatus` polling → `:publish`).

---

## Release Checklist & Tagging

1. Run local checks from the repository root:
   ```bash
   npm run check
   node --check scripts/publish-cws.mjs
   npm run pack:extension
   npm test
   ```
2. Optional local dry-run against the built ZIP (verifies archive structure without sending any API requests):
   ```bash
   node scripts/publish-cws.mjs --dry-run
   ```
3. Commit your version bump + updated `design-control-dock-extension.zip`, then create and push an annotated release tag:
   ```bash
   git tag -a v4.1.0 -m "Release v4.1.0"
   git push origin main --follow-tags
   ```

---

## Manually Running the CI/CD Workflow

### Via GitHub Web UI
1. Open **Actions → Release & Chrome Web Store Publish** in the repository.
2. Click **Run workflow**.
3. Select the branch or tag (`v4.1.0`) in **Use workflow from** (or enter it in `git_ref`).
4. Pick `publish_mode`:
   - `upload-only` *(default)* — Validates, tests, packs, and uploads the ZIP as a Chrome Web Store draft without submitting for review.
   - `stage-publish` — Uploads and submits with `STAGED_PUBLISH` so you control rollout manually once approved.
   - `publish-default` — Uploads and submits with `DEFAULT_PUBLISH` to roll out immediately upon store review approval.
   - `dry-run` — Runs verification, tests, packaging, and artifact upload without contacting the Chrome Web Store API.
5. Set `create_github_release` to `true` (when running against a `v*` tag) to create a GitHub Release with `design-control-dock-extension.zip` attached.

### Via GitHub CLI (`gh`)
```bash
# 1. Dry run on a tag first
gh workflow run release-webstore.yml --ref v4.1.0 -f publish_mode=dry-run

# 2. Upload draft + create GitHub Release with attached ZIP
gh workflow run release-webstore.yml --ref v4.1.0 -f publish_mode=upload-only -f create_github_release=true

# 3. Upload and submit staged store release
gh workflow run release-webstore.yml --ref v4.1.0 -f publish_mode=stage-publish -f create_github_release=true
```
