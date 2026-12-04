import fs from 'fs';

const tests = [
  { grade: 3, url: "https://docs.google.com/spreadsheets/d/1rYQ3OMVhDU_Bz9nFrBFkpPS9CmFkHS9bXjAQC6RBWGE/gviz/tq?tqx=out:csv&sheet=3.1" },
  { grade: 1, url: "https://docs.google.com/spreadsheets/d/1ZxF3e_bi0rhH5nDn8dHy1p89RXTP51Inndmic4MXIDo/gviz/tq?tqx=out:csv&sheet=1.1" }
];

async function run() {
  for (const t of tests) {
    console.log(`\n=== Testing Grade ${t.grade} ===`);
    const res = await fetch(t.url);
    const text = await res.text();
    const lines = text.split('\n').map(l => {
      return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
    });
    
    // Find first few rows with student data (usually row 6 onwards)
    let count = 0;
    for (let r = 6; r < lines.length; r++) {
      const row = lines[r];
      if (row[0] && !isNaN(row[0])) {
        console.log(`Row ${r}: ID="${row[1]}" Name="${row[2]}${row[3]} ${row[4]}" Col5="${row[5]}" Col6="${row[6]}"`);
        count++;
        if (count >= 5) break;
      }
    }
  }
}

run();
