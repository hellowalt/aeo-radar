<!--
Thanks for the PR! Please fill in the sections below.
感謝 PR。請填寫下面幾個欄位。
-->

## What / 改了什麼

<!-- One or two sentences. / 一兩句話說明 -->

## Why / 為什麼

<!-- What problem does this solve? Link to issue / discussion if applicable. -->
<!-- 解決什麼問題？如果有對應 issue / discussion 請連結。 -->

## Checklist

- [ ] `npx tsc --noEmit` passes (root)
- [ ] `cd web && npx tsc --noEmit` passes
- [ ] `cd web && npm run build` succeeds
- [ ] No hardcoded brand / keyword / domain strings introduced
- [ ] No commits to `data/`, `auth/`, `.env`, or profile directories
- [ ] Commit message follows [Conventional Commits](https://www.conventionalcommits.org/)

## For new platform PRs / 新平台 PR 額外要求

- [ ] Selector-stability notes: which DOM selectors were used, how were they verified, how should a reader re-verify after a UI change?
- [ ] Documented any `launchChannel` / profile workarounds with a comment pointing to the symptom or decision doc
