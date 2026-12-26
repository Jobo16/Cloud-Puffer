#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 || ! $1 =~ ^ghcr\.io/jobo16/cloud-puffer@sha256:[a-f0-9]{64}$ || ! $2 =~ ^[a-f0-9]{40}$ ]]; then
  echo 'Usage: deploy.sh ghcr.io/jobo16/cloud-puffer@sha256:<digest> <commit>' >&2
  exit 2
fi
image_ref=$1
commit=$2
base=/opt/cloud-puffer
dir=$base/production
umask 077
exec 9>"$base/deploy.lock"
flock 9
test -f "$dir/.env"
config=$(mktemp -d)
next=$(mktemp "$dir/.release.next.XXXXXX")
trap 'rm -rf "$config"; rm -f "$next"' EXIT
IFS= read -r token
printf '%s' "$token" | DOCKER_CONFIG="$config" docker login ghcr.io -u jobo16 --password-stdin >/dev/null
unset token
DOCKER_CONFIG="$config" docker pull "$image_ref"

printf 'IMAGE_REF=%s\nCOMMIT=%s\n' "$image_ref" "$commit" > "$next"
export APP_ENV_FILE="$dir/.env"
compose() {
  DOCKER_CONFIG="$config" docker compose --project-directory "$dir" -f "$base/compose.yml" --env-file "$dir/.env" --env-file "$next" "$@"
}
compose up -d --wait --pull never postgres
compose run --rm --pull never migrate
compose up -d --wait --pull never web worker
port=$(sed -n 's/^WEB_PORT=//p' "$dir/.env")
curl --fail --silent --show-error "http://127.0.0.1:$port/api/health" >/dev/null
worker_container=$(compose ps -q worker)
worker_ready=false
for ((attempt = 0; attempt < 30; attempt++)); do
  if [[ $(docker inspect -f '{{.State.Running}}' "$worker_container") == true ]] &&
    docker logs "$worker_container" 2>&1 | grep -q 'Cloud Puffer worker ready'; then
    worker_ready=true
    break
  fi
  sleep 1
done
test "$worker_ready" = true
mv "$next" "$dir/.release"
current_image=$(DOCKER_CONFIG="$config" docker image inspect -f '{{.Id}}' "$image_ref" 2>/dev/null || true)
for id in $(DOCKER_CONFIG="$config" docker images --filter 'reference=ghcr.io/jobo16/cloud-puffer' --format '{{.ID}}' | sort -u); do
  [[ "$id" == "$current_image" ]] || DOCKER_CONFIG="$config" docker rmi "$id" >/dev/null 2>&1 || true
done
DOCKER_CONFIG="$config" docker image prune -f >/dev/null 2>&1 || true
echo "production deployed: $commit"
