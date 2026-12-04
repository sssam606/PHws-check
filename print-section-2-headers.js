import fs from 'fs';
import * as XLSX from 'xlsx';

async function run() {
  const sheetId = '1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8';
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const sheet = workbook.Sheets['6.1'];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  const headers0 = rows[0]; // Row 0
  const headers3 = rows[3]; // Row 3
  const s2 = rows[7];       // Student 2
  const s11 = rows[16];     // Student 11

  console.log('=== SECTION 1 & 2 DETAILS (COLUMNS 32 TO 72) ===');
  for (let i = 32; i <= 72; i++) {
    console.log(`Col ${i.toString().padStart(3, ' ')}:`);
    console.log(`  R0 Header: "${headers0[i] || ''}"`);
    console.log(`  R3 Header: "${headers3[i] || ''}"`);
    console.log(`  S2 Val:    "${s2[i] !== undefined ? s2[i] : ''}"`);
    console.log(`  S11 Val:   "${s11[i] !== undefined ? s11[i] : ''}"`);
  }
}

run();
