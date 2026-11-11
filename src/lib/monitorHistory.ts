export interface PowerSample {
  timestamp: number;
  power: number;
}
export function mergePowerSamples(...groups: PowerSample[][]): PowerSample[] {
  const unique = new Map<number, PowerSample>();
  for (const group of groups)
    for (const point of group) {
      if (
        Number.isFinite(point.timestamp) &&
        Number.isFinite(point.power) &&
        point.power >= 0
      )
        unique.set(point.timestamp, point);
    }
  return [...unique.values()]
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-60);
}
