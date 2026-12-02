# Releasing

1. On a branch: move the entries under "Unreleased" in `CHANGELOG.md` to a new version,
   set the version with `npm version 1.0.0 --no-git-tag-version` and `VERSION` in
   `src/findort.js`. `npm run version:check` must pass. Open a pull request and merge it.
2. Tag the merge commit on `main` and push the tag:

   ```bash
   git checkout main && git pull
   git tag v1.0.0 && git push origin v1.0.0
   ```

3. The workflow **Release** checks that the tag matches the version, runs lint and tests,
   publishes to npm with provenance and creates the GitHub Release from the changelog.
   A tag with a suffix (`v1.1.0-beta.1`) goes to the npm dist-tag `next`.

A published version never changes. Fix mistakes with a new patch version.
