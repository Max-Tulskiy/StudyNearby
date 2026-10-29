# Tasks

## 1. Repository security foundations

- [ ] 1.1 Create the `.github/workflows/`, `.github/CODEOWNERS` and `security/` layout with owners for `.github/` and `security/`; verify GitHub reports no CODEOWNERS errors.
- [ ] 1.2 Add the workflow lint job (actionlint) and the script that rejects action references not pinned to a full commit hash and workflows without a `permissions` block; verify with a throw-away branch containing each violation that the job fails.
- [ ] 1.3 Add `.github/dependabot.yml` for pip, npm, docker and github-actions (weekly, grouped, security updates immediate); verify GitHub shows the configuration as valid and opens a first update pull request.
- [ ] 1.4 Write `security/policy.yaml` (thresholds), the waiver file schema and the waiver validator (reason, owner, expiry at most 90 days ahead, expired fails); verify unit tests for active, expired and too-long waivers.
- [ ] 1.5 Write the gate script `security/gate.py` that reads scanner outputs, applies policy and waivers and writes the summary; verify unit tests for each blocking severity, medium-only, unfixed vulnerability and waived finding.

## 2. Static analysis

- [ ] 2.1 Add the Semgrep workflow with Python, TypeScript, Docker and GitHub Actions rule sets producing SARIF; verify a throw-away branch with SQL built by concatenation fails with file and line.
- [ ] 2.2 Add Bandit for Python; verify it flags a deliberate use of `eval` on request input in a throw-away branch.
- [ ] 2.3 Record in `docs/security-pipeline.md` that CodeQL and code scanning are not used because the repository is private, and that Semgrep with Bandit are the SAST tools; verify the document states how results are viewed (artifacts and job summary).
- [ ] 2.4 Add a custom rule and test fixture for server-side request forgery in the crawler (fetching a user-controlled or internal address without the public-address check); verify the fixture is flagged.

## 3. Composition analysis

- [ ] 3.1 Add the OSV-Scanner job for Python and npm lock files; verify a throw-away branch pinning a known vulnerable version fails and prints package, advisory and fixed version.
- [ ] 3.2 Add the lock-file presence check; verify a manifest without a lock file fails.
- [ ] 3.3 Add the licence allow-list `security/licenses.yaml` and the licence check; verify a dependency with a disallowed licence fails.
- [ ] 3.4 Enable Dependabot alerts for the private repository; verify the alerts page lists the repository's dependencies and a deliberately outdated test dependency raises an alert.

## 4. Containers and bill of materials

- [ ] 4.1 Build every image in CI and scan images and Dockerfile/compose configuration with Trivy; verify an image running as root yields a finding and an image with a known fixed Critical vulnerability fails.
- [ ] 4.2 Generate the CycloneDX bill of materials for each image built on the main branch and keep it as an artifact; verify the artifact lists operating-system and application packages with versions.
- [ ] 4.3 Make image publishing depend on a passing scan; verify in a test run that a failing scan prevents the publish job.

## 5. Secret detection

- [ ] 5.1 Add the gitleaks job for pull-request diffs with `security/gitleaks-allow.toml` for test fixtures; verify a fake access key fails the job, appears in logs only as file and rule, and an allow-listed fixture passes.
- [ ] 5.2 Add the full-history gitleaks scan to the weekly workflow; verify by starting it manually.
- [ ] 5.3 Add a pre-commit hook running gitleaks as the local substitute for push protection (not available for private repositories on the free plan); verify that committing a fake key locally is blocked.

## 6. Web security baseline

- [ ] 6.1 Add the security headers (content security policy with the tile provider allowed, HSTS, nosniff, frame restriction, referrer policy) to the reverse proxy configuration; verify an HTTP test that all five headers are on page and API responses.
- [ ] 6.2 Add the HTTP-to-HTTPS redirect; verify a test against the rendered proxy configuration.
- [ ] 6.3 Add the error handler that hides internals and the request body-size limit; verify tests with a forced exception and an oversized body.
- [ ] 6.4 Add the cross-origin allow-list (own origin only); verify a test that another origin gets no permissive header.
- [ ] 6.5 Add a contract test that every `Set-Cookie` carries Secure, HttpOnly and SameSite and that public pages set none; verify it passes now and is active for administration cookies when `add-review-console` lands.

## 7. Dynamic analysis

- [ ] 7.1 Add a `ci` Docker Compose profile with seeded test data and health checks, and a workflow step that starts it with `--wait`; verify the stack comes up healthy in CI.
- [ ] 7.2 Add the target guard that refuses any scan host outside the compose network; verify a run configured with an external address fails before scanning.
- [ ] 7.3 Add the ZAP baseline scan of the site and API with `security/zap-rules.tsv` for documented exceptions; verify removing a security header in a throw-away branch makes the job fail.
- [ ] 7.4 Add the ZAP API scan driven by the OpenAPI document; verify the report lists all endpoints present in the document.
- [ ] 7.5 Add the authenticated administration scan using a temporary account created only in the CI profile; verify, once the administration area exists, that its routes appear in the report, and that until then the step is skipped with an explicit message.
- [ ] 7.6 Tear down the environment and the temporary account after every scan; verify the job log shows removal and no credentials remain in artifacts.

## 8. Gate, reporting and protection

- [ ] 8.1 Add the aggregate "security-gate" job running the gate script over all scanner outputs; verify it fails when any one job fails and passes with only medium findings.
- [ ] 8.2 Keep every scanner report (SARIF/JSON) as an artifact for 90 days and write the findings table to the job summary; verify in a test run that both exist and the summary shows severity, file and fix hint.
- [ ] 8.3 Wire the privacy tests (schema check and log-content check from `add-location-detection` and `add-analytics-logging`) as required checks; verify a throw-away branch adding a coordinates column fails.
- [ ] 8.4 Write `security/ruleset.json` for the main branch (pull request required, required checks including "security-gate", code-owner approval for `.github/` and `security/`) and the script that applies it; verify a direct push to main is rejected; if the GitHub plan does not enforce rulesets on private repositories, record this in `docs/security-pipeline.md` and resolve the plan question before relying on the gate.
- [ ] 8.5 Add the weekly scheduled workflow (full active scan, dependency and image rescan, full-history secret scan) with manual start and automatic issues for new findings de-duplicated by fingerprint; verify with a manual run and a simulated finding.
- [ ] 8.6 Restrict the model API secret to main-branch jobs and verify a fork-style pull request run cannot read any secret.
- [ ] 8.7 Measure the duration of the required checks on three typical pull requests and tune path filters and caching; verify all finish within 15 minutes or move the slowest scan to the weekly run.

## 9. Documentation and local use

- [ ] 9.1 Write `docs/security-pipeline.md` (tools, severity policy, reading findings, requesting a waiver, repository visibility decisions); verify a new contributor can request a waiver following only the document.
- [ ] 9.2 Add `make security` that runs the Semgrep, gitleaks and dependency checks locally; verify it runs on a clean checkout.
