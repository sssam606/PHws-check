import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  const row = lines[7]; // Student 2
  console.log(`=== Columns for ${row[3]} ${row[4]} ===`);
  for (let idx = 0; idx < row.length; idx++) {
    const val = row[idx];
    if (val !== '' && val !== undefined) {
      let headers = [];
      for (let r = 0; r <= 5; r++) {
        if (lines[r] && lines[r][idx]) {
          headers.push(`R${r}:${lines[r][idx]}`);
        }
      }
      console.log(`Col ${idx.toString().padStart(3, ' ')}: "${val}" \t| ${headers.join(' | ')}`);
    }
  }
}

run();
