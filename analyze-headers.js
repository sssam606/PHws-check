import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    // simple CSV split (handles quotes roughly)
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('Total rows:', lines.length);
  for (let i = 0; i < Math.min(15, lines.length); i++) {
    const cols = lines[i];
    const nonEmpties = cols
      .map((c, idx) => c ? `[Col ${idx}]: "${c}"` : null)
      .filter(Boolean);
    console.log(`Row ${i}:`, nonEmpties.slice(0, 8).join(' | '));
  }
}

run();
