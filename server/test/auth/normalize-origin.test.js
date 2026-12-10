import assert from "node:assert/strict";
import test from "node:test";

import normalizeOrigin from "../../utils/normalize-origin.js";

test("normalizeOrigin strips trailing slashes and paths", () => {
  assert.equal(
    normalizeOrigin("https://example.com/app/"),
    "https://example.com"
  );
});

test("normalizeOrigin rejects invalid and non-HTTP URLs", () => {
  assert.throws(() => normalizeOrigin("not-a-url"), /valid absolute URL/);
  assert.throws(() => normalizeOrigin("ftp://example.com"), /HTTP or HTTPS/);
});
