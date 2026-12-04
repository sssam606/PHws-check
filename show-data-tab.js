import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=data";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('Total rows in "data" tab:', lines.length);
  for (let i = 0; i < Math.min(20, lines.length); i++) {
    const rowSlice = lines[i].slice(0, 10).map((val, idx) => `[C${idx}]: ${val || '-'}`);
    console.log(`Row ${i}:`, rowSlice.join(' | '));
  }
}

run();
