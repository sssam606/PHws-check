import fs from 'fs';
import * as XLSX from 'xlsx';

async function run() {
  const sheetId = '1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8';
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const sheet = workbook.Sheets['data'];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  console.log('=== DATA TAB STRUCTURE ===');
  for (let i = 0; i < Math.min(25, rows.length); i++) {
    console.log(`Row ${i}:`, rows[i]);
  }
}

run();
