import gsap from "gsap";
import { UIColor, UIMicro, UIMode } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  hideElement,
  isVisibilityTracked,
  iterationsToRepeat,
  resolveTargets,
  restoreMode,
  settle,
  stopVisibility,
  trackVisibility,
  UICallTracker,
} from "../src/miscellaneous.js";
import type { UIAnimatedElement } from "../src/UIAnimatedElement.js";
import { advance, clearAnimations, flush } from "./helpers.js";

afterEach(clearAnimations);

function createStub(mode?: UIMode): UIAnimatedElement {
  return { micro: new UIMicro(), color: new UIColor(), mode };
}

describe("resolveTargets", () => {
  it("wraps a single target in an array", () => {
    const target = { name: "single" };
    expect(resolveTargets(target)).toEqual([target]);
  });

  it("returns an array of targets as it is", () => {
    const targets = [{ name: "first" }, { name: "second" }];
    expect(resolveTargets(targets)).toBe(targets);
  });
});

describe("iterationsToRepeat", () => {
  it("maps negative counts and NaN to an endless repeat", () => {
    expect(iterationsToRepeat(-1)).toBe(-1);
    expect(iterationsToRepeat(-5)).toBe(-1);
    expect(iterationsToRepeat(Number.NaN)).toBe(-1);
  });

  it("does not count the first run", () => {
    expect(iterationsToRepeat(1)).toBe(0);
    expect(iterationsToRepeat(3)).toBe(2);
  });

  it("gives at least one run", () => {
    expect(iterationsToRepeat(0)).toBe(0);
  });
});

describe("settle", () => {
  it("resolves with true when the animation completes", async () => {
    const tween = gsap.to({ value: 0 }, { value: 1, duration: 1 });
    const result = settle(tween);
    advance(1);
    await expect(result).resolves.toBe(true);
  });

  it("resolves with false when the animation is killed", async () => {
    const tween = gsap.to({ value: 0 }, { value: 1, duration: 1 });
    const result = settle(tween);
    advance(0.5);
    tween.kill();
    await expect(result).resolves.toBe(false);
  });
});

describe("visibility tracking", () => {
  it("kills the tracked animation on stop", () => {
    const element = createStub();
    const tween = gsap.to(element.color, { a: 0, duration: 1 });
    trackVisibility(element, tween);
    expect(isVisibilityTracked(element, tween)).toBe(true);
    stopVisibility(element);
    advance(1);
    expect(element.color.a).toBe(1);
    expect(isVisibilityTracked(element, tween)).toBe(false);
  });

  it("tracks only the latest animation of an element", () => {
    const element = createStub();
    const first = gsap.to(element.color, { a: 0, duration: 1 });
    const second = gsap.to(element.color, { a: 0, duration: 1 });
    trackVisibility(element, first);
    trackVisibility(element, second);
    expect(isVisibilityTracked(element, first)).toBe(false);
    expect(isVisibilityTracked(element, second)).toBe(true);
  });

  it("does nothing when stopping an element without a tracked animation", () => {
    expect(() => stopVisibility(createStub())).not.toThrow();
  });
});

describe("hideElement and restoreMode", () => {
  it("hides an element and gives its mode back", () => {
    const element = createStub(UIMode.INTERACTIVE);
    hideElement(element);
    expect(element.mode).toBe(UIMode.HIDDEN);
    restoreMode(element);
    expect(element.mode).toBe(UIMode.INTERACTIVE);
  });

  it("gives the mode back only once", () => {
    const element = createStub(UIMode.VISIBLE);
    hideElement(element);
    restoreMode(element);
    element.mode = UIMode.HIDDEN;
    restoreMode(element);
    expect(element.mode).toBe(UIMode.HIDDEN);
  });

  it("leaves an element that is already hidden as it is", () => {
    const element = createStub(UIMode.HIDDEN);
    hideElement(element);
    restoreMode(element);
    expect(element.mode).toBe(UIMode.HIDDEN);
  });

  it("leaves an element without a mode as it is", () => {
    const element = createStub();
    hideElement(element);
    restoreMode(element);
    expect(element.mode).toBeUndefined();
  });

  it("does not touch an element that was never hidden", () => {
    const element = createStub(UIMode.VISIBLE);
    restoreMode(element);
    expect(element.mode).toBe(UIMode.VISIBLE);
  });
});

describe("UICallTracker", () => {
  function buildMove(micro: UIMicro, offset: number, duration = 1) {
    return (rest: { x: number }) => gsap.timeline().to(micro, { x: rest.x + offset, duration });
  }

  it("builds the call from the values the micro rests at", () => {
    const tracker = new UICallTracker(["x", "anchorX"]);
    const micro = new UIMicro({ x: 10, anchorX: 0.25 });
    const build = vi.fn(buildMove(micro, 5));
    tracker.start(micro, build);
    expect(build).toHaveBeenCalledWith(
      expect.objectContaining({ x: 10, anchorX: 0.25, scaleX: 1, rotation: 0 }),
    );
    advance(1);
    expect(micro.x).toBe(15);
  });

  it("calls onEnd once when the call completes", () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro();
    const onEnd = vi.fn();
    tracker.start(micro, buildMove(micro, 5), onEnd);
    advance(0.5);
    expect(onEnd).not.toHaveBeenCalled();
    advance(2);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("keeps the rest values while calls replace each other", () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro({ x: 10 });
    const first = vi.fn();
    tracker.start(micro, buildMove(micro, 20), first);
    advance(0.5);
    const build = vi.fn(buildMove(micro, 20));
    tracker.start(micro, build);
    expect(first).toHaveBeenCalledTimes(1);
    expect(build).toHaveBeenCalledWith(expect.objectContaining({ x: 10 }));
    advance(1);
    expect(micro.x).toBe(30);
  });

  it("takes fresh rest values once the previous call has completed", () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro({ x: 10 });
    tracker.start(micro, buildMove(micro, 20));
    advance(1);
    const build = vi.fn(buildMove(micro, 20));
    tracker.start(micro, build);
    expect(build).toHaveBeenCalledWith(expect.objectContaining({ x: 30 }));
  });

  it("brings the micro back to rest on stop and calls onEnd at once", () => {
    const tracker = new UICallTracker(["x", "rotation"]);
    const micro = new UIMicro({ x: 10, rotation: 0.5 });
    const onEnd = vi.fn();
    tracker.start(
      micro,
      (rest) =>
        gsap.timeline().to(micro, { x: rest.x + 20, rotation: rest.rotation + 1, duration: 1 }),
      onEnd,
    );
    advance(0.5);
    tracker.stop(micro, 0.25, "none");
    expect(onEnd).toHaveBeenCalledTimes(1);
    advance(0.25);
    expect(micro.x).toBeCloseTo(10);
    expect(micro.rotation).toBeCloseTo(0.5);
    advance(2);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("comes back to the overrides instead of the rest values when given", () => {
    const tracker = new UICallTracker(["x", "y"]);
    const micro = new UIMicro({ x: 10, y: 10 });
    tracker.start(micro, buildMove(micro, 20));
    advance(0.5);
    tracker.stop(micro, 0.25, "none", { x: -5 });
    advance(0.25);
    expect(micro.x).toBeCloseTo(-5);
    expect(micro.y).toBeCloseTo(10);
  });

  it("restores the anchors once the micro is back at rest", () => {
    const tracker = new UICallTracker(["x", "anchorX", "anchorY"]);
    const micro = new UIMicro({ anchorX: 0.25, anchorY: 0.75 });
    tracker.start(micro, (rest) => {
      micro.anchorX = 0;
      micro.anchorY = 0;
      return buildMove(micro, 20)(rest);
    });
    advance(0.5);
    tracker.stop(micro, 0.25, "none");
    advance(0.1);
    expect(micro.anchorX).toBe(0);
    advance(0.2);
    expect(micro.anchorX).toBe(0.25);
    expect(micro.anchorY).toBe(0.75);
  });

  it("restores the anchors after a stop without duration", () => {
    const tracker = new UICallTracker(["x", "anchorX"]);
    const micro = new UIMicro({ anchorX: 0.25 });
    tracker.start(micro, (rest) => {
      micro.anchorX = 0;
      return buildMove(micro, 20)(rest);
    });
    advance(0.5);
    tracker.stop(micro, 0, "none");
    advance(0.1);
    expect(micro.x).toBe(0);
    expect(micro.anchorX).toBe(0.25);
  });

  it("restores the anchors when the call completes", () => {
    const tracker = new UICallTracker(["x", "anchorY"]);
    const micro = new UIMicro({ anchorY: 0.75 });
    tracker.start(micro, (rest) => {
      micro.anchorY = 0;
      return buildMove(micro, 20)(rest);
    });
    advance(0.5);
    expect(micro.anchorY).toBe(0);
    advance(1);
    expect(micro.anchorY).toBe(0.75);
  });

  it("keeps the rest values when a call starts during the return to rest", () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro({ x: 10 });
    tracker.start(micro, buildMove(micro, 20));
    advance(0.5);
    tracker.stop(micro, 1, "none");
    advance(0.25);
    const build = vi.fn(buildMove(micro, 20));
    tracker.start(micro, build);
    expect(build).toHaveBeenCalledWith(expect.objectContaining({ x: 10 }));
  });

  it("does nothing when stopping an idle micro", () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro({ x: 10 });
    tracker.stop(micro, 0.25, "none");
    advance(1);
    expect(micro.x).toBe(10);
  });

  it("leaves the micro where it was when the call is killed from outside", () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro({ x: 10 });
    const onEnd = vi.fn();
    let timeline: gsap.core.Timeline | undefined;
    tracker.start(
      micro,
      (rest) => {
        timeline = buildMove(micro, 20)(rest);
        return timeline;
      },
      onEnd,
    );
    advance(0.5);
    timeline!.kill();
    expect(onEnd).toHaveBeenCalledTimes(1);
    const position = micro.x;
    advance(1);
    expect(micro.x).toBe(position);
    const build = vi.fn(buildMove(micro, 20));
    tracker.start(micro, build);
    expect(build).toHaveBeenCalledWith(expect.objectContaining({ x: position }));
  });

  it("tracks every micro on its own", () => {
    const tracker = new UICallTracker(["x"]);
    const first = new UIMicro({ x: 10 });
    const second = new UIMicro({ x: 100 });
    tracker.start(first, buildMove(first, 20));
    tracker.start(second, buildMove(second, 20));
    advance(0.5);
    tracker.stop(first, 0.25, "none");
    advance(0.75);
    expect(first.x).toBeCloseTo(10);
    expect(second.x).toBe(120);
  });

  it("does not call onEnd of a replaced call twice", async () => {
    const tracker = new UICallTracker(["x"]);
    const micro = new UIMicro();
    const onEnd = vi.fn();
    tracker.start(micro, buildMove(micro, 20), onEnd);
    tracker.start(micro, buildMove(micro, 20));
    tracker.stop(micro, 0.25, "none");
    advance(2);
    await flush();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
