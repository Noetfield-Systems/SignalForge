const VALID_INTERVALS = new Set([15, 60, 240]);
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

/**
 * Assess the quality of a source-reported market data feed.
 *
 * Pure, deterministic domain logic. This never verifies data independently
 * and never authorizes trading. It only classifies the reported freshness and
 * completeness of a single source-reported OHLC observation.
 *
 * @param {object} input
 * @param {number} input.ageSeconds integer seconds since the source timestamp
 * @param {number} input.intervalMinutes one of 15, 60, 240
 * @param {string} input.source human-readable source label
 * @param {boolean} input.sourceReportedLive
 * @param {boolean} input.sourceTimestampPresent
 * @returns {{state: string, researchReady: boolean, tradingAuthorized: false}}
 */
export function assessMarketSourceQuality(input) {
  const tradingAuthorized = false;

  if (input === null || typeof input !== "object") {
    return { state: "invalid input: not an object", researchReady: false, tradingAuthorized };
  }

  const { ageSeconds, intervalMinutes, source, sourceReportedLive, sourceTimestampPresent } = input;

  if (typeof source !== "string" || source.trim() === "") {
    return { state: "invalid input: missing source label", researchReady: false, tradingAuthorized };
  }

  if (!VALID_INTERVALS.has(intervalMinutes)) {
    return { state: "invalid input: unsupported interval", researchReady: false, tradingAuthorized };
  }

  if (!isNonNegativeInteger(ageSeconds)) {
    return { state: "invalid input: ageSeconds must be a non-negative integer", researchReady: false, tradingAuthorized };
  }

  if (sourceTimestampPresent !== true) {
    return { state: "source timestamp missing; cannot assess freshness", researchReady: false, tradingAuthorized };
  }

  if (sourceReportedLive !== true) {
    return { state: "source not reported live; research only", researchReady: false, tradingAuthorized };
  }

  if (ageSeconds > MAX_AGE_SECONDS) {
    return { state: "stale: age exceeds 7 days", researchReady: false, tradingAuthorized };
  }

  const intervalSeconds = intervalMinutes * 60;
  const freshnessLimit = intervalSeconds * 3;

  if (ageSeconds > freshnessLimit) {
    return { state: "stale for interval; research only", researchReady: false, tradingAuthorized };
  }

  return { state: "fresh source-reported data; research ready", researchReady: true, tradingAuthorized };
}
