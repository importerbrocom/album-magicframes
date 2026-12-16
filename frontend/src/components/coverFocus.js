/** CSS object-position for an admin focal point ({x, y} in 0-100). */
export function focusOf(focus) {
  if (!focus) return undefined;
  return `${focus.x}% ${focus.y}%`;
}
