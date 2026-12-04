import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  // Let's print out the first 15 lines but only columns 0 to 10
  console.log('Columns 0 to 10 for first 15 rows:');
  for (let r = 0; r < 20; r++) {
    if (lines[r]) {
      const rowSlice = lines[r].slice(0, 11).map((val, idx) => `[C${idx}]: ${val || '-'}`);
      console.log(`Row ${r}:`, rowSlice.join(' | '));
    }
  }
}

run();
