import fs from 'fs';

try {
  const content = fs.readFileSync('bootstrap.json', 'utf8');
  const data = JSON.parse(content);
  console.log('bootstrapData keys:', Object.keys(data));
  if (data.structure) {
    console.log('structure keys:', Object.keys(data.structure));
    // Let's print some of it
    console.log('structure JSON preview:', JSON.stringify(data.structure).substring(0, 1000));
  }
  if (data.changes) {
    console.log('changes type:', typeof data.changes);
    console.log('changes keys:', Object.keys(data.changes));
    if (Array.isArray(data.changes)) {
      console.log('changes array length:', data.changes.length);
      console.log('changes[0] preview:', JSON.stringify(data.changes[0]).substring(0, 500));
    }
  }
} catch (err) {
  console.error(err);
}
