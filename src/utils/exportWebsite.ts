import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export const exportWebsiteToZip = async (websiteData: any) => {
  const zip = new JSZip();
  
  // Create a basic index.html based on websiteData
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${websiteData.niche || 'Website'}</title>
    </head>
    <body>
      <h1>Welcome to ${websiteData.niche || 'our website'}</h1>
      <p>This is a generated website.</p>
    </body>
    </html>
  `;
  
  zip.file('index.html', htmlContent);
  
  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, `${websiteData.niche || 'website'}.zip`);
};
