import fs from 'fs';

try {
  const content = fs.readFileSync('bootstrap.json', 'utf8');
  // Clean up or match parts
  const data = JSON.parse(content);
  // bootstrapData usually has .changes, .model, etc.
  // let's look for sheet tabs inside
  console.log('Keys of bootstrapData:', Object.keys(data));
  if (data.changes && data.changes.specs) {
    console.log('Specs found, listing sheets:');
    for (const spec of data.changes.specs) {
      if (spec.title) {
        console.log(`- Tab Title: "${spec.title}", SheetId: ${spec.sheetId}`);
      }
    }
  } else if (data.schema) {
    console.log('Schema keys:', Object.keys(data.schema));
  } else {
    // Let's search for sheetId or titles in a generic way
    const str = JSON.stringify(data);
    const titleRegex = /"title"\s*:\s*"([^"]+)"\s*,\s*"sheetId"\s*:\s*(\d+)/g;
    let match;
    console.log('Generic search for sheetId and titles:');
    while ((match = titleRegex.exec(str)) !== null) {
      console.log(`Found Tab: "${match[1]}" with sheetId: ${match[2]}`);
    }
  }
} catch (err) {
  console.error('Error parsing bootstrapData:', err);
}
