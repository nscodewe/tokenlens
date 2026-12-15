import { expect, it } from "vitest";
import { tokenCountSchema } from "./token-count";

it.each([0, 1, Number.MAX_SAFE_INTEGER])("accepts %i tokens", (value) => {
  expect(tokenCountSchema.parse(value)).toBe(value);
});

it.each([-1, 0.5, Number.MAX_SAFE_INTEGER + 1, Infinity, NaN, "1", null])(
  "rejects invalid token count %s without coercion",
  (value) => {
    expect(tokenCountSchema.safeParse(value).success).toBe(false);
  },
);
