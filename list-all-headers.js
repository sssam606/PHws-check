import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('List of all columns and their headers:');
  const maxCols = Math.max(...lines.map(l => l.length));
  
  for (let idx = 0; idx < 112; idx++) {
    let header = '';
    for (let r = 0; r <= 5; r++) {
      if (lines[r] && lines[r][idx]) {
        header += `[R${r}]: ${lines[r][idx]} | `;
      }
    }
    if (header) {
      console.log(`Col ${idx}: ${header.slice(0, -3)}`);
    } else {
      console.log(`Col ${idx}: (empty headers)`);
    }
  }
}

run();
