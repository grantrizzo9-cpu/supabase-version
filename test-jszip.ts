import JSZip from 'jszip';
import fs from 'fs';

async function test() {
  try {
    const zip = new JSZip();
    zip.file('test.txt', 'hello world');
    const content = await zip.generateAsync({ type: 'nodebuffer' });
    console.log('ZIP generated successfully, size:', content.length);
    fs.writeFileSync('test.zip', content);
    console.log('Test ZIP written to test.zip');
  } catch (err) {
    console.error('Test failed:', err);
  }
}

test();
