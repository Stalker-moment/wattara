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
