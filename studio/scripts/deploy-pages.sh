#!/usr/bin/env bash
# GitHub Pages 서브패스 배포 — studio/dist 를 gh-pages 브랜치로 밀어 넣습니다.
#   https://nanada730.github.io/nayun-saju-app/            (v2 · AI 컨셉 빌더)
#   https://nanada730.github.io/nayun-saju-app/studio.html (콘텐츠 스튜디오)
#
# 사용: bash scripts/deploy-pages.sh
#   (Cloudflare Workers 루트 배포는 `npm run deploy` 그대로이고, base 는 '/' 입니다)
set -euo pipefail

cd "$(dirname "$0")/.."

PAGES_BASE="${PAGES_BASE:-/nayun-saju-app/}" npm run build

remote="$(git remote get-url origin)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

cp -r dist/. "$tmp"/
touch "$tmp/.nojekyll"
git -C "$tmp" init -q
git -C "$tmp" add -A
git -C "$tmp" -c user.name=nanada730 -c user.email=nanada730@users.noreply.github.com \
  commit -q -m "해무리 스튜디오 — GitHub Pages 빌드 ($(date '+%Y-%m-%d %H:%M'))"
git -C "$tmp" push --force "$remote" HEAD:refs/heads/gh-pages

echo "OK — https://nanada730.github.io/nayun-saju-app/"
