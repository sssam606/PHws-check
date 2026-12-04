import fs from 'fs';

async function run() {
  const url = "https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/gviz/tq?tqx=out:csv&sheet=6.1";
  const res = await fetch(url);
  const text = await res.text();
  const lines = text.split('\n').map(l => {
    return l.split('","').map(c => c.replace(/^"|"$/g, '').trim());
  });

  console.log('Math analysis of columns 5 to 9:');
  for (let r = 6; r < lines.length; r++) {
    const row = lines[r];
    if (row[0] && !isNaN(row[0])) {
      // Check if any column 5-9 has a value
      const hasData = [row[5], row[6], row[7], row[8], row[9]].some(x => x && x !== '0');
      if (hasData) {
        console.log(`Student [${row[0]}] ${row[2]}${row[3]} ${row[4]}:`);
        console.log(`  Col 5 (Added pts?):   "${row[5]}"`);
        console.log(`  Col 6 (Deducted pts?): "${row[6]}"`);
        console.log(`  Col 7 (Infraction code?): "${row[7]}"`);
        console.log(`  Col 8 (Other pts?):   "${row[8]}"`);
        console.log(`  Col 9 (Remaining score?): "${row[9]}"`);
        console.log(`  Col 10 (Note): "${row[10] || '-'}"`);
        
        // Let's print some other columns to see where the actual infractions are logged
        // e.g. let's see if we can find any other non-empty columns between 50 and 110
        const otherNonEmpties = [];
        for (let c = 11; c < row.length; c++) {
          if (row[c] && row[c] !== '0') {
            otherNonEmpties.push(`Col ${c}: "${row[c]}"`);
          }
        }
        console.log(`  Other columns with data: ${otherNonEmpties.join(' | ')}`);
      }
    }
  }
}

run();
