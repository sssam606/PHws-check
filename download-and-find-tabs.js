import fs from 'fs';

const sheetIds = [
  '1AxzwlBNTQTIaTvszkXiLWgyAXOIrYJVn8K4AEBTLDK8',
  '1rYQ3OMVhDU_Bz9nFrBFkpPS9CmFkHS9bXjAQC6RBWGE',
  '1ZxF3e_bi0rhH5nDn8dHy1p89RXTP51Inndmic4MXIDo',
  '1KrAirWa2x-OV-BHsXjJrsiRWnYx5wZPRZRV2zYCwGrg',
  '1Z-2oefFbNTf0754LH_xvMoIQGSJDJh_-DvErULOMIrQ',
  '1oYsvpzhh5ik_6SA-3CioRRa42iYhkfzkiyK0EnsX2uQ'
];

async function scanAll() {
  for (let i = 0; i < sheetIds.length; i++) {
    const id = sheetIds[i];
    const url = `https://docs.google.com/spreadsheets/d/${id}/edit?usp=drive_link`;
    console.log(`\n=== Sheet ${i + 1}: ${id} ===`);
    try {
      const res = await fetch(url);
      const html = await res.text();
      
      const tabs = [];
      const tabCaptionRegex = /class="[^"]*docs-sheet-tab-caption[^"]*"[^>]*>([^<]+)/g;
      let match;
      while ((match = tabCaptionRegex.exec(html)) !== null) {
        tabs.push(match[1]);
      }
      console.log('Tabs:', tabs.join(', '));
    } catch (err) {
      console.error(`Error with ${id}:`, err);
    }
  }
}

scanAll();
