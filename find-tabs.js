import fs from 'fs';

try {
  const html = fs.readFileSync('sheet_html.html', 'utf8');
  
  // Look for any text within docs-sheet-tab-caption
  const tabCaptionRegex = /class="[^"]*docs-sheet-tab-caption[^"]*"[^>]*>([^<]+)/g;
  let match;
  console.log('Searching docs-sheet-tab-caption:');
  while ((match = tabCaptionRegex.exec(html)) !== null) {
    console.log(`Found tab: "${match[1]}"`);
  }

  // Look for sheets in trixApp.load or bootstrapData
  const jsonMatch = html.match(/var\s+bootstrapData\s*=\s*(\{[\s\S]*?\});/);
  if (jsonMatch) {
    console.log('Searching in bootstrapData text...');
    const text = jsonMatch[1];
    // Find sheet titles
    const titleRegex = /"([0-9a-zA-Z\u0e00-\u0e7f\s\-_\.]+)"\s*,\s*(\d+)\s*,\s*(true|false)\s*,\s*(\[|\d+)/g;
    let m;
    while ((m = titleRegex.exec(text)) !== null) {
      console.log(`Found pattern: ${m[1]} (${m[2]})`);
    }
  }
} catch (err) {
  console.error(err);
}
