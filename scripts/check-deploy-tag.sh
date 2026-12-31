#!/usr/bin/env bash
# Require the latest Tasty release tag on the commit Pages will deploy.
# Usage: check-deploy-tag.sh <head-tags> <release-tag>
# Pass the output of git tag --points-at HEAD --list 'v*' as a single argument.
set -eu

if [[ $# -ne 2 ]]; then
    echo '::error::Usage: check-deploy-tag.sh <head-tags> <release-tag>' >&2
    exit 2
fi

head_tags=$1
release_tag=$2
if [[ -z $release_tag || $release_tag == null ]]; then
    echo '::error::release.json has no tagName' >&2
    exit 1
fi

if [[ -z ${head_tags//$'\n'/} ]]; then
    echo '::error::the HEAD of main has no version tag' >&2
    exit 1
fi

while IFS= read -r tag; do
    if [[ $tag == "$release_tag" ]]; then
        printf 'HEAD tag %s matches the latest Tasty release %s.\n' "$tag" "$release_tag"
        exit 0
    fi
done <<< "$head_tags"

printf '::error::No tag on HEAD (%s) matches the latest Tasty release (%s).\n' "${head_tags//$'\n'/, }" "$release_tag" >&2
echo 'Publish the matching Tasty release, then rerun the Pages workflow on main.' >&2
exit 1
