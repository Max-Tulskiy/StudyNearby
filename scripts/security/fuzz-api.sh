#!/usr/bin/env bash
# API fuzzing with Schemathesis against the scan stack (stack.sh up): requests generated from the
# OpenAPI document, valid and invalid. A 5xx answer, a response that breaks its schema, or a slow
# answer is a finding. FUZZ_EXAMPLES sets the depth (nightly runs use more).
set -euo pipefail
# shellcheck source-path=SCRIPTDIR source=lib.sh
. "$(dirname "$0")/lib.sh"
cd "$ROOT"

check schemathesis 1 -- uv_run --network postupay-scan_default -- \
  uvx --quiet "$SCHEMATHESIS" run http://api:8000/api/openapi.json \
    --checks not_a_server_error,status_code_conformance,content_type_conformance,response_schema_conformance \
    --max-response-time 5 --max-examples "${FUZZ_EXAMPLES:-50}" --seed "${FUZZ_SEED:-20261112}" \
    --workers 2 --report junit,har --report-dir /reports/schemathesis

finish
