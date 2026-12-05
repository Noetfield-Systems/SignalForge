import test from "node:test";
import assert from "node:assert/strict";
import { assessMarketSourceQuality } from "../company-os/generated/feature_7dd36dcf849d.mjs";

const base = {
  ageSeconds: 120,
  intervalMinutes: 15,
  source: "Kraken public OHLC",
  sourceReportedLive: true,
  sourceTimestampPresent: true,
};

test("fresh source-reported input is research ready but never trading authorized", () => {
  const result = assessMarketSourceQuality(base);
  assert.equal(result.researchReady, true);
  assert.equal(result.tradingAuthorized, false);
  assert.ok(result.state.length <= 80);
  assert.match(result.state, /fresh/);
});

test("stale input beyond interval-scaled threshold is not research ready", () => {
  const result = assessMarketSourceQuality({
    ...base,
    intervalMinutes: 240,
    ageSeconds: 240 * 60 * 2 + 1,
  });
  assert.equal(result.researchReady, false);
  assert.equal(result.tradingAuthorized, false);
  assert.match(result.state, /stale/);
});

test("missing source timestamp blocks research readiness", () => {
  const result = assessMarketSourceQuality({
    ...base,
    sourceTimestampPresent: false,
  });
  assert.equal(result.researchReady, false);
  assert.equal(result.tradingAuthorized, false);
  assert.match(result.state, /timestamp/);
});

test("invalid interval and unsupported source are rejected deterministically", () => {
  const badInterval = assessMarketSourceQuality({ ...base, intervalMinutes: 30 });
  assert.equal(badInterval.researchReady, false);
  assert.match(badInterval.state, /intervalMinutes/);

  const badSource = assessMarketSourceQuality({ ...base, source: "unknown feed" });
  assert.equal(badSource.researchReady, false);
  assert.match(badSource.state, /unsupported source/);
});

test("non-live source and invalid age are handled without throwing", () => {
  const notLive = assessMarketSourceQuality({ ...base, sourceReportedLive: false });
  assert.equal(notLive.researchReady, false);
  assert.equal(notLive.tradingAuthorized, false);

  const badAge = assessMarketSourceQuality({ ...base, ageSeconds: -1 });
  assert.equal(badAge.researchReady, false);
  assert.match(badAge.state, /ageSeconds/);

  const nullInput = assessMarketSourceQuality(null);
  assert.equal(nullInput.researchReady, false);
  assert.equal(nullInput.tradingAuthorized, false);
});
