import { UIMicro, UIMode } from "laymur";
import { afterEach, describe, expect, it } from "vitest";

import { UIClickAnimator } from "../src/UIClickAnimator.js";
import { advance, clearAnimations, createElement, createLayer, flush, watch } from "./helpers.js";

afterEach(clearAnimations);

describe("UIClickAnimator.click", () => {
  it("presses the element down and narrows it, then brings it back by default", async () => {
    const element = createElement();
    const click = UIClickAnimator.click(element);
    advance(0.125);
    expect(element.micro.x).toBeCloseTo(0);
    expect(element.micro.y).toBeCloseTo(-25);
    expect(element.micro.scaleX).toBeCloseTo(0.85);
    expect(element.micro.scaleY).toBeCloseTo(1);
    advance(0.25);
    await click;
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("is relative to the transform the element rests at", async () => {
    const element = createElement();
    element.micro.x = 10;
    element.micro.y = 20;
    element.micro.setUnifiedScale(2);
    const click = UIClickAnimator.click(element, {
      xOffset: 5,
      yOffset: -10,
      xScale: 0.5,
      yScale: 0.25,
      durationIn: 0.5,
      durationOut: 0.5,
    });
    advance(0.5);
    expect(element.micro.x).toBeCloseTo(15);
    expect(element.micro.y).toBeCloseTo(10);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.scaleY).toBeCloseTo(0.5);
    advance(0.5);
    await click;
    expect(element.micro.x).toBeCloseTo(10);
    expect(element.micro.y).toBeCloseTo(20);
    expect(element.micro.scaleX).toBeCloseTo(2);
    expect(element.micro.scaleY).toBeCloseTo(2);
  });

  it("waits for the delay", () => {
    const element = createElement();
    void UIClickAnimator.click(element, { delay: 1 });
    advance(0.9);
    expect(element.micro.y).toBe(0);
    advance(0.225);
    expect(element.micro.y).toBeCloseTo(-25);
  });

  it("resolves once both phases have passed", async () => {
    const element = createElement();
    const click = watch(UIClickAnimator.click(element, { durationIn: 0.5, durationOut: 1 }));
    advance(1.4);
    await flush();
    expect(click.settled).toBe(false);
    advance(0.1);
    await flush();
    expect(click.settled).toBe(true);
  });

  it("keeps the rest transform when a click replaces the running one", async () => {
    const element = createElement();
    const first = watch(UIClickAnimator.click(element));
    advance(0.1);
    const second = UIClickAnimator.click(element);
    await flush();
    expect(first.settled).toBe(true);
    advance(0.125);
    expect(element.micro.y).toBeCloseTo(-25);
    advance(0.25);
    await second;
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("keeps the hit area in place while the click runs", async () => {
    const element = createElement();
    const click = UIClickAnimator.click(element);
    expect(element.micro.affectsInput).toBe(false);
    advance(0.375);
    await click;
    expect(element.micro.affectsInput).toBe(true);
  });

  it("lets the hit area follow the element when asked to", () => {
    const element = createElement();
    void UIClickAnimator.click(element, { keepHitArea: false });
    expect(element.micro.affectsInput).toBe(true);
  });

  it("gives the hit area back only after the last of overlapping clicks", async () => {
    const element = createElement();
    void UIClickAnimator.click(element);
    advance(0.1);
    const second = UIClickAnimator.click(element);
    expect(element.micro.affectsInput).toBe(false);
    advance(0.375);
    await second;
    expect(element.micro.affectsInput).toBe(true);
  });

  it("gives back the hit area setting the element had before the click", async () => {
    const element = createElement();
    element.micro.affectsInput = false;
    const click = UIClickAnimator.click(element);
    advance(0.375);
    await click;
    expect(element.micro.affectsInput).toBe(false);
  });

  it("clicks every element of an array", async () => {
    const elements = [createElement(), createElement()];
    const click = UIClickAnimator.click(elements);
    advance(0.125);
    for (const element of elements) {
      expect(element.micro.y).toBeCloseTo(-25);
    }
    advance(0.25);
    await click;
    for (const element of elements) {
      expect(element.micro.y).toBeCloseTo(0);
    }
  });

  it("clicks an element that has only a micro transform", async () => {
    const element = { micro: new UIMicro() };
    const click = UIClickAnimator.click(element);
    advance(0.375);
    await expect(click).resolves.toBeUndefined();
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("finishes on an element destroyed while it is clicked", async () => {
    const element = createElement();
    const click = UIClickAnimator.click(element);
    advance(0.1);
    element.destroy();
    expect(() => advance(0.375)).not.toThrow();
    await expect(click).resolves.toBeUndefined();
  });
});

describe("UIClickAnimator.press and release", () => {
  it("holds the element pressed until it is released", () => {
    const element = createElement();
    UIClickAnimator.press(element);
    advance(10);
    expect(element.micro.y).toBeCloseTo(-25);
    expect(element.micro.scaleX).toBeCloseTo(0.85);
    expect(element.micro.affectsInput).toBe(false);
  });

  it("brings the element back to rest on release", async () => {
    const element = createElement();
    element.micro.y = 5;
    UIClickAnimator.press(element, { yOffset: -10, xScale: 0.5 });
    advance(1);
    const release = watch(UIClickAnimator.release(element, { durationOut: 0.5 }));
    advance(0.4);
    await flush();
    expect(release.settled).toBe(false);
    advance(0.1);
    await flush();
    expect(release.settled).toBe(true);
    expect(element.micro.y).toBeCloseTo(5);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.affectsInput).toBe(true);
  });

  it("finishes the press first when released before it is fully in", () => {
    const element = createElement();
    UIClickAnimator.press(element, { durationIn: 0.5, easeIn: "none" });
    advance(0.2);
    void UIClickAnimator.release(element, { durationOut: 0.5 });
    advance(0.3);
    expect(element.micro.y).toBeCloseTo(-25);
    expect(element.micro.scaleX).toBeCloseTo(0.85);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("does nothing to an element already held pressed", () => {
    const element = createElement();
    UIClickAnimator.press(element);
    advance(0.2);
    UIClickAnimator.press(element, { yOffset: -100 });
    advance(1);
    expect(element.micro.y).toBeCloseTo(-25);
  });

  it("resolves the release of an element that is not pressed at once", async () => {
    const element = createElement();
    element.micro.y = 7;
    await UIClickAnimator.release(element);
    expect(element.micro.y).toBe(7);
  });

  it("lets a click replace a press, after which a release does nothing", async () => {
    const element = createElement();
    UIClickAnimator.press(element);
    advance(0.2);
    const click = UIClickAnimator.click(element);
    advance(0.375);
    await click;
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.affectsInput).toBe(true);
    await UIClickAnimator.release(element);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("lets the hit area follow a pressed element when asked to", async () => {
    const element = createElement();
    UIClickAnimator.press(element, { keepHitArea: false });
    expect(element.micro.affectsInput).toBe(true);
    const release = UIClickAnimator.release(element);
    advance(0.5);
    await release;
    expect(element.micro.affectsInput).toBe(true);
  });

  it("presses and releases every element of an array", async () => {
    const elements = [createElement(), createElement()];
    UIClickAnimator.press(elements);
    advance(0.5);
    for (const element of elements) {
      expect(element.micro.y).toBeCloseTo(-25);
    }
    const release = UIClickAnimator.release(elements);
    advance(0.5);
    await release;
    for (const element of elements) {
      expect(element.micro.y).toBeCloseTo(0);
    }
  });
});

describe("UIClickAnimator.bind", () => {
  function setup() {
    const layer = createLayer();
    const element = createElement(layer, { mode: UIMode.INTERACTIVE });
    return { layer, element };
  }

  it("presses the element while a pointer holds it and releases it on the click", () => {
    const { layer, element } = setup();
    UIClickAnimator.bind(element);
    layer.pressPointer(25, 25, 1);
    advance(1);
    expect(element.micro.y).toBeCloseTo(-25);
    layer.releasePointer(25, 25, 1, false);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.affectsInput).toBe(true);
    layer.destroy();
  });

  it("releases the element when the press is cancelled", () => {
    const { layer, element } = setup();
    UIClickAnimator.bind(element);
    layer.pressPointer(25, 25, 1);
    advance(1);
    layer.cancelPointer(1);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(0);
    layer.destroy();
  });

  it("holds the element until the last of several pointers lets go", () => {
    const { layer, element } = setup();
    UIClickAnimator.bind(element);
    layer.pressPointer(25, 25, 1);
    layer.pressPointer(30, 30, 2);
    advance(1);
    layer.releasePointer(25, 25, 1, false);
    advance(1);
    expect(element.micro.y).toBeCloseTo(-25);
    layer.releasePointer(30, 30, 2, false);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(0);
    layer.destroy();
  });

  it("uses the press and release options", () => {
    const { layer, element } = setup();
    UIClickAnimator.bind(element, { yOffset: -5, durationIn: 0.5, durationOut: 1 });
    layer.pressPointer(25, 25, 1);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(-5);
    layer.releasePointer(25, 25, 1, false);
    advance(0.9);
    expect(element.micro.y).not.toBeCloseTo(0);
    advance(0.1);
    expect(element.micro.y).toBeCloseTo(0);
    layer.destroy();
  });

  it("ignores presses passed through by a transparent element", () => {
    const layer = createLayer();
    const element = createElement(layer, { mode: UIMode.INTERACTIVE_TRANSPARENT });
    UIClickAnimator.bind(element);
    layer.pressPointer(25, 25, 1);
    advance(1);
    expect(element.micro.y).toBe(0);
    layer.destroy();
  });

  it("stops reacting to the pointer once unbound", () => {
    const { layer, element } = setup();
    const unbind = UIClickAnimator.bind(element);
    unbind();
    layer.pressPointer(25, 25, 1);
    advance(1);
    expect(element.micro.y).toBe(0);
    layer.destroy();
  });

  it("releases a held element when unbound", () => {
    const { layer, element } = setup();
    const unbind = UIClickAnimator.bind(element);
    layer.pressPointer(25, 25, 1);
    advance(1);
    unbind();
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.affectsInput).toBe(true);
    layer.releasePointer(25, 25, 1, false);
    advance(1);
    expect(element.micro.y).toBeCloseTo(0);
    layer.destroy();
  });
});
