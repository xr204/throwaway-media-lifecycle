import assert from "node:assert/strict";
import { mediaKey, shouldExpire } from "./media_lifecycle.ts";

const created = new Date("2026-01-01T00:00:00Z");
assert.equal(mediaKey({ creatorId: "c1", assetId: "a9", contentType: "video/mp4", bytes: 20 }), "media/c1/a9");
assert.equal(shouldExpire(created, new Date("2026-01-02T00:00:00Z")), true);
assert.equal(shouldExpire(created, new Date("2026-01-01T23:59:59Z")), false);
console.log("media retention decision test passed");
