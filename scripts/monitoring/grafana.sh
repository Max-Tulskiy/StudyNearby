#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ssh_host=${POSTUPAY_SSH_HOST:?set POSTUPAY_SSH_HOST to <user>@<server>}
grafana_port=${POSTUPAY_GRAFANA_PORT:-3000}
metrics_port=${POSTUPAY_METRICS_TUNNEL_PORT:-18428}
image=docker.io/grafana/grafana:13.3.0@sha256:488984b716c0862639f91a698adbe2862677a5a07bad42da5f03f3030883b205

docker info >/dev/null
session_dir=$(mktemp -d /tmp/postupay-grafana.XXXXXXXX)
control_socket="$session_dir/ssh"
container_name="${session_dir##*/}"

cleanup() {
  docker rm -f "$container_name" >/dev/null 2>&1 || true
  if [[ -S "$control_socket" ]]; then
    ssh -S "$control_socket" -O exit "$ssh_host" >/dev/null 2>&1 || true
  fi
  rm -f "$control_socket"
  rmdir "$session_dir"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

metrics_ip=$(ssh -o ConnectTimeout=10 "$ssh_host" \
  'sudo -n docker inspect -f '\''{{(index .NetworkSettings.Networks "postupay-monitoring_default").IPAddress}}'\'' postupay-monitoring-victoriametrics-1')
if [[ ! "$metrics_ip" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo 'Не удалось определить IP VictoriaMetrics внутри Docker на сервере.' >&2
  exit 1
fi

ssh -fNT -M -S "$control_socket" -o ControlPersist=no -o ExitOnForwardFailure=yes \
  -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=2 \
  -L "127.0.0.1:$metrics_port:$metrics_ip:8428" "$ssh_host"

docker run --detach --rm --name "$container_name" \
  --publish "127.0.0.1:$grafana_port:3000" \
  --tmpfs /var/lib/grafana:uid=472,gid=0,mode=0700 \
  --mount "type=bind,src=$script_dir/grafana/provisioning,dst=/etc/grafana/provisioning,readonly" \
  --mount "type=bind,src=$script_dir/grafana/dashboards,dst=/etc/grafana/dashboards,readonly" \
  --env "POSTUPAY_METRICS_URL=http://host.docker.internal:$metrics_port" \
  --env GF_AUTH_ANONYMOUS_ENABLED=true \
  --env GF_AUTH_ANONYMOUS_ORG_ROLE=Viewer \
  --env GF_AUTH_DISABLE_LOGIN_FORM=true \
  --env GF_SECURITY_DISABLE_INITIAL_ADMIN_CREATION=true \
  --env GF_ANALYTICS_REPORTING_ENABLED=false \
  --env GF_ANALYTICS_CHECK_FOR_UPDATES=false \
  --env GF_PLUGINS_PREINSTALL_DISABLED=true \
  "$image" >/dev/null

grafana_url="http://127.0.0.1:$grafana_port"
datasource_url="$grafana_url/api/datasources/proxy/uid/metrics/api/v1/query"
for ((attempt = 1; attempt <= 25; attempt++)); do
  if curl -fsS --max-time 2 --get --data-urlencode 'query=probe_success{job="site"}' \
    "$datasource_url" >/dev/null 2>&1; then
    printf 'Grafana: %s/d/postupay-application\nCtrl+C — остановить Grafana и закрыть SSH-туннель.\n' "$grafana_url"
    docker wait "$container_name" >/dev/null &
    wait "$!"
    exit
  fi
  sleep 1
done

echo 'Grafana не смогла получить метрики из VictoriaMetrics через SSH-туннель.' >&2
docker logs --tail 20 "$container_name" >&2 || true
exit 1
