const fs = require('fs');

async function main() {
  const res = await fetch('http://localhost:3005/api/kos/disaggregation?granularity=hourly&date=2026-11-09');
  const d = await res.json();
  const content = `import { DisaggregationResult } from "@/types/alin";\n\nexport const INITIAL_DISAGGREGATION_DATA: DisaggregationResult = ${JSON.stringify(d, null, 2)};\n`;
  fs.writeFileSync('c:/MyProject/TOPS-GARDEN/web-alin-kos/src/lib/initialData.ts', content, 'utf8');
  console.log('Saved initialData.ts with clean UTF-8!');
}
main();

