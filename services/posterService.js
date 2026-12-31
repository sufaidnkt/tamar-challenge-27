const puppeteer = require('puppeteer');
const path      = require('path');
const fs        = require('fs');

// The self-contained SVG poster HTML (all fonts/assets embedded)
const TEMPLATE  = path.join(__dirname, '..', 'public', 'poster-template.html');

// ── Helpers ───────────────────────────────────────────────────────────────────
function toDataUri(filePath) {
  const ext  = path.extname(filePath).slice(1).toLowerCase();
  const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

let _browser = null;
async function getBrowser() {
  if (!_browser || !_browser.connected) {
    _browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  }
  return _browser;
}

// ── Main export ───────────────────────────────────────────────────────────────
async function generatePoster({ customerName, customerPhotoPath, volunteerName, volunteerMobile, adminMobile }) {

  // Convert customer photo to data URI (Puppeteer can't access local file:// paths for images)
  const photoUri = (customerPhotoPath && fs.existsSync(customerPhotoPath))
    ? toDataUri(customerPhotoPath)
    : '';

  const browser = await getBrowser();
  const page    = await browser.newPage();
  await page.setViewport({ width: 1199, height: 1312 });

  // Load the template (file:// — all assets are embedded as base64)
  await page.goto(`file://${TEMPLATE}`, { waitUntil: 'networkidle0', timeout: 30000 });

  // Inject customer data and wait for fonts + photo to render
  await page.evaluate(async (d) => {
    await window.poster.update(d);
    await document.fonts.ready;
    await new Promise(r => setTimeout(r, 600));  // let SVG/fonts settle
  }, {
    name:          customerName    || '',
    photo:         photoUri,
    contact1Label: `Volunteer: ${volunteerName || ''} :`,
    contact1Phone: volunteerMobile || '',
    contact2Label: 'Admin:',
    contact2Phone: adminMobile    || '',
  });

  // Export poster as PNG via the built-in toBlob(2) → 2398×2624 PNG
  const base64 = await page.evaluate(async () => {
    const blob = await window.poster.toBlob(2);
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload  = () => resolve(r.result.split(',')[1]);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  });

  await page.close();
  return Buffer.from(base64, 'base64');
}

process.on('exit',    () => _browser?.close());
process.on('SIGTERM', () => _browser?.close());

module.exports = { generatePoster };
