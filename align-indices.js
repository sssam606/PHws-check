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

  const headers = rows[3]; // Row 3 headers
  const s2 = rows[7];     // Student 2 (นายปฏิธาร พุ่มด้วง)
  const s11 = rows[16];   // Student 11 (นายสวัสดิวัฒน์ พวงแก้ว)

  console.log('=== EXACT COLUMN INDEX ALIGNMENT ===');
  const maxLen = Math.max(headers.length, s2.length, s11.length);
  for (let i = 0; i < 20; i++) {
    console.log(`Col ${i.toString().padStart(2, ' ')}:`);
    console.log(`  Header: "${headers[i] || ''}"`);
    console.log(`  S2:     "${s2[i] !== undefined ? s2[i] : ''}"`);
    console.log(`  S11:    "${s11[i] !== undefined ? s11[i] : ''}"`);
  }
}

run();
