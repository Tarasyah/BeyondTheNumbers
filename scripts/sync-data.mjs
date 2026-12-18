import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const API_URLS = {
  gazaDaily: 'https://data.techforpalestine.org/api/v2/casualties_daily.min.json',
  westBankDaily: 'https://data.techforpalestine.org/api/v2/west_bank_daily.min.json',
  lebanonDaily: 'https://data.techforpalestine.org/api/v3/lebanon_casualties_daily.min.json',
  infrastructure: 'https://data.techforpalestine.org/api/v3/infrastructure-damaged.min.json',
  pressKilled: 'https://data.techforpalestine.org/api/v2/press_killed_in_gaza.min.json',
  killedInGaza: 'https://data.techforpalestine.org/api/v3/killed-in-gaza.min.json',
  summary: 'https://data.techforpalestine.org/api/v3/summary.min.json',
};

const INSERT_BATCH_SIZE = 1000;

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function clearTable(supabase, tableName, pkColumn) {
  const { error: rpcError } = await supabase.rpc('clear_dataset_table', {
    target_table: tableName,
  });

  if (!rpcError) return;

  // Fallback if clear_dataset_table RPC is not available
  let deleteQuery = supabase.from(tableName).delete();
  if (pkColumn === 'date') {
    deleteQuery = deleteQuery.gte('date', '1900-01-01');
  } else if (pkColumn === 'id') {
    deleteQuery = deleteQuery.gte('id', 0);
  } else {
    deleteQuery = deleteQuery.neq(pkColumn, '__never__');
  }

  const { error: deleteError } = await deleteQuery;
  if (deleteError) {
    throw new Error(
      `Failed clearing ${tableName} (RPC: ${rpcError.message}; Delete: ${deleteError.message})`
    );
  }
}

async function replaceTableRows(supabase, tableName, pkColumn, rows) {
  await clearTable(supabase, tableName, pkColumn);

  for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
    const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
    const { error } = await supabase.from(tableName).insert(batch);
    if (error) {
      throw new Error(`Failed inserting into ${tableName} at batch ${i}: ${error.message}`);
    }
    if (rows.length > INSERT_BATCH_SIZE && ((i / INSERT_BATCH_SIZE) + 1) % 10 === 0) {
      console.log(`  ... ${tableName}: ${Math.min(i + INSERT_BATCH_SIZE, rows.length)} / ${rows.length}`);
    }
  }

  console.log(`[OK] ${tableName}: replaced with ${rows.length} rows.`);
}

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !secretKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in environment / .env.local');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`Syncing latest Tech For Palestine datasets to ${supabaseUrl} ...`);

  // Verify schema & permissions before fetching/replacing
  const { error: probeError } = await supabase
    .from('dataset_summary')
    .select('id')
    .limit(1);
  if (probeError) {
    if (probeError.code === '42501') {
      console.error(
        `Permission error on database tables (${probeError.message}).\n` +
        'Please run the GRANT statements at the bottom of supabase/migrations/20261218000000_init_new_supabase.sql in the Supabase SQL Editor.'
      );
    } else {
      console.error(
        `Database tables are not ready yet (${probeError.message}).\n` +
        'Please run supabase/migrations/20261218000000_init_new_supabase.sql in the Supabase SQL Editor first.'
      );
    }
    process.exit(1);
  }

  // 1. Gaza Daily
  const gazaRaw = await fetchJson(API_URLS.gazaDaily);
  const gazaMappedKeys = new Set([
    'report_date', 'report_source', 'report_period', 'killed', 'injured',
    'killed_cum', 'injured_cum', 'killed_children_cum', 'killed_women_cum',
    'ext_killed', 'ext_injured', 'ext_killed_cum', 'ext_injured_cum',
    'ext_killed_children_cum', 'ext_killed_women_cum', 'child_famine_cum',
    'famine_cum', 'aid_seeker_killed_cum', 'aid_seeker_injured_cum',
    'massacres_cum', 'ext_massacres_cum', 'civdef_killed_cum',
    'ext_civdef_killed_cum', 'med_killed_cum', 'ext_med_killed_cum',
    'press_killed_cum', 'ext_press_killed_cum', 'flash_source',
  ]);
  const gazaRows = gazaRaw.map((d) => {
    const extra_data = {};
    for (const key of Object.keys(d)) {
      if (!gazaMappedKeys.has(key)) extra_data[key] = d[key];
    }
    return {
      date: d.report_date,
      report_source: d.report_source ?? null,
      report_period: d.report_period ?? null,
      killed: d.killed ?? d.ext_killed ?? null,
      injured: d.injured ?? d.ext_injured ?? null,
      killed_cum: d.killed_cum ?? d.ext_killed_cum ?? null,
      injured_cum: d.injured_cum ?? d.ext_injured_cum ?? null,
      killed_children_cum: d.killed_children_cum ?? d.ext_killed_children_cum ?? null,
      killed_women_cum: d.killed_women_cum ?? d.ext_killed_women_cum ?? null,
      child_famine_cum: d.child_famine_cum ?? null,
      famine_cum: d.famine_cum ?? null,
      aid_seeker_killed_cum: d.aid_seeker_killed_cum ?? null,
      aid_seeker_injured_cum: d.aid_seeker_injured_cum ?? null,
      massacres_cum: d.massacres_cum ?? d.ext_massacres_cum ?? null,
      civdef_killed_cum: d.civdef_killed_cum ?? d.ext_civdef_killed_cum ?? null,
      med_killed_cum: d.med_killed_cum ?? d.ext_med_killed_cum ?? null,
      press_killed_cum: d.press_killed_cum ?? d.ext_press_killed_cum ?? null,
      flash_source: d.flash_source ?? null,
      extra_data,
    };
  });
  await replaceTableRows(supabase, 'gaza_daily_casualties', 'date', gazaRows);

  // 2. West Bank Daily
  const wbRaw = await fetchJson(API_URLS.westBankDaily);
  const wbRows = wbRaw.map((d) => ({
    date: d.report_date,
    killed_cum: d.killed_cum ?? d.verified?.killed_cum ?? null,
    injured_cum: d.injured_cum ?? d.verified?.injured_cum ?? null,
    killed_children_cum: d.killed_children_cum ?? d.verified?.killed_children_cum ?? null,
    injured_children_cum: d.injured_children_cum ?? d.verified?.injured_children_cum ?? null,
    verified_killed_cum: d.verified?.killed_cum ?? null,
    verified_injured_cum: d.verified?.injured_cum ?? null,
    verified_killed_children_cum: d.verified?.killed_children_cum ?? null,
    verified_injured_children_cum: d.verified?.injured_children_cum ?? null,
    settler_attacks_cum: d.settler_attacks_cum ?? null,
    displaced_households_cum: d.displaced_households_cum ?? null,
    displaced_persons_cum: d.displaced_persons_cum ?? null,
    displaced_children_cum: d.displaced_children_cum ?? null,
    flash_source: d.flash_source ?? null,
  }));
  await replaceTableRows(supabase, 'west_bank_daily_casualties', 'date', wbRows);

  // 3. Lebanon Daily
  const lebanonRaw = await fetchJson(API_URLS.lebanonDaily);
  const lebanonRows = lebanonRaw.map((d) => ({
    date: d.report_date,
    report_source: d.report_source ?? null,
    report_period: d.report_period ?? null,
    phase: d.phase ?? null,
    killed: d.killed ?? null,
    injured: d.injured ?? null,
    killed_cum: d.killed_cum ?? null,
    injured_cum: d.injured_cum ?? null,
    killed_cum_reported: d.killed_cum_reported ?? null,
    injured_cum_reported: d.injured_cum_reported ?? null,
  }));
  await replaceTableRows(supabase, 'lebanon_daily_casualties', 'date', lebanonRows);

  // 4. Infrastructure Damaged
  const infraRaw = await fetchJson(API_URLS.infrastructure);
  const infraMappedKeys = new Set([
    'report_date', 'residential', 'civic_buildings', 'educational_buildings', 'places_of_worship',
  ]);
  const infraRows = infraRaw.map((d) => {
    const extra_data = {};
    for (const key of Object.keys(d)) {
      if (!infraMappedKeys.has(key)) extra_data[key] = d[key];
    }
    return {
      date: d.report_date,
      residential_units_destroyed: d.residential?.ext_destroyed ?? d.residential?.destroyed ?? null,
      government_buildings_destroyed: d.civic_buildings?.ext_destroyed ?? d.civic_buildings?.destroyed ?? null,
      educational_buildings_destroyed: d.educational_buildings?.ext_destroyed ?? d.educational_buildings?.destroyed ?? null,
      educational_buildings_damaged: d.educational_buildings?.ext_damaged ?? d.educational_buildings?.damaged ?? null,
      mosques_destroyed: d.places_of_worship?.ext_mosques_destroyed ?? d.places_of_worship?.mosques_destroyed ?? null,
      mosques_damaged: d.places_of_worship?.ext_mosques_damaged ?? d.places_of_worship?.mosques_damaged ?? null,
      churches_destroyed: d.places_of_worship?.ext_churches_destroyed ?? d.places_of_worship?.churches_destroyed ?? null,
      extra_data,
    };
  });
  await replaceTableRows(supabase, 'infrastructure_damaged', 'date', infraRows);

  // 5. Press Killed
  const pressRaw = await fetchJson(API_URLS.pressKilled);
  const pressRows = pressRaw.map((d) => ({
    name: d.name ?? null,
    name_en: d.name_en,
    notes: d.notes ?? null,
  }));
  await replaceTableRows(supabase, 'press_killed', 'id', pressRows);

  // 6. Summary
  const summaryRaw = await fetchJson(API_URLS.summary);
  await replaceTableRows(supabase, 'dataset_summary', 'id', [
    {
      id: 'latest',
      gaza: summaryRaw.gaza ?? {},
      west_bank: summaryRaw.west_bank ?? {},
      lebanon: summaryRaw.lebanon ?? {},
      known_killed_in_gaza: summaryRaw.known_killed_in_gaza ?? {},
      known_press_killed_in_gaza: summaryRaw.known_press_killed_in_gaza ?? {},
      raw_data: summaryRaw,
      updated_at: new Date().toISOString(),
    },
  ]);

  // 7. Martyrs (Killed in Gaza v3)
  const martyrsRaw = await fetchJson(API_URLS.killedInGaza);
  if (!Array.isArray(martyrsRaw) || martyrsRaw.length < 2) {
    throw new Error('killed-in-gaza.min.json returned empty or invalid payload.');
  }
  const header = martyrsRaw[0].map(String);
  const idxId = header.indexOf('id');
  const idxEnName = header.indexOf('en_name');
  const idxArName = header.indexOf('ar_name');
  const idxAge = header.indexOf('age');
  const idxDob = header.indexOf('dob');
  const idxSex = header.indexOf('sex');
  const idxUpdate = header.indexOf('update');

  const martyrRows = [];
  for (let i = 1; i < martyrsRaw.length; i++) {
    const item = martyrsRaw[i];
    const idNum = Number(item[idxId]);
    if (!Number.isFinite(idNum)) continue;
    const ageVal = item[idxAge];
    const dobVal = item[idxDob];
    const updateVal = idxUpdate >= 0 ? item[idxUpdate] : null;
    martyrRows.push({
      id: idNum,
      en_name: item[idxEnName] ?? null,
      name: item[idxArName] ?? null,
      age: ageVal === null || ageVal === '' || ageVal === undefined ? null : Number(ageVal),
      dob: dobVal === null || dobVal === '' || dobVal === undefined ? null : String(dobVal),
      sex: item[idxSex] ?? null,
      update_num: updateVal === null || updateVal === '' || updateVal === undefined ? null : Number(updateVal),
    });
  }
  await replaceTableRows(supabase, 'martyrs', 'id', martyrRows);

  console.log('\nAll 7 datasets synced and replaced successfully!');
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
