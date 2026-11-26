export function aggregateRawCurrent(raw: unknown, date: string, hour: number) {
  if (!Array.isArray(raw)) throw new Error("Format log tidak valid");
  const start = Date.parse(
    `${date}T${String(hour).padStart(2, "0")}:00:00+07:00`,
  );
  let sum = 0,
    count = 0,
    outside = 0;
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const timestamp = Date.parse(row.createdAt);
    if (
      !Number.isFinite(timestamp) ||
      timestamp < start ||
      timestamp >= start + 3600000
    ) {
      outside++;
      continue;
    }
    if (
      row.current != null &&
      Number.isFinite(Number(row.current)) &&
      Number(row.current) >= 0
    ) {
      sum += Number(row.current);
      count++;
    }
  }
  // Do not claim a complete average if upstream ignored the filter or hit its row limit.
  const complete = outside === 0 && raw.length < 10000;
  return { current: count ? sum / count : null, count, complete };
}

/**
 * Computes exact sample-count-weighted average current for an hour from
 * a backend `minutely-usage` response (`{ minutes: [{ avgCurrent, count }] }`).
 */
export function aggregateMinutelyCurrent(payload: unknown) {
  const envelope =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const minutes = Array.isArray(payload)
    ? payload
    : Array.isArray(envelope.minutes)
      ? envelope.minutes
      : [];

  let weightedSum = 0;
  let totalWeight = 0;
  let totalSamples = 0;
  let validMinutes = 0;

  for (const item of minutes) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const rawCurrent = row.avgCurrent ?? row.current ?? row.averageCurrent;
    if (rawCurrent == null) continue;
    const currentVal = Number(rawCurrent);
    if (!Number.isFinite(currentVal) || currentVal < 0) continue;

    const hasCount = row.count != null && Number.isFinite(Number(row.count));
    const sampleCount = hasCount ? Number(row.count) : 1;
    // Skip zero-sample placeholder minutes so they never distort the average.
    if (hasCount && sampleCount <= 0) continue;

    weightedSum += currentVal * sampleCount;
    totalWeight += sampleCount;
    totalSamples += sampleCount;
    validMinutes += 1;
  }

  return {
    current: totalWeight > 0 ? weightedSum / totalWeight : null,
    count: totalSamples,
    minuteCount: validMinutes,
    complete: validMinutes > 0,
  };
}
