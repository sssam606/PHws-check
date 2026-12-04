import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  const students = [7, 16]; // Student 2 and Student 11 in lines
  
  for (const rIdx of students) {
    const row = lines[rIdx];
    console.log(`\n==========================================`);
    console.log(`Student: ${row[2]}${row[3]} ${row[4]} (Row ${rIdx})`);
    console.log(`==========================================`);
    
    for (let cIdx = 11; cIdx < row.length; cIdx++) {
      const val = row[cIdx];
      if (val && val !== '0' && val !== '') {
        // Build header hierarchy
        const headers = [];
        for (let r = 0; r <= 5; r++) {
          if (lines[r] && lines[r][cIdx]) {
            headers.push(`R${r}: ${lines[r][cIdx]}`);
          }
        }
        console.log(`Col ${cIdx.toString().padStart(3, ' ')}: "${val}" \t| ${headers.join(' -> ')}`);
      }
    }
  }
}

run();
