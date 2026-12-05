import test from "node:test";
import assert from "node:assert/strict";
import { assessMarketSourceQuality } from "../company-os/generated/feature_da84ef0a0c53.mjs";

const base = {
  ageSeconds: 120,
  intervalMinutes: 60,
  source: "Kraken public OHLC",
  sourceReportedLive: true,
  sourceTimestampPresent: true,
};

test("fresh source-reported data is research ready but never trading authorized", () => {
  const result = assessMarketSourceQuality(base);
  assert.equal(result.researchReady, true);
  assert.equal(result.tradingAuthorized, false);
  assert.ok(result.state.length <= 80);
});

test("stale data beyond interval freshness limit is not research ready", () => {
  const result = assessMarketSourceQuality({ ...base, ageSeconds: 60 * 60 * 4 });
  assert.equal(result.researchReady, false);
  assert.equal(result.tradingAuthorized, false);
  assert.match(result.state, /stale/);
});

test("missing timestamp or non-live source blocks research readiness", () => {
  const noTimestamp = assessMarketSourceQuality({ ...base, sourceTimestampPresent: false });
  assert.equal(noTimestamp.researchReady, false);
  assert.equal(noTimestamp.tradingAuthorized, false);

  const notLive = assessMarketSourceQuality({ ...base, sourceReportedLive: false });
  assert.equal(notLive.researchReady, false);
  assert.equal(notLive.tradingAuthorized, false);
});

test("invalid interval and negative age are rejected safely", () => {
  const badInterval = assessMarketSourceQuality({ ...base, intervalMinutes: 30 });
  assert.equal(badInterval.researchReady, false);
  assert.equal(badInterval.tradingAuthorized, false);

  const negativeAge = assessMarketSourceQuality({ ...base, ageSeconds: -5 });
  assert.equal(negativeAge.researchReady, false);
  assert.equal(negativeAge.tradingAuthorized, false);
});
