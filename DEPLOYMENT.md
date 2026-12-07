# Deployment and repository rename

The repository was verified and renamed from `hengkykurniawan-ID-EU-CEPA` to `ID-EU-CEPA` on 7 December 2026. The target Pages URL is https://hengkykurniawan.github.io/ID-EU-CEPA/.

1. In repository Settings → Pages, select **GitHub Actions** as the build source. Branch/Jekyll publishing cannot compile React/TypeScript source.
2. The `Test and deploy observatory` workflow installs dependencies, runs calculation tests, typechecks/builds, validates all denominator combinations, and runs desktop/mobile browser integration tests before uploading the Pages artifact.
3. Only a successful build on main can deploy. PR runs cannot deploy. Deployment uses the built-in short-lived GITHUB_TOKEN and OIDC with pages:write/id-token:write; no personal access token or secret is embedded.
4. The Pages environment may require its existing owner approval if configured. Do not disable existing protections to bypass a required approval.
5. After deployment, verify the live HTML, every emitted JS/CSS asset and data/observatory.json. Hash routes avoid static-host 404s; Vite uses relative asset paths.

The acquisition workflow records official source availability and generates dataset/quality reports. Its bot commit does not trigger another push workflow, so the deploy workflow also listens for successful acquisition workflow completion.

## Existing branch-mode Pages sites

If the built-in token cannot change the Pages build source (HTTP 403, administration permission required), the workflow still attempts the authorised artifact-deployment API. This API was verified to accept the compiled artifact for the existing site. The workflow also listens for completion of the legacy `pages build and deployment` workflow and republishes the tested compiled artifact afterwards, so a branch build cannot leave raw React source as the final published site. Selecting GitHub Actions in repository Settings → Pages remains the preferred permanent configuration and removes the redundant branch build.

## Reproducibility

Direct package versions are pinned. Commit the generated package-lock.json after the initial bootstrap and use npm ci thereafter. Lockfile bootstrap remains a release limitation until that file is committed. Raw acquisition artifacts are retained for 30 days; preserve source hashes and release snapshots for long-term audits.

## Rollback

Redeploy a known tested commit through Actions or revert the application commit normally. Do not rewrite repository history. Data certification status must accompany any published release.
