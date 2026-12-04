import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:json&sheet=6.1";
  const res = await fetch(url);
  let text = await res.text();
  
  // Extract JSON from the google.visualization.Query.setResponse(JSON_HERE) wrapper
  const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*?)\);/);
  if (!match) {
    console.error('Could not extract JSON from response');
    return;
  }
  const cleanJson = match[1];
  const data = JSON.parse(cleanJson);
  console.log('Columns in gviz JSON:');
  if (data.table && data.table.cols) {
    data.table.cols.forEach((col, idx) => {
      if (col.label) {
        console.log(`Col ${idx} (${col.id}): "${col.label}"`);
      }
    });
  } else {
    console.log('No cols metadata found in table.');
  }

  fs.writeFileSync('gviz_6.1.json', JSON.stringify(data, null, 2));
  console.log('Saved gviz JSON to gviz_6.1.json');
}

run();
