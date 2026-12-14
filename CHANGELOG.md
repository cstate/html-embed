# Changelog

## Unreleased feed correctness — 2026-10-31

- Use optional content revisions to restore dismissed notices after body-only updates; retain timestamp fallback for older status pages.
- Reject incompatible JSON before replacing the last usable feed or dispatching successful loading. Added unit regressions and expanded the browser fixture from 21 to 23 checks.

## Unreleased chart follow-up — 2026-10-31

- Use timestamped bars on a zero-inclusive scale; show missing observations explicitly.
- Clear old status immediately when the source changes and keep the generated install element initially detached/hidden. The actual browser fixture covers 21 states.

## Unreleased design repairs — 2026-10-30

- Sparse metric charts use timestamps, visible observations and compact time/range context, preserving zeros and missing-data gaps.
- Failed/timed-out feeds show unavailable/last-known state; unchanged polls retain controls and keyboard focus.
- Configurator distinguishes example/live sources, checks actual feeds, provides both required module downloads and a configurable module path, and puts preview before installation on mobile. Dismiss targets are 44px.


## 2.2.0-dev.0 — local v7 completion, 2026-10-30

- Select public components, operational record kinds, maintenance, upstream observations and approved metrics in floating cards/badges/configuration previews.
- Share the public selector with support panels; retain zero/gaps/stale Unknown and configured record labels. Upstream outages do not change own-system status.
- Preserve quiet healthy defaults, theme/position, dismiss/poll behavior and existing dot/dialog embeds. Deploy `status-contract.mjs` beside `cstate-widget.mjs`.
- Prepared a reviewed npm/source archive only; no release was published.
