# Spec Delta

## Purpose

Defines the automated security checks (static, composition, dynamic and secret detection) that every change must pass before it is merged, and how findings are judged, reported, waived and kept current over time.

## ADDED Requirements

### Requirement: Static analysis on every change
The pipeline SHALL run static application security testing on all Python, TypeScript and JavaScript code, Dockerfiles, compose files and workflow files for every pull request and every push to the main branch.

#### Scenario: Injection pattern
- **WHEN** a pull request builds an SQL query by concatenating request input
- **THEN** the static analysis job reports a High finding with file and line
- **AND** the pull request cannot be merged

#### Scenario: Workflow file
- **WHEN** a pull request changes a workflow file to put untrusted text into a shell command
- **THEN** the analysis reports an insecure workflow pattern

### Requirement: Dependency composition analysis
The pipeline SHALL check every declared and locked dependency of the back-end, the ingestion worker and the front-end against public vulnerability databases on every pull request.

#### Scenario: Vulnerable dependency
- **WHEN** a lock file pins a package version with a Critical vulnerability for which a fixed release exists
- **THEN** the job fails and names the package, the version, the advisory and the fixed version

#### Scenario: Missing lock file
- **WHEN** a dependency manifest has no lock file
- **THEN** the job fails with a message to add one

### Requirement: Container and configuration analysis
The pipeline SHALL build every container image defined in the repository and scan it for operating-system and library vulnerabilities and for insecure image or compose configuration before the image can be published.

#### Scenario: Vulnerable base image
- **WHEN** an image contains a Critical vulnerability with an available fix
- **THEN** the job fails and the image is not published

#### Scenario: Root user
- **WHEN** a Dockerfile runs its final process as the root user
- **THEN** a configuration finding is reported

### Requirement: Licence policy
The pipeline SHALL compare the licences of dependencies with a documented allow-list and SHALL fail when a dependency uses a licence outside it.

#### Scenario: Disallowed licence
- **WHEN** a pull request adds a dependency under a licence not on the allow-list
- **THEN** the job fails naming the package and its licence

### Requirement: Dynamic analysis of the running application
The pipeline SHALL start the complete application with test data in an isolated temporary environment and scan it with a dynamic scanner on every pull request that changes application code.

#### Scenario: Pull request scan
- **WHEN** a pull request changes back-end or front-end code
- **THEN** the application is started in a temporary environment
- **AND** a passive scan of the site and the API runs against it

#### Scenario: API description used
- **WHEN** the API publishes an OpenAPI description
- **THEN** the scanner tests every documented endpoint listed in it

#### Scenario: Administration area
- **WHEN** the administration area exists
- **THEN** the scan also covers it, signed in with a test account that exists only in the temporary environment

#### Scenario: Cleanup
- **WHEN** the scan ends
- **THEN** the temporary environment and its test credentials are destroyed

### Requirement: Scan targets restricted
The pipeline SHALL direct dynamic scans only at the temporary environment it created.

#### Scenario: Foreign target
- **WHEN** a scan is configured with an address outside the temporary environment
- **THEN** the job refuses to run and reports the reason

### Requirement: Secret detection
The pipeline SHALL scan the changes of every pull request for committed secrets, SHALL fail when one is found, and SHALL NOT print the secret value in logs.

#### Scenario: Committed key
- **WHEN** a pull request adds a string matching an access-key pattern
- **THEN** the job fails
- **AND** the log shows the file and rule but not the secret value

#### Scenario: Known fake value
- **WHEN** a test fixture contains a fake value listed in the allow-list file
- **THEN** it is not reported

### Requirement: Blocking severities
The pipeline SHALL block merging when it finds any secret, a new High or Critical static-analysis finding, a High or Critical dependency or image vulnerability that has a fix, or a High dynamic-analysis alert, and SHALL report all other findings without blocking.

#### Scenario: Only medium findings
- **WHEN** a pull request has only Medium findings
- **THEN** the security gate passes and the findings are listed in the pull request summary

#### Scenario: Vulnerability without a fix
- **WHEN** a High vulnerability in a dependency has no fixed release
- **THEN** it is reported as a warning and does not block

### Requirement: Time-boxed waivers
The pipeline SHALL allow a blocking finding to be waived only through an entry in a waiver file that states the reason, the owner and an expiry date at most 90 days ahead, and SHALL fail again after the expiry.

#### Scenario: Active waiver
- **WHEN** a finding is covered by a waiver that has not expired
- **THEN** it does not block and is shown as waived

#### Scenario: Expired waiver
- **WHEN** the expiry date of a waiver has passed
- **THEN** the finding blocks again and the gate names the expired waiver

#### Scenario: Too long waiver
- **WHEN** a waiver has an expiry more than 90 days ahead
- **THEN** validation of the waiver file fails

### Requirement: Findings reporting
The pipeline SHALL publish all findings in a machine-readable form with location, severity and a remediation hint, and SHALL write a readable summary to each pull request run.

#### Scenario: Code scanning supported
- **WHEN** the repository supports GitHub code scanning
- **THEN** results are uploaded to it in SARIF format

#### Scenario: Code scanning not supported
- **WHEN** the repository does not support code scanning
- **THEN** the reports are kept as pipeline artifacts for at least 90 days and the summary is written to the job summary

### Requirement: Single required gate
The pipeline SHALL expose one aggregate check named "security-gate" that succeeds only if every security job succeeded or was waived.

#### Scenario: One job fails
- **WHEN** any security job fails without a waiver
- **THEN** "security-gate" fails

### Requirement: Scheduled deep rescans
The pipeline SHALL run every week on the main branch a full active dynamic scan on a fresh environment, a rescan of all dependencies and images, and a secret scan of the whole git history, and SHALL open a tracking issue for each new finding.

#### Scenario: New advisory
- **WHEN** a vulnerability is published for a dependency already in the main branch
- **THEN** the next weekly rescan reports it and opens a tracking issue

#### Scenario: Manual start
- **WHEN** a maintainer starts the scheduled workflow manually
- **THEN** it runs the same scans as the weekly run

### Requirement: Automated dependency updates
The repository SHALL have automatic update proposals for Python, npm, container image and GitHub Actions dependencies, grouped weekly, and security updates SHALL be proposed as soon as they are available.

#### Scenario: New release
- **WHEN** a new version of a dependency is released
- **THEN** a pull request updating it is opened and runs all checks

### Requirement: Software bill of materials
The pipeline SHALL generate a software bill of materials in CycloneDX format for every image built on the main branch and keep it with the build.

#### Scenario: SBOM content
- **WHEN** an image is built on the main branch
- **THEN** a bill of materials listing operating-system and application packages with versions is stored with the build

### Requirement: Pipeline hardening
Workflows SHALL run with the minimum token permissions, SHALL reference third-party actions by full commit hash, SHALL NOT expose secrets to code from forks, and SHALL be linted on every change.

#### Scenario: No permissions block
- **WHEN** a workflow is added without an explicit permissions block
- **THEN** the workflow lint fails

#### Scenario: Unpinned action
- **WHEN** a workflow references a third-party action by tag or branch only
- **THEN** the check fails

#### Scenario: Pull request from a fork
- **WHEN** a pull request comes from a fork
- **THEN** its jobs run without access to repository secrets

### Requirement: Protected main branch
The main branch SHALL accept changes only through pull requests with the required checks passing, and changes to workflows, security configuration and waivers SHALL require approval by a designated code owner.

#### Scenario: Failing check
- **WHEN** a required check fails
- **THEN** the pull request cannot be merged

#### Scenario: Direct push
- **WHEN** someone pushes directly to the main branch
- **THEN** the push is rejected

#### Scenario: Security configuration change
- **WHEN** a pull request changes files under the workflow or security directories
- **THEN** it needs approval from a code owner

### Requirement: Privacy regression gate
The pipeline SHALL run the project's privacy tests, which check the database schema for personal identifiers and logs for forbidden data, as required checks.

#### Scenario: Forbidden column
- **WHEN** a pull request adds a database column that stores coordinates or a person identifier
- **THEN** the required privacy check fails

### Requirement: Pipeline speed
The security checks required for a pull request SHALL complete within 15 minutes for a typical change, and heavier scans SHALL run on the weekly schedule instead.

#### Scenario: Typical pull request
- **WHEN** a pull request changes a few files of application code
- **THEN** all required security checks finish within 15 minutes
