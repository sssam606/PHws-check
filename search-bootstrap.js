import fs from 'fs';

try {
  const content = fs.readFileSync('bootstrap.json', 'utf8');
  console.log('bootstrap.json length:', content.length);
  
  // Let's search for sheet IDs or names in the raw text
  // Often sheet tab titles appear in quotes like "Sheet1", "หน้าแรก", "ม.1", etc.
  const regex = /"([^"]+)"\s*,\s*(\d+)\s*,\s*(true|false)\s*,\s*\[/g;
  let match;
  console.log('Checking pattern 1:');
  while ((match = regex.exec(content)) !== null) {
    console.log(`Matched: ${match[1]} (id: ${match[2]})`);
  }

  // Let's also do a general search for things like "ม.1" or "ม.2" or "ม.3" or "รายชื่อ" or "คะแนน"
  const terms = ['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6', 'คะแนน', 'ประพฤติ', 'ห้อง', 'ชั้น'];
  for (const term of terms) {
    const idx = content.indexOf(term);
    if (idx !== -1) {
      console.log(`Found term "${term}" at index ${idx}. Context: ${content.substring(idx - 20, idx + 40)}`);
    }
  }

} catch (err) {
  console.error(err);
}
