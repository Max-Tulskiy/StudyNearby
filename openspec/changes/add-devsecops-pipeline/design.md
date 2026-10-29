# Design

## Context

CI for lint, type-check and unit tests comes from `bootstrap-platform` (task group 4). This change adds the security jobs, the rules that judge their results, and the application-level properties they verify. All automation is in GitHub Actions at the user's request. Constraints come from `openspec/config.yaml`: no personal data on the server, a crawler that fetches third-party sites, a paid model API key held as a secret. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Every pull request gets SAST, SCA, secret detection and a DAST baseline within the time budget.
- One required check ("security-gate") tells a student developer whether the change may merge.
- The pipeline itself is hard to abuse (token scope, pinned actions, fork handling).

**Non-Goals:**
- Image signing, provenance attestation and deployment gates (can follow once there is a production environment).
- Replacing human security review; findings are triaged by the maintainer.

## Decisions

- **The repository is private (decided).** Consequences: GitHub code scanning (SARIF upload), CodeQL, dependency review and push protection need a paid code-security add-on and are **not used**. All scanners run as ordinary workflow steps, results are kept as artifacts (90 days) and rendered in the job summary by the gate script. Dependabot alerts and update pull requests are available for private repositories and are used. Branch protection and rulesets on private repositories depend on the GitHub plan (see Risks).
- **SAST: Semgrep (community rules) and Bandit as the tools; CodeQL only if code scanning ever becomes available.** Semgrep runs anywhere, outputs SARIF and covers Python, TypeScript, Dockerfiles and GitHub Actions workflows. CodeQL gives deeper data-flow analysis, but GitHub offers code scanning for free only on public repositories (private ones need a paid add-on), so it is enabled when available. Alternative: Bandit and ESLint security plugins only; rejected as a main tool because it leaves workflows and Docker files uncovered, but Bandit is still run for Python because it is cheap.
- **SCA: OSV-Scanner on lock files plus Trivy.** OSV-Scanner covers Python and npm lock files with one tool and one database. Trivy scans built images (operating-system and library layers), Dockerfile and compose configuration, and licences, and generates the CycloneDX bill of materials, so one tool covers four requirements. GitHub's dependency-review action is added on pull requests when the repository supports it. Alternative: `pip-audit` plus `npm audit`; rejected to avoid two reporting formats.
- **Secrets: gitleaks run as a binary.** The packaged action may require a licence key for organisation repositories; running the binary avoids that. Pull requests are scanned over their diff, the weekly job over full history. GitHub push protection is turned on in addition where available.
- **DAST: OWASP ZAP.** Docker Compose starts the stack with seeded test data (`docker compose --profile ci up --wait`), then ZAP runs (1) a baseline passive scan of the front-end and API, (2) an API scan fed with the OpenAPI document that FastAPI serves, (3) an authenticated scan of the administration area using a temporary account created by a script that exists only in the CI profile. The weekly run uses the full active scan. A guard script checks that the target host is the compose network before ZAP starts. Alternatives: Nuclei (template based, good for known exposures, weaker crawling) can be added later; Burp is not free.
- **One policy file** `security/policy.yaml` defines severity thresholds. A small Python script (`security/gate.py`, unit-tested) reads the SARIF/JSON outputs, applies the policy and the waivers from `security/waivers.yaml`, and decides pass or fail. Putting the logic in one tested script avoids encoding policy in many workflow `if:` expressions.
- **Reporting:** SARIF upload to code scanning when supported; otherwise artifacts (90 days) and a job summary rendered by the gate script.
- **Pipeline hardening:** top-level `permissions: contents: read` in every workflow with narrower grants per job; third-party actions pinned to full commit hashes (Dependabot keeps the hashes current); triggers use `pull_request`, not `pull_request_target`; `concurrency` cancels superseded runs; `timeout-minutes` on every job; workflows linted with actionlint and checked by a small script that rejects unpinned references. Secrets (the model API key) are used only by jobs on the main branch, never by pull-request jobs.
- **Branch protection as code:** a repository ruleset exported as JSON in `security/ruleset.json` and applied with `gh api`; CODEOWNERS covers `.github/` and `security/`.
- **Scheduling:** weekly cron plus `workflow_dispatch`; a final job opens one issue per new finding (de-duplicated by fingerprint) using the repository token.
- **Speed:** SAST, SCA and secrets run in parallel; DAST baseline runs only when application paths change (path filters) and uses a cached compose build.
- **Application baseline** is implemented in the reverse proxy configuration (headers, HTTPS redirect) and in API middleware (error handling, body-size limit, CORS allow-list), so the same rules hold in every environment.
- **Crawler protection against server-side request forgery** is specified in `add-admissions-ingestion`; this change adds the SAST rule set and a unit test fixture for it.

## Risks / Trade-offs

- [Private repository: no code scanning dashboard] → artifacts and job summaries are the primary reporting path; the gate script works on the raw tool outputs and SARIF files can be opened in a SARIF viewer locally.
- [The GitHub plan is Free (confirmed), so branch protection and rulesets are probably not enforced on a private repository] → verify in task 8.4. Until a plan that enforces them is used (for example a free student plan, if eligible), the required checks are advisory: the `security-gate` job still fails visibly, a local pre-push check (`make security`) is the working discipline, and the limitation is recorded in the docs.
- [Free plan has a monthly allowance of Actions minutes for private repositories] → path filters, caching, concurrency cancel, heavy scans weekly only; measure consumption in task 8.7.
- [False positives slow the student down] → severity thresholds block only High and Critical; waivers are quick but expire; rules can be tuned in `security/` with review.
- [DAST flakiness from slow startup] → `--wait` with health checks and a retry once; failure of the environment is reported separately from findings.
- [Free CI minutes run out] → path filters, caching, concurrency cancel; heavy scans only weekly.
- [Tool and rule updates change results overnight] → versions of scanners pinned and updated by Dependabot in reviewed pull requests; the weekly job surfaces new findings as issues instead of breaking unrelated pull requests.
- [Secrets in workflows] → model API key restricted to main-branch jobs; fork pull requests run without secrets.

## Open Questions

- Whether the account is eligible for a paid-tier plan at no cost (decides whether branch protection can be enforced, see Risks).
- Which e-mail or chat channel should receive alerts from scheduled scans (issues are the default).
