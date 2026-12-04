import fs from 'fs';

async function test() {
  const url = 'https://docs.google.com/spreadsheets/d/1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8/edit?usp=drive_link';
  try {
    const res = await fetch(url);
    const html = await res.text();
    fs.writeFileSync('sheet_html.html', html);
    console.log('HTML length:', html.length);
    
    // Look for bootstrap data
    const bootstrapRegex = /bootstrapData\s*=\s*({[\s\S]*?});/;
    const match = html.match(bootstrapRegex);
    if (match) {
      console.log('Found bootstrapData!');
      fs.writeFileSync('bootstrap.json', match[1]);
      console.log('Saved bootstrapData to bootstrap.json');
    } else {
      console.log('bootstrapData not found via regex.');
    }

    // Check for "gid=" to see what tabs exist
    const gidRegex = /gid=(\d+)/g;
    const gids = new Set();
    let m;
    while ((m = gidRegex.exec(html)) !== null) {
      gids.add(m[1]);
    }
    console.log('Found gids:', Array.from(gids));
  } catch (err) {
    console.error(err);
  }
}

test();
