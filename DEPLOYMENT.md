# Deployment and repository rename

The repository was verified and renamed from `hengkykurniawan-ID-EU-CEPA` to `ID-EU-CEPA` on 7 December 2026. The target Pages URL is https://hengkykurniawan.github.io/ID-EU-CEPA/.

1. In repository Settings → Pages, select **GitHub Actions** as the build source. Branch/Jekyll publishing cannot compile React/TypeScript source.
2. The `Test and deploy observatory` workflow installs dependencies, runs calculation tests, typechecks/builds, validates all denominator combinations, and runs desktop/mobile browser integration tests before uploading the Pages artifact.
3. Only a successful build on main can deploy. PR runs cannot deploy. Deployment uses the built-in short-lived GITHUB_TOKEN and OIDC with pages:write/id-token:write; no personal access token or secret is embedded.
4. The Pages environment may require its existing owner approval if configured. Do not disable existing protections to bypass a required approval.
5. After deployment, verify the live HTML, every emitted JS/CSS asset and data/observatory.json. Hash routes avoid static-host 404s; Vite uses relative asset paths.

The acquisition workflow records official source availability and generates dataset/quality reports. Its bot commit does not trigger another push workflow, so the deploy workflow also listens for successful acquisition workflow completion.

## Reproducibility

Direct package versions are pinned. Commit the generated package-lock.json after the initial bootstrap and use npm ci thereafter. Lockfile bootstrap remains a release limitation until that file is committed. Raw acquisition artifacts are retained for 30 days; preserve source hashes and release snapshots for long-term audits.

## Rollback

Redeploy a known tested commit through Actions or revert the application commit normally. Do not rewrite repository history. Data certification status must accompany any published release.
