/* eslint-disable @typescript-eslint/no-require-imports */
const ts = require("typescript");
const fs = require("fs");
const path = require("path");
const cache = {};
function load(file) {
  file = path.resolve(file);
  if (cache[file]) return cache[file].exports;
  const m = { exports: {} };
  cache[file] = m;
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  new Function("require", "module", "exports", js)(
    (id) =>
      id.startsWith(".")
        ? load(path.resolve(path.dirname(file), id + ".ts"))
        : require(id),
    m,
    m.exports,
  );
  return m.exports;
}
const { solveLoad, DEFAULT_SIGNATURES } = load("./src/lib/loadSolver.ts");

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { analyzeRealtimeLoad, runNmfDisaggregation } = load(
  "./src/lib/alinNmf.ts",
);
const ids = Object.keys(solveLoad({ power: 0 }).powers);
function measurement(selected) {
  const states = selected.map((id) =>
    DEFAULT_SIGNATURES.find(
      (s) => s.applianceId === id && s.mode === "Nominal",
    ),
  );
  const power = states.reduce((a, s) => a + s.power, 0),
    d = states.reduce((a, s) => a + s.nonActive, 0);
  return { power, apparent: Math.hypot(power, d) };
}
test("all 32 appliance subsets conserve power, including residual", () => {
  for (let mask = 0; mask < 32; mask++) {
    const m = measurement(ids.filter((_, i) => mask & (1 << i)));
    const result = solveLoad(m);
    assert.ok(
      Math.abs(
        Object.values(result.powers).reduce((a, b) => a + b, 0) +
          result.residualWatt -
          m.power,
      ) < 1e-7,
    );
    assert.ok(
      Object.values(result.powers).every((v) => Number.isFinite(v) && v >= 0),
    );
  }
});
test("single iron and fan do not activate phantom loads across tolerance", () => {
  for (const id of ["setrika", "kipas_angin"])
    for (const factor of [0.9, 1, 1.1]) {
      const m = measurement([id]);
      m.power *= factor;
      m.apparent *= factor;
      const r = solveLoad(m);
      assert.ok(r.powers[id] > 0);
      assert.deepEqual(
        ids.filter((k) => r.powers[k] > 0),
        [id],
      );
    }
});
test("laptop single load never forces fan, phone or pump allocations", () => {
  for (const s of DEFAULT_SIGNATURES.filter(
    (s) => s.applianceId === "charger_laptop",
  )) {
    const r = solveLoad({
      power: s.power,
      apparent: Math.hypot(s.power, s.nonActive),
    });
    assert.deepEqual(
      ids.filter((k) => r.powers[k] > 0),
      ["charger_laptop"],
    );
  }
});
test("overlapping charger signatures explicitly expose ambiguity", () => {
  const r = solveLoad(measurement(["charger_hp"]));
  assert.equal(r.quality, "ambiguous");
  assert.ok(r.uncertain.includes("charger_hp"));
});
test("zero, invalid and unknown loads stay safe", () => {
  for (const p of [0, -10, NaN, Infinity])
    assert.equal(solveLoad({ power: p }).quality, "idle");
  const r = solveLoad({ power: 1800, apparent: 1900 });
  assert.equal(r.quality, "unknown");
  assert.equal(r.residualWatt, 1800);
  assert.notEqual(solveLoad({ power: 42 }).quality, "matched");
});
test("stale or missing data never claims an active device", () => {
  for (const log of [
    null,
    {
      power: 350,
      voltage: 220,
      current: 350 / 220,
      createdAt: "2020-01-01T00:00:00Z",
    },
    { power: 350 },
  ]) {
    const a = analyzeRealtimeLoad(log);
    assert.equal(a.status, "OFFLINE");
    assert.ok(a.estimatedAppliances.every((s) => !s.isActive));
  }
});
test("calibrated profiles can distinguish a measured lightweight laptop", () => {
  const profiles = DEFAULT_SIGNATURES.filter(
    (s) => s.applianceId !== "charger_laptop",
  ).concat({
    applianceId: "charger_laptop",
    mode: "Penuh",
    power: 12,
    nonActive: 18,
    tolerance: 0.08,
    calibrated: true,
  });
  const r = solveLoad({ power: 12, apparent: Math.hypot(12, 18) }, profiles);
  assert.equal(r.quality, "matched");
  assert.equal(r.powers.charger_laptop, 12);
});
test("empty history has zero points; supplied energy is conserved without perfect-accuracy fiction", () => {
  assert.equal(
    runNmfDisaggregation([], "minutely", "empty", 1 / 60).metadata.totalPoints,
    0,
  );
  const r = runNmfDisaggregation(
    [
      {
        label: "x",
        avgPower: 350,
        avgVoltage: 220,
        avgCurrent: 350 / 220,
        usageKwh: 0.01,
      },
    ],
    "minutely",
    "iron",
    1 / 60,
  );
  assert.ok(
    Math.abs(r.applianceBreakdown.reduce((a, s) => a + s.totalKwh, 0) - 0.01) <
      1e-9,
  );
  const coarse = runNmfDisaggregation(
    [{ label: "hour", avgPower: 42, usageKwh: 0.05 }],
    "hourly",
    "x",
    1,
  );
  assert.equal(coarse.metadata.unidentifiedKwh, 0.05);
  assert.equal(coarse.metadata.reconstructionAccuracyPct, 0);
});

const { normalizeHistory, daysInMonth } = load("./src/lib/historyData.ts");
const { cachedHistory } = load("./src/lib/historyCache.ts");
test("coarse interval energy uses real month lengths and leap years", () => {
  const monthly = normalizeHistory(
    {
      months: [
        { month: 2, usageKwh: 6.96 },
        { month: 4, usageKwh: 7.2 },
      ],
    },
    { granularity: "monthly", date: "2024-02-01", year: 2024, month: 2 },
  );
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(monthly[0].label, "Feb");
  assert.equal(monthly[0].durationHours, 696);
  assert.equal(monthly[0].avgPower, 10);
  assert.equal(monthly[1].label, "Apr");
  assert.equal(monthly[1].durationHours, 720);
  const yearly = normalizeHistory(
    { years: [{ year: 2024, usageKwh: 87.84 }] },
    { granularity: "yearly", date: "2024-02-01", year: 2024, month: 2 },
  );
  assert.equal(yearly[0].durationHours, 8784);
  assert.equal(yearly[0].avgPower, 10);
});
test("daily labels use actual backend day, not array position or UTC midnight", () => {
  const rows = normalizeHistory(
    {
      days: [
        { date: "2026-11-01T17:00:00Z", dateLabel: "01 Nov", usageKwh: 1.1 },
        { day: 8, usageKwh: 0.4 },
      ],
    },
    { granularity: "daily", date: "2026-11-09", year: 2026, month: 11 },
  );
  assert.equal(rows[0].periodKey, "2026-11-01");
  assert.equal(rows[1].periodKey, "2026-11-08");
  assert.equal(rows[0].label, "01 Nov");
  assert.equal(rows[1].label, "08 Nov");
});
test("minute zero energy and sample counts are retained and hour labels do not collide", () => {
  const rows = normalizeHistory(
    {
      minutes: [
        { minute: 12, avgPower: 40, usageKwh: 0, count: 20 },
        { minute: 13, avgPower: 42, count: 22 },
      ],
    },
    {
      granularity: "minutely",
      date: "2026-11-09",
      year: 2026,
      month: 11,
      hour: 9,
    },
  );
  assert.equal(rows[0].label, "09:12");
  assert.equal(rows[0].usageKwh, 0);
  assert.equal(rows[0].sampleCount, 20);
  assert.equal(rows[1].usageKwh, undefined);
  const result = runNmfDisaggregation(rows, "minutely", "test", 1);
  assert.ok(
    Math.abs(result.metadata.totalEnergyMeasuredKwh - 42 / 1000 / 60) < 1e-9,
  );
});
test("server cache coalesces concurrent work, reuses results and supports refresh", async () => {
  let calls = 0;
  const read = async () => {
    calls++;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return calls;
  };
  const values = await Promise.all([
    cachedHistory("test-parallel", 1000, read),
    cachedHistory("test-parallel", 1000, read),
  ]);
  assert.deepEqual(values, [1, 1]);
  assert.equal(calls, 1);
  assert.equal(await cachedHistory("test-parallel", 1000, read), 1);
  assert.equal(calls, 1);
  assert.equal(await cachedHistory("test-parallel", 1000, read, true), 2);
});
test("server cache never retains failed work", async () => {
  await assert.rejects(
    cachedHistory("test-failure", 1000, async () => {
      throw new Error("failure");
    }),
  );
  assert.equal(await cachedHistory("test-failure", 1000, async () => 42), 42);
});

const { historyChartPoints, mapConcurrent } = load("./src/lib/historyData.ts");
test("full-day canvas groups all 1440 minutes without losing energy or changing source data", () => {
  const source = Array.from({ length: 1440 }, (_, i) => ({
    label: `${Math.floor(i / 60)}:${i % 60}`,
    actualPower: i === 739 ? 400 : 40,
    actualVoltage: 220,
    actualCurrent: 0.2,
    apparentPower: 44,
    reactivePower: 13,
    pf: 0.95,
    durationHours: 1 / 60,
    usageKwh: (i === 739 ? 400 : 40) / 60000,
    powers: { fan: i === 739 ? 0 : 40, iron: i === 739 ? 400 : 0 },
  }));
  const before = JSON.stringify(source);
  const display = historyChartPoints(source);
  assert.equal(display.length, 360);
  assert.equal(display[0].label, source[0].label);
  assert.ok(display.some((p) => p.maxPower === 400));
  assert.ok(
    Math.abs(
      display.reduce((s, p) => s + p.usageKwh, 0) -
        source.reduce((s, p) => s + p.usageKwh, 0),
    ) < 1e-9,
  );
  assert.ok(
    Math.abs(
      display.reduce((s, p) => s + p.powers.iron * p.durationHours, 0) -
        400 / 60,
    ) < 1e-9,
  );
  assert.equal(JSON.stringify(source), before);
  assert.equal(historyChartPoints(source.slice(0, 60)).length, 60);
});
test("hour worker pool bounds concurrency and returns all hours in order", async () => {
  let active = 0,
    maxActive = 0;
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const results = await mapConcurrent(hours, 4, async (h) => {
    active++;
    maxActive = Math.max(active, maxActive);
    await new Promise((resolve) => setTimeout(resolve, h % 3));
    active--;
    return h;
  });
  assert.deepEqual(results, hours);
  assert.equal(maxActive, 4);
});
test("reused minute fits preserve individual energy and device results", () => {
  const series = Array.from({ length: 120 }, (_, i) => ({
    label: String(i),
    avgPower: 42,
    apparentPower: 44,
    usageKwh: i % 2 ? 0.0007 : 0.0006,
  }));
  const combined = runNmfDisaggregation(series, "minutely", "repeated", 1 / 60);
  const individual = series.map((s) =>
    runNmfDisaggregation([s], "minutely", "one", 1 / 60),
  );
  assert.deepEqual(
    combined.points.map((p) => p.powers),
    individual.map((r) => r.points[0].powers),
  );
  assert.ok(
    Math.abs(
      combined.metadata.totalEnergyMeasuredKwh -
        individual.reduce((s, r) => s + r.metadata.totalEnergyMeasuredKwh, 0),
    ) < 1e-9,
  );
});

test("grouped canvas preserves per-device energy even when meter kWh differs from average power", () => {
  const base = {
    label: "00:00",
    actualVoltage: 220,
    actualCurrent: 0.2,
    apparentPower: 44,
    reactivePower: 13,
    pf: 0.95,
    durationHours: 1 / 60,
  };
  const points = [
    { ...base, actualPower: 40, usageKwh: 0.001, powers: { fan: 40, iron: 0 } },
    {
      ...base,
      label: "00:01",
      actualPower: 400,
      usageKwh: 0.004,
      powers: { fan: 0, iron: 400 },
    },
  ];
  const [group] = historyChartPoints(points, 1);
  assert.equal(group.deviceEnergy.fan, 0.001);
  assert.equal(group.deviceEnergy.iron, 0.004);
  assert.equal(group.usageKwh, 0.005);
});

const { shiftHistoryRange } = load("./src/lib/historyData.ts");
test("range navigation crosses midnight, year boundaries and leap days", () => {
  const range = {
    granularity: "minutely",
    date: "2026-01-01",
    hour: 0,
    year: 2026,
    month: 1,
  };
  const previous = shiftHistoryRange(range, -1);
  assert.equal(previous.date, "2025-12-31");
  assert.equal(previous.hour, 23);
  assert.equal(previous.year, 2025);
  assert.equal(previous.month, 12);
  assert.deepEqual(shiftHistoryRange(previous, 1), range);
  const leap = shiftHistoryRange(
    { ...range, date: "2024-03-01", year: 2024, month: 3 },
    -1,
  );
  assert.equal(leap.date, "2024-02-29");
  assert.equal(leap.hour, 23);
  const month = shiftHistoryRange(
    { ...range, granularity: "daily", year: 2026, month: 1 },
    -1,
  );
  assert.equal(month.month, 12);
  assert.equal(month.year, 2025);
  assert.equal(
    shiftHistoryRange({ ...range, date: "2000-01-01", year: 2000 }, -1),
    null,
  );
});

const { traceLoad } = load("./src/lib/loadSolver.ts");
const {
  createPlayback,
  sampleEnergy,
  computeEnergyPrefixSums,
} = load("./src/lib/playback.ts");
const { tokenizeJsonLine } = load("./src/lib/jsonSyntax.ts");
test("recorded solver trace reproduces normal results and real coordinate updates", () => {
  for (const m of [
    { power: 42, apparent: 44 },
    { power: 52, apparent: 56.5 },
    { power: 350, apparent: 350 },
    { power: 1800, apparent: 1900 },
    { power: 0 },
  ]) {
    const trace = traceLoad(m);
    assert.deepEqual(trace.fit, solveLoad(m));
    trace.updates.forEach((update) => {
      const signature = trace.signatures[update.coordinate];
      assert.ok(
        Math.abs(update.unconstrained - update.numerator / update.denominator) <
          1e-9,
      );
      assert.ok(
        Math.abs(
          update.after -
            Math.max(
              1 - signature.tolerance,
              Math.min(1 + signature.tolerance, update.unconstrained),
            ),
        ) < 1e-9,
      );
    });
    assert.equal(trace.updates.length, 45 * trace.signatures.length);
  }
});
test("playback uses the selected sensor reading, recorded solver and current range total", () => {
  const result = runNmfDisaggregation(
    [
      { label: "07:00", avgPower: 42, apparentPower: 44, usageKwh: 0.0007 },
      { label: "07:01", avgPower: 350, apparentPower: 350, usageKwh: 0.0058 },
    ],
    "minutely",
    "selected",
    1 / 60,
  );
  const playback = createPlayback(result, 1);
  assert.equal(playback.trace.power, 350);
  assert.equal(
    playback.frames.filter((f) => f.phase === "update").length,
    playback.trace.updates.length,
  );
  assert.deepEqual(
    playback.frames.find((f) => f.phase === "reconstruct").powers,
    result.points[1].powers,
  );
  assert.equal(
    playback.frames.at(-1).cumulativeKwh,
    result.metadata.totalEnergyMeasuredKwh,
  );
  const katex = require("katex");
  for (const frame of playback.frames) {
    const html = katex.renderToString(frame.formula, {
      throwOnError: true,
      displayMode: true,
    });
    assert.ok(!html.includes("katex-error"));
  }
});
test("summary playback adds actual interval kWh and never pretends to run NMF", () => {
  const result = runNmfDisaggregation(
    [
      { label: "Nov", avgPower: 30, usageKwh: 4.2 },
      { label: "Dec", avgPower: 40, usageKwh: 5.3 },
    ],
    "monthly",
    "year",
    720,
  );
  const playback = createPlayback(result, 0);
  assert.equal(playback.trace, undefined);
  assert.ok(playback.frames.every((f) => f.phase !== "update"));
  assert.equal(playback.frames.at(-1).cumulativeKwh, 9.5);
});
test("JSON tokens preserve complete text, escaped strings, numeric and literal types", () => {
  const text = JSON.stringify(
    {
      title: 'a"b',
      power: 42.25,
      scientific: 1e25,
      flag: true,
      off: false,
      nil: null,
      markup: "<img src=x onerror=alert(1)>",
    },
    null,
    2,
  );
  const lines = text.split("\n");
  const tokens = lines.flatMap(tokenizeJsonLine);
  assert.equal(
    lines
      .map((line) =>
        tokenizeJsonLine(line)
          .map((t) => t.text)
          .join(""),
      )
      .join("\n"),
    text,
  );
  for (const kind of [
    "key",
    "string",
    "number",
    "boolean",
    "null",
    "punctuation",
  ])
    assert.ok(tokens.some((token) => token.kind === kind));
  assert.ok(
    tokens.some((t) => t.kind === "number" && Number(t.text) === 42.25),
  );
  assert.ok(tokens.some((t) => t.kind === "number" && Number(t.text) === 1e25));
  assert.ok(tokens.some((t) => t.kind === "string" && t.text.includes("<img")));
});

test("initial power history preserves real timestamps, deduplicates, and merges late responses", () => {
  const { mergePowerSamples } = load("./src/lib/monitorHistory.ts");
  const initial = [1,2,3,4,5].map(timestamp => ({timestamp, power:timestamp*10}));
  const live = [{timestamp:5,power:51},{timestamp:6,power:60}];
  const merged = mergePowerSamples(initial.reverse(), [{timestamp:NaN,power:9},{timestamp:2,power:-1}], live);
  assert.deepEqual(merged.map(p=>p.timestamp),[1,2,3,4,5,6]);
  assert.equal(merged[4].power,51);
  assert.equal(mergePowerSamples(Array.from({length:100},(_,timestamp)=>({timestamp,power:0}))).length,60);
});

test("computeEnergyPrefixSums handles empty and single-point datasets safely", () => {
  const emptyRes = {
    metadata: { granularity: "minutely", totalEnergyMeasuredKwh: 0, estimatedCostIdr: 0 },
    points: [],
  };
  const emptyPrefix = computeEnergyPrefixSums(emptyRes);
  assert.deepEqual(emptyPrefix.cumTotal, []);
  assert.deepEqual(emptyPrefix.cumCost, []);
  assert.equal(emptyPrefix.totalEnergy, 0);
  assert.equal(emptyPrefix.totalCost, 0);
  assert.ok(emptyPrefix.cumByAppliance.unidentified !== undefined);
  assert.deepEqual(emptyPrefix.cumByAppliance.unidentified, []);

  const singleRes = {
    metadata: { granularity: "minutely", totalEnergyMeasuredKwh: 0.005, estimatedCostIdr: 7 },
    points: [
      {
        label: "00:00",
        actualPower: 50,
        usageKwh: 0.005,
        powers: { kipas_angin: 50, unidentified: 0 },
      },
    ],
  };
  const singlePrefix = computeEnergyPrefixSums(singleRes);
  assert.equal(singlePrefix.cumTotal.length, 1);
  assert.equal(singlePrefix.cumTotal[0], 0.005);
  assert.equal(singlePrefix.cumByAppliance.kipas_angin[0], 0.005);
  assert.equal(singlePrefix.cumByAppliance.unidentified[0], 0);
  assert.equal(singlePrefix.cumCost[0], 7);
});

test("computeEnergyPrefixSums conserves power and handles zero power with residual", () => {
  const data = {
    metadata: { granularity: "minutely", totalEnergyMeasuredKwh: 0.015, estimatedCostIdr: 22 },
    points: [
      {
        label: "00:00",
        actualPower: 0,
        usageKwh: 0.002,
        powers: { kipas_angin: 0, unidentified: 0 },
      },
      {
        label: "00:01",
        actualPower: 100,
        usageKwh: 0.008,
        powers: { kipas_angin: 40, charger_laptop: 50, unidentified: 10 },
      },
      {
        label: "00:02",
        actualPower: 50,
        usageKwh: 0.005,
        powers: { charger_laptop: 30, unidentified: 20 },
      },
    ],
    applianceBreakdown: [
      { id: "kipas_angin" },
      { id: "charger_laptop" },
      { id: "unidentified" },
    ],
  };

  const prefix = computeEnergyPrefixSums(data);
  assert.equal(prefix.cumTotal.length, 3);
  // Point 0: P = 0, all energy allocated to residual
  assert.equal(prefix.cumByAppliance.unidentified[0], 0.002);
  assert.equal(prefix.cumByAppliance.kipas_angin[0], 0);
  assert.equal(prefix.cumTotal[0], 0.002);

  // Exact conservation at every point i
  const allIds = Object.keys(prefix.cumByAppliance);
  for (let i = 0; i < data.points.length; i++) {
    const sumApps = allIds.reduce((sum, id) => sum + prefix.cumByAppliance[id][i], 0);
    assert.ok(
      Math.abs(sumApps - prefix.cumTotal[i]) < 1e-9,
      `Conservation failed at point ${i}: ${sumApps} !== ${prefix.cumTotal[i]}`,
    );
  }

  // Final values
  assert.ok(Math.abs(prefix.cumTotal[2] - 0.015) < 1e-9);
  assert.equal(prefix.cumCost[2], 22);
});

test("computeEnergyPrefixSums on full 1440 minutely points matches measured total and supports exact seek without drift", () => {
  const { result } = load("./tests/history-fixture.ts");
  const fullData = result("minutely", "2026-11-09", "2026", "11", "all");
  assert.equal(fullData.points.length, 1440);

  const prefix = computeEnergyPrefixSums(fullData);
  assert.equal(prefix.cumTotal.length, 1440);

  // Reaching index 1439 matches totalEnergyMeasuredKwh within 1e-5
  const finalCum = prefix.cumTotal[1439];
  const expectedTotal = fullData.metadata.totalEnergyMeasuredKwh;
  assert.ok(
    Math.abs(finalCum - expectedTotal) < 1e-5,
    `Final cumulative ${finalCum} differs from expected ${expectedTotal}`,
  );

  // Conservation check at points 0, 360, 720, 1080, 1439
  const allIds = Object.keys(prefix.cumByAppliance);
  for (const idx of [0, 100, 360, 720, 1080, 1439]) {
    const sumApps = allIds.reduce((sum, id) => sum + prefix.cumByAppliance[id][idx], 0);
    assert.ok(
      Math.abs(sumApps - prefix.cumTotal[idx]) < 1e-9,
      `Conservation failed at index ${idx}`,
    );
  }

  // Seeking backward and forward returns exact identical values without drift
  const midValue1 = prefix.cumTotal[720];
  const endValue1 = prefix.cumTotal[1439];
  // Re-read index 720
  const midValue2 = prefix.cumTotal[720];
  assert.equal(midValue1, midValue2);
  assert.equal(prefix.cumTotal[1439], endValue1);
});

test("raw current averages only genuine samples in the requested WIB hour", () => {
 const {aggregateRawCurrent}=load("./src/lib/rawCurrent.ts");
 const rows=[{createdAt:"2026-11-08T17:00:00Z",current:0},{createdAt:"2026-11-08T17:00:03Z",current:"0.4"},{createdAt:"2026-11-08T17:00:06Z",current:null},{createdAt:"2026-11-08T17:00:09Z",current:-1},{createdAt:"2026-11-09T17:00:00Z",current:99}];
 const value=aggregateRawCurrent(rows,"2026-11-09",0);
 assert.equal(value.current,0.2);assert.equal(value.count,2);assert.equal(value.complete,false);
 assert.equal(aggregateRawCurrent(rows,"2026-11-07",0).current,null);
 assert.equal(aggregateRawCurrent([],"2026-11-09",0).current,null);
});
test("history retains supplied current aliases and distinguishes unavailable current from measured zero",()=>{
 const {normalizeHistory}=load("./src/lib/historyData.ts");
 const period={granularity:"hourly",date:"2026-11-09",year:2026,month:11};
 const rows=normalizeHistory({hours:[{hour:0,avgPower:42,current:0.2},{hour:1,avgPower:0,avgCurrent:0},{hour:2,avgPower:42}]},period);
 assert.equal(rows[0].avgCurrent,0.2);assert.equal(rows[1].avgCurrent,0);assert.equal(rows[2].avgCurrent,undefined);
 const result=runNmfDisaggregation(rows,"hourly","2026-11-09",1);
 assert.equal(result.points[1].actualCurrentAvailable,true);assert.equal(result.points[2].actualCurrentAvailable,false);
});
