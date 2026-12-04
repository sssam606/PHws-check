import fs from 'fs';
import * as XLSX from 'xlsx';

async function test() {
  const sheetId = '1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8';
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
  
  console.log('Downloading spreadsheet as XLSX...');
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  console.log('Downloaded workbook size:', buffer.byteLength, 'bytes');
  
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  console.log('Sheet Names in workbook:', workbook.SheetNames);
  
  // Let's print out the first sheet's dimensions and first row
  const firstSheetName = workbook.SheetNames.find(name => name.includes('6.1'));
  if (firstSheetName) {
    console.log(`Found sheet: "${firstSheetName}"`);
    const sheet = workbook.Sheets[firstSheetName];
    // Convert to JSON
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    console.log('Total rows parsed:', rows.length);
    console.log('Row 1 (metadata):', rows[1]);
    console.log('Row 2 (advisors):', rows[2]);
    console.log('Row 3 (headers):', rows[3]);
    console.log('Row 7 (student 1):', rows[6]);
    console.log('Row 8 (student 2):', rows[7]);
  } else {
    console.log('6.1 sheet not found in SheetNames.');
  }
}

test();
