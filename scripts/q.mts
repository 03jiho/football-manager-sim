import { DuckDBInstance } from '@duckdb/node-api';
const i = await DuckDBInstance.create('data/raw/transfermarkt-datasets.duckdb', { access_mode: 'READ_ONLY' });
const c = await i.connect();
for (const q of process.argv.slice(2)) {
  const r = await c.runAndReadAll(q);
  console.log('\n> ' + q.slice(0, 110));
  for (const x of r.getRowObjects()) console.log(JSON.stringify(x, (_k, v) => typeof v === 'bigint' ? Number(v) : v && typeof v === 'object' && 'days' in v ? new Date(v.days * 864e5).toISOString().slice(0, 10) : v));
}
