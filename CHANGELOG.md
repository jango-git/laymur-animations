# Changelog

Every notable change to laymur-animations. Versions follow semver; while the major is 0, a minor
release may break the API. A release that only widens the laymur peer range is a patch. Breaking
changes are marked.

## 0.31.0 - 2026-12-11

### Changed

- **Breaking:** `UIAnimatedElement` requires `mode` and `destroyed`, and `UIFlashElement` requires
  `destroyed`. Laymur elements have both. An object of your own passed to `appear`, `disappear`
  or `flash` needs them too.
- Supports laymur 0.27 to 0.34. The laymur peer range is `>=0.27.0 <0.35.0`.

## 0.30.2 - 2026-12-04

### Changed

- Supports laymur 0.27 to 0.33. The laymur peer range is `>=0.27.0 <0.34.0`.

### Fixed

- `stopSpin`, `stopJump` and `stopTap` with a `duration` of 0 bring the anchors back to rest.
  Before, the anchors stayed where the call had put them.
- `flash` stops when its element is destroyed. Before, it threw on every frame and its promise
  never settled.
- `disappear` with `hide` resolves when its element is destroyed during it. Before, the promise
  rejected.

## 0.30.1 - 2026-11-25

### Changed

- Supports laymur 0.27 to 0.31. The laymur peer range is `>=0.27.0 <0.32.0`.

- `private` class members and members marked `@internal` are emitted with a `_private_` prefix,
  so that a minifier can shorten them. Add a property mangling rule for the prefix to the
  minifier of the app (terser `mangle: { properties: { regex: /^_private_/ } }`, esbuild
  `--mangle-props=^_private_`). Without the rule the minified code is larger than before. Code
  that reached into such members by name stops working.

## 0.30.0 - 2026-11-23

### Changed

- Supports laymur 0.30. The laymur peer range is `>=0.29.0 <0.31.0`.

## 0.29.0 - 2026-11-19

### Changed

- **Breaking:** requires laymur 0.29 (`>=0.29.0 <0.30.0`).

## 0.28.0 - 2026-11-19

### Changed

- **Breaking:** requires laymur 0.28 (`>=0.28.0 <0.29.0`).

## 0.27.0 - 2026-11-13

### Changed

- **Breaking:** requires laymur 0.27 (`>=0.27.0 <0.28.0`).

### Added

- `UIClickAnimator.press` and `UIClickAnimator.release`. A pressed element stays pressed in until
  it is released, and a press released before it is fully in finishes first, so a quick tap still
  shows the whole click. `release` returns a promise that resolves once the element is at rest.
- `UIClickAnimator.bind`, which drives the press by the element's own pointer: pressed while a
  pointer holds it, released on the click or cancel that ends every press. It handles several
  pointers, ignores presses that an `INTERACTIVE_TRANSPARENT` element passes through, and
  returns a function that unbinds the element and releases it if held.
- Press, release and click share their rest values, so a `click` during a press, or a press during
  a click, does not shift the element.
- Types `UIClickAnimatorPressOptions`, `UIClickAnimatorReleaseOptions`,
  `UIClickAnimatorBindOptions` and `UIClickAnimatorBindElement`.

## 0.26.0 - 2026-11-07

### Changed

- **Breaking:** requires laymur 0.26. The package is compiled with `tsc` instead of being bundled
  with rollup; `dist` mirrors the source modules and `./package.json` is exported.
- **Breaking:** `iterations` counts runs, so 1 plays a call once.
- Animators keep the values an element rests at, and a call replaces the one of the same kind
  running on that element instead of stacking on it.
- `UIClickAnimator` keeps the hit area in place while the element is pressed (`keepHitArea`).

### Added

- `UIShakeAnimator`, `UIFlyToAnimator`, `UIFlashAnimator`, `UITapCallAnimator`,
  `UIFloatCallAnimator` and `UIShineCallAnimator`.
