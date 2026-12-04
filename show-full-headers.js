import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('Searching columns 5 to 10 in all rows for non-numeric/header text:');
  for (let r = 0; r < lines.length; r++) {
    const row = lines[r];
    for (let c = 5; c <= 10; c++) {
      const val = row[c];
      if (val && isNaN(val.replace(/\s+/g, ''))) {
        console.log(`Row ${r}, Col ${c}: "${val}"`);
      }
    }
  }
}

run();
