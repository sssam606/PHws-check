import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  // Let's print out the column index and the value for row 3 (headers) and row 7 (student 2)
  console.log('Row 3 headers and Row 7 student values comparison:');
  const studentCols = lines[7];
  
  // We can search for where the headers are or print columns from 0 to 110
  for (let idx = 0; idx < studentCols.length; idx++) {
    const val = studentCols[idx];
    if (val !== '' && val !== undefined) {
      // Find header from row 3 or other rows
      let headerText = '';
      for (let r = 0; r < 6; r++) {
        if (lines[r][idx]) {
          headerText += ` [R${r}]: ${lines[r][idx]}`;
        }
      }
      console.log(`Col ${idx}: StudentVal = "${val}" | Headers: ${headerText}`);
    }
  }
}

run();
