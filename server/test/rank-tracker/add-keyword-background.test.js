import assert from "node:assert/strict";
import test from "node:test";

import KeywordTracking from "../../models/keywordTracking.js";
import { addKeywordService } from "../../services/rank-tracker/add-keyword.service.js";

test("returns a saved checking tracker without waiting for its initial rank check", async () => {
  const originalCreate = KeywordTracking.create;
  const tracking = {
    _id: "tracking-id",
    keyword: "",
    url: "",
    domain: "",
    status: "checking",
    toObject() {
      return {
        _id: this._id,
        keyword: this.keyword,
        url: this.url,
        domain: this.domain,
        status: this.status,
      };
    },
  };
  let backgroundCheckStarted = false;

  KeywordTracking.create = async (data) => {
    Object.assign(tracking, data);
    return tracking;
  };

  try {
    const result = await addKeywordService(
      "user-id",
      { keyword: "Best   Phones", url: "www.example.com" },
      () => {
        backgroundCheckStarted = true;
        return new Promise(() => {});
      }
    );

    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(result.isNew, true);
    assert.equal(result.tracking.status, "checking");
    assert.equal(result.tracking.keyword, "best phones");
    assert.equal(result.tracking.domain, "example.com");
    assert.notEqual(result.tracking, tracking);
    assert.equal(backgroundCheckStarted, true);
  } finally {
    KeywordTracking.create = originalCreate;
  }
});
