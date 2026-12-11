# laymur-animations

UI animations for [Laymur](https://github.com/jango-git/laymur) elements, built on GSAP.

## Features

- **Restartable attention loops** - pulse, jump, spin, swipe, tap, float and shine remember the pose the element rests at, so a call restarted mid-animation does not drift, and a stop brings the element back to it.
- **Press feedback bound to input** - a button pressed in while a finger holds it and released on the click or cancel, with the hit area kept in place.
- **Appear and disappear with input off** - a disappeared element stops catching input and gets its mode back when it appears.
- **Any element with a micro-transform** - laymur elements and skeletons of [laymur-spine](https://github.com/jango-git/laymur-spine) alike.

## Installation

```bash
npm install laymur-animations gsap
```

| Peer dependency | Version          |
| --------------- | ---------------- |
| `laymur`        | >=0.27.0 <0.35.0 |
| `gsap`          | >=3.13.0 <4.0.0  |

GSAP is not bundled and has its own license, see [GSAP licensing](https://gsap.com/licensing/).

The published code prefixes class members outside the API with `_private_`. A minifier shortens
them when given the prefix, terser with `mangle: { properties: { regex: /^_private_/ } }` and
esbuild with `--mangle-props=^_private_`.

## Quick start

A button that pops in, pulses every 3 seconds and presses in under a finger:

```typescript
import { UIAppearAnimator, UIClickAnimator, UIPulseCallAnimator } from "laymur-animations";

await UIAppearAnimator.appear(button);
UIPulseCallAnimator.pulse(button);
UIClickAnimator.bind(button);
```

Animations run on the GSAP ticker, not on `layer.render`, so they keep running while the layer is
not drawn.

## One-shot animations

| Animator              | Method      | Animates                                              |
| --------------------- | ----------- | ----------------------------------------------------- |
| `UIAppearAnimator`    | `appear`    | scale from 0.5 and alpha from 0 to 1, offset if given |
| `UIDisappearAnimator` | `disappear` | alpha to 0, offset and scale if given                 |
| `UIClickAnimator`     | `click`     | a press in and out                                    |
| `UIShakeAnimator`     | `shake`     | a decaying sideways swing with rotation               |
| `UIFlashAnimator`     | `flash`     | lightness up and back, any number of times            |
| `UIFlyToAnimator`     | `flyTo`     | a flight along an arc to an element or a point        |

```typescript
import { UIDisappearAnimator, UIFlyToAnimator } from "laymur-animations";

await UIDisappearAnimator.disappear([title, subtitle], { stagger: 0.1, hide: true });

await UIFlyToAnimator.flyTo(coin, counter, { arcHeight: 120, scaleTo: 0.5 });
coin.micro.x = coin.micro.y = 0;
```

- Each method takes one element or an array. `stagger` delays each next element of the array.
- The promise resolves when the animation ends, completed or interrupted by another one.
- An animation replaces the one of its kind running on the same element. `appear` and
  `disappear` replace each other.
- `disappear` with `hide: true` sets the mode of the element to `UIMode.HIDDEN` at the end, so
  it stops catching input. `appear` gives the previous mode back.
- `flyTo` moves the element through its micro offset and leaves it at the destination. Reset the
  micro-transform once the element is done with.
- `flash` goes from the lightness the element rests at, and needs an element with `lightness`,
  such as any laymur element.

## Attention calls

| Animator              | Start, stop          | Micro properties it owns                           |
| --------------------- | -------------------- | -------------------------------------------------- |
| `UIPulseCallAnimator` | `pulse`, `stopPulse` | `scaleX`, `scaleY`                                 |
| `UIJumpCallAnimator`  | `jump`, `stopJump`   | `y`, `scaleX`, `scaleY`, `anchorY`                 |
| `UISpinCallAnimator`  | `spin`, `stopSpin`   | `rotation`, `anchorX`, `anchorY`                   |
| `UISwipeCallAnimator` | `swipe`, `stopSwipe` | `x`, `y`                                           |
| `UITapCallAnimator`   | `tap`, `stopTap`     | `x`, `y`, `scaleX`, `scaleY`, `anchorX`, `anchorY` |
| `UIFloatCallAnimator` | `float`, `stopFloat` | `y`, `rotation`                                    |
| `UIShineCallAnimator` | `shine`, `stopShine` | `x`, `y`                                           |

```typescript
import { UIJumpCallAnimator } from "laymur-animations";

UIJumpCallAnimator.jump(icon, { jumpHeight: 40, cooldown: 2, startWithCooldown: false });

// Later
UIJumpCallAnimator.stopJump(icon, { duration: 0.2 });
```

- A call repeats `iterations` times, endlessly by default, with `cooldown` seconds between
  iterations. Pulse, jump, spin and shine start with the cooldown by default, so the first motion
  comes after it. Float runs until stopped.
- The values of the owned properties are taken as the rest pose when the call starts on an idle
  element, and kept while calls of the same kind replace each other.
- A stop returns the owned properties to the rest pose over `duration`. `onComplete` of the call
  fires once, when it completes, is stopped or is replaced.
- Calls of different kinds can run on one element at once only when they own different
  properties, such as a pulse and a swipe.

### Shine

The shine is an element of its own, such as a light band image, laid over the button and clipped
by a mask that follows the button. Between sweeps it waits at the start of the sweep, outside the
mask.

```typescript
import { UIImage, UIShapeMask } from "laymur";
import { UIShineCallAnimator } from "laymur-animations";

const shine = new UIImage(layer, bandTexture, { mask: new UIShapeMask(button) });
UIShineCallAnimator.shine(shine, { dx: button.width * 1.5 });
```

## Button press

`UIClickAnimator.bind` presses a button in while a finger holds it and releases it on the click or
cancel that ends the press:

```typescript
import { UIClickAnimator } from "laymur-animations";

const unbind = UIClickAnimator.bind(button);
button.signalPointerClicked.on(onBuy);

// Once the button is no longer needed
unbind();
```

- The hit area stays where it was while the button shrinks, so a release near its edge still
  clicks. `keepHitArea: false` lets it follow the button.
- Presses passed through by a `UIMode.INTERACTIVE_TRANSPARENT` element are ignored.
- `UIClickAnimator.press` and `UIClickAnimator.release` do the same when driven by hand.

## Development

```bash
npm install
npm run build
npm test
npm run lint
```

## License

[MIT](./LICENSE)
