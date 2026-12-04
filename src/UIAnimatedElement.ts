import type { UIColor, UIMicro, UIMode } from "laymur";

/**
 * Element whose micro transform can be animated, such as UISpine.
 */
export interface UIMicroAnimatedElement {
  micro: UIMicro;
}

/**
 * Element whose micro transform, alpha and mode can be animated.
 */
export interface UIAnimatedElement extends UIMicroAnimatedElement {
  /** Color whose alpha is animated */
  color: UIColor;
  /** Visibility and interactivity, hidden and restored by the disappear and appear animators */
  mode?: UIMode;
  /** Whether the element is destroyed. The mode of a destroyed element is left alone. */
  readonly destroyed?: boolean;
}
