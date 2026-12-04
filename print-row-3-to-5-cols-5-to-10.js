import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('Row 0 to 5, columns 0 to 12 details:');
  for (let r = 0; r <= 5; r++) {
    const cols = lines[r];
    console.log(`Row ${r}:`);
    for (let c = 0; c <= 12; c++) {
      console.log(`  Col ${c}: "${cols[c] || ''}"`);
    }
  }
}

run();
