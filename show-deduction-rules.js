import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=%E0%B8%A3%E0%B8%B2%E0%B8%A2%E0%B8%A5%E0%B8%B0%E0%B9%80%E0%B8%AD%E0%B8%B5%E0%B8%A2%E0%B8%94%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%60%E0%B8%AB%E0%B8%B1%E0%B8%81%E0%B8%82%E0%B8%B0%E0%B9%81%E0%B8%99%E0%B8%99";
  // Wait, let's use the URL-encoded sheet name "รายละเอียดการหักคะแนน"
  const sheetName = encodeURIComponent("รายละเอียดการหักคะแนน");
  const fullUrl = `https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=${sheetName}`;
  const res = await fetch(fullUrl);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('Total rows in rules tab:', lines.length);
  for (let i = 0; i < Math.min(40, lines.length); i++) {
    const rowSlice = lines[i].slice(0, 8).map((val, idx) => `[C${idx}]: ${val || '-'}`);
    console.log(`Row ${i}:`, rowSlice.join(' | '));
  }
}

run();
