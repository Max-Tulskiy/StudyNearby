# Proposal

## Why

The service handles school students and will run a crawler that fetches many third-party websites and calls a paid model API. Security problems must be caught while the code is written, not after publication. The project therefore needs an automated DevSecOps pipeline in GitHub Actions from the first commits: static analysis of code, composition analysis of dependencies and images, dynamic analysis of the running application, secret detection, and rules that decide what blocks a merge.

## What Changes

- GitHub Actions workflows for static analysis (SAST), dependency and container composition analysis (SCA), dynamic analysis (DAST), secret detection, licence checking and software bill of materials.
- A single severity policy with time-boxed waivers and one required "security gate" check.
- Hardening of the pipeline itself (minimal permissions, pinned actions, no secrets for forks) and branch protection for the main branch.
- Weekly deep rescans and automatic dependency update proposals.
- A baseline of web security properties the application must have (headers, cookies, error handling, input limits, cross-origin rules), so that dynamic scanning has clear expectations.
- The crawler may only fetch public addresses (protection against server-side request forgery).

Out of scope: production deployment automation, image signing and provenance attestation (possible later), penetration testing by hand, security monitoring of the production server.

## Capabilities

### New Capabilities
- `devsecops-pipeline`: automated security checks, gating policy, waivers, reporting, scheduled rescans and pipeline hardening.
- `web-security-baseline`: security properties of the web application and API that hold regardless of features.

### Modified Capabilities

## Impact

- New `.github/` directory (workflows, Dependabot configuration, code owners) and `security/` directory (policy, waivers, scanner configuration).
- The CI created in `bootstrap-platform` stays the place for lint, type-check and unit tests; this change adds the security jobs next to it.
- Adds a requirement to the crawler in `add-admissions-ingestion`.
- The repository is private on GitHub: no code scanning dashboard, so results live in artifacts and job summaries; enforcement of branch protection depends on the GitHub plan (see design.md).
