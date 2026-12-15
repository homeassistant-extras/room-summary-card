/**
 * Reads an entity attribute, supporting dot notation for nested values.
 *
 * Resolution order:
 * 1. A literal key match wins (`attributes['a.b']`), so attribute names that
 *    themselves contain dots keep working.
 * 2. Otherwise the path is split on `.` and walked
 *    (`a.b.c` -> `attributes.a.b.c`).
 *
 * Any missing segment, or a segment that is `null`/`undefined` or not an
 * object, yields `undefined` so callers can apply their usual fallback.
 *
 * @param attributes - The entity's attributes object
 * @param path - The attribute name or dot-separated path
 * @returns The resolved value, or undefined when it cannot be found
 */
export const getAttributeValue = (
  attributes: Record<string, unknown> | undefined | null,
  path: string,
): unknown => {
  if (!attributes) {
    return undefined;
  }

  if (Object.prototype.hasOwnProperty.call(attributes, path)) {
    return attributes[path];
  }

  if (!path.includes('.')) {
    return undefined;
  }

  let current: unknown = attributes;
  for (const segment of path.split('.')) {
    if (current === null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return current;
};
