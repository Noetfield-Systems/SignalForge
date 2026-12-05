/**
 * Deterministic market source quality assessment for SignalForge.
 * Pure domain logic: no I/O, no network, no side effects.
 * Reports source-reported freshness/coverage only; never verifies data
 * independently and never authorizes trading.
 */

const VALID_INTERVALS = new Set([15, 60, 240]);
const MAX_STALE_SECONDS = 900; // 15 minutes

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

export function assessMarketSourceQuality(input) {
  const tradingAuthorized = false;

  if (input === null || typeof input !== "object") {
    return {
      state: "invalid input: expected object",
      researchReady: false,
      tradingAuthorized,
    };
  }

  const {
    ageSeconds,
    intervalMinutes,
    source,
    sourceReportedLive,
    sourceTimestampPresent,
  } = input;

  if (!isNonNegativeInteger(ageSeconds)) {
    return {
      state: "invalid ageSeconds: must be non-negative integer",
      researchReady: false,
      tradingAuthorized,
    };
  }

  if (!VALID_INTERVALS.has(intervalMinutes)) {
    return {
      state: "invalid intervalMinutes: expected 15, 60 or 240",
      researchReady: false,
      tradingAuthorized,
    };
  }

  if (source !== "Kraken public OHLC") {
    return {
      state: "unsupported source: expected Kraken public OHLC",
      researchReady: false,
      tradingAuthorized,
    };
  }

  if (sourceTimestampPresent !== true) {
    return {
      state: "missing source timestamp: freshness unverifiable",
      researchReady: false,
      tradingAuthorized,
    };
  }

  if (sourceReportedLive !== true) {
    return {
      state: "source not reported live: research only",
      researchReady: false,
      tradingAuthorized,
    };
  }

  const intervalSeconds = intervalMinutes * 60;
  const staleThreshold = Math.max(MAX_STALE_SECONDS, intervalSeconds * 2);

  if (ageSeconds > staleThreshold) {
    return {
      state: `stale source: age ${ageSeconds}s exceeds ${staleThreshold}s`,
      researchReady: false,
      tradingAuthorized,
    };
  }

  return {
    state: `source-reported fresh: age ${ageSeconds}s within ${staleThreshold}s`,
    researchReady: true,
    tradingAuthorized,
  };
}
