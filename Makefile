# One entry point for local and CI checks.
# `uv` must be on PATH, or pass UV=/path/to/uv.
UV ?= uv

.PHONY: install check check-backend check-frontend e2e up down prod-up prod-data prod-down \
	seed-db restore-db security security-dynamic fuzz release-keys release sign-release vault deploy update update-data \
	rollback monitoring

# Ansible runs from PyPI at a fixed version through uv; nothing is installed globally.
# ENV is the environment (deploy/ansible/inventory/<ENV>/): prod or test. Its vault is opened with
# deploy/ansible/.vault_pass.<ENV> when that file exists. ANSIBLE_ARGS passes more, e.g. -K when
# sudo on the server asks for a password, or -e to override a variable.
ENV ?= prod
ANSIBLE = cd deploy/ansible && $(UV) tool run --from ansible-core==2.21.5
VAULT_ID = $(if $(wildcard deploy/ansible/.vault_pass.$(ENV)),--vault-id postupay-$(ENV)@.vault_pass.$(ENV))
ANSIBLE_PLAYBOOK = $(ANSIBLE) ansible-playbook -i inventory/$(ENV)/inventory.yaml $(VAULT_ID) $(ANSIBLE_ARGS)

# The production stack on this computer, as on the server: secrets in deploy/local-etc/*.env
# (copy the .env.example files), the current database name in deploy/local-etc/state.env.
LOCAL_ETC = $(CURDIR)/deploy/local-etc
PROD_LOCAL = POSTUPAY_ETC=$(LOCAL_ETC) SITE_ADDRESS=localhost DB_IMAGE=postupay-db:local \
	API_IMAGE=postupay-api:local WEB_IMAGE=postupay-web:local docker compose -p postupay \
	-f deploy/compose.prod.yml --env-file $(LOCAL_ETC)/db.env --env-file $(LOCAL_ETC)/state.env

# Install dependencies of both parts from their lock files.
install:
	cd backend && $(UV) sync --frozen
	cd frontend && npm ci

check: check-backend check-frontend

check-backend:
	cd backend && $(UV) run ruff check . && $(UV) run ruff format --check . && $(UV) run mypy && $(UV) run pytest -q

check-frontend:
	cd frontend && npm run lint && npm run typecheck && npm test && npm run build

# Browser tests: layout, themes, accessibility, offline shell. Needs `npx playwright install chromium`.
e2e:
	cd frontend && npm run test:e2e

up:
	docker compose up --build -d --wait

down:
	docker compose down

prod-up:
	@for name in db web; do \
		if [ ! -f "deploy/local-etc/$$name.env" ]; then \
			echo "Missing deploy/local-etc/$$name.env; copy the .env.example files and set local values." >&2; \
			exit 1; \
		fi; \
	done
	@[ -f deploy/local-etc/state.env ] || echo POSTUPAY_DB=postupay > deploy/local-etc/state.env
	install -m 644 deploy/Caddyfile deploy/local-etc/Caddyfile
	install -d -m 755 deploy/local-etc/waf
	install -m 644 deploy/waf/*.conf deploy/local-etc/waf/
	docker build -t postupay-db:local db
	docker build -t postupay-api:local backend
	docker build -f frontend/Dockerfile -t postupay-web:local .
	$(PROD_LOCAL) up -d --wait

# A data release into the local stack, as `make update-data` does it on the server (without the
# signature check):  make prod-data DATA=postupay-data:2026-11-12
prod-data:
	@test -n "$(DATA)" || { echo "set DATA to a data image" >&2; exit 1; }
	target=postupay_$$(date -u +%Y%m%d%H%M%S) && \
	docker run --rm --network postupay_default --env-file deploy/local-etc/db.env \
		-e TARGET_DB=$$target "$(DATA)" && \
	echo POSTUPAY_DB=$$target > deploy/local-etc/state.env
	$(PROD_LOCAL) up -d --wait api

prod-down:
	$(PROD_LOCAL) down

# Load the sample into an empty dev database (needs the stack from `make up`).
seed-db:
	docker compose exec -T api python -m tests.seed --initialize

# Load the database prepared by Harvester (needs the stack from `make up`):
#   make restore-db FILE=../Database-raw/postupay-2026-11-07.dump
restore-db:
	docker compose exec -T db sh -c 'pg_restore -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" --no-owner --clean --if-exists' < "$(FILE)"

# Deployment (docs/deploy.md). Signing keys, once: make release-keys KIND=release, then KIND=data.
release-keys:
	scripts/release/keys.sh $(or $(KIND),release)

# Build, push, scan and sign a code release from a clean checkout:  make release VERSION=v1.2.3
release:
	VERSION=$(VERSION) scripts/release/publish.sh

# Sign the release-manifest artifact from GitHub Actions, placed at release/release.json.
sign-release:
	scripts/release/publish.sh --sign-only

# The secrets of an environment: creates its vault with new database passwords the first time,
# then opens it in $EDITOR.  make vault ENV=prod
vault:
	ENV=$(ENV) UV=$(UV) deploy/ansible/vault.sh

# The server (docs/deploy.md): the whole deployment, safe to repeat; a new code release; a new
# data release; removing the service (the data stays unless asked).
deploy:
	$(ANSIBLE_PLAYBOOK) playbooks/deploy_postupay.yaml

update:
	$(ANSIBLE_PLAYBOOK) playbooks/update_postupay.yaml

update-data:
	$(ANSIBLE_PLAYBOOK) playbooks/update_postupay_data.yaml

rollback:
	$(ANSIBLE_PLAYBOOK) playbooks/rollback_postupay.yaml

# Only the monitoring, e.g. after changing its alerts or collection settings (deploy includes it).
monitoring:
	$(ANSIBLE_PLAYBOOK) playbooks/deploy_postupay_monitoring.yaml

# Security checks, the same as .github/workflows/security.yml; reports in security-reports/.
# Findings are reported; SECURITY_ENFORCE=true makes them fail. Needs Docker, nothing else.
security:
	scripts/security/sast.sh
	scripts/security/secrets.sh
	scripts/security/config.sh
	scripts/security/sca.sh
	scripts/security/containers.sh

# DAST (ZAP), API fuzzing (Schemathesis) and the web server's logs against a throwaway production
# stack. The log check is last: it stops the API for a moment.
security-dynamic:
	scripts/security/stack.sh up
	scripts/security/dast.sh; dast=$$?; scripts/security/fuzz-api.sh; fuzz=$$?; \
		scripts/security/waf.sh; waf=$$?; scripts/security/privacy-logs.sh; logs=$$?; \
		scripts/security/stack.sh down; exit $$((dast || fuzz || waf || logs))

# Property-based fuzzing at nightly depth (the normal depth runs with every `make check`).
fuzz:
	cd backend && HYPOTHESIS_PROFILE=nightly $(UV) run pytest -q tests/test_fuzz.py
	cd frontend && FUZZ_RUNS=5000 npx vitest run src/fuzz.test.ts
