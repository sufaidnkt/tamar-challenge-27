// Puppeteer v22+ is ESM-only — use dynamic import() throughout.
// On Vercel/Lambda we launch puppeteer-core with @sparticuz/chromium.
// Locally we use the full puppeteer package (Chromium bundled).

const path = require('path');
const fs   = require('fs');

const TEMPLATE = path.join(__dirname, '..', 'public', 'poster-template.html');

// ── helpers ───────────────────────────────────────────────────────────────────
// Convert a local file to data URI (only used when a saved path is provided)
function fileToDataUri(filePath) {
  const ext  = path.extname(filePath).slice(1).toLowerCase();
  const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

let _browser = null;

async function getBrowser() {
  if (_browser && _browser.connected) return _browser;

  const isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (isServerless) {
    // Vercel / Lambda: use puppeteer-core + @sparticuz/chromium
    // chromium-min downloads the binary on first cold start instead of
    // bundling it (~5 MB vs ~50 MB), which dramatically reduces Vercel
    // function initialisation time.
    const { default: chromium }  = await import('@sparticuz/chromium-min');
    const { default: puppeteer } = await import('puppeteer-core');
    _browser = await puppeteer.launch({
      args:            chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath:  await chromium.executablePath(
        // Explicit S3 URL avoids the runtime download on repeated warm calls
        'https://github.com/Sparticuz/chromium/releases/download/v133.0.0/chromium-v133.0.0-pack.tar'
      ),
      headless: chromium.headless,
    });
  } else {
    // Local development: full puppeteer (Chromium bundled)
    const { default: puppeteer } = await import('puppeteer');
    _browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  }

  return _browser;
}

// ── main export ───────────────────────────────────────────────────────────────
async function generatePoster({ customerName, customerPhotoDataUri, customerPhotoPath, volunteerName, volunteerMobile, adminMobile }) {

  // Priority: in-memory data URI (from multer memoryStorage) → fallback to file path
  const photoUri = customerPhotoDataUri ||
    (customerPhotoPath && fs.existsSync(customerPhotoPath) ? fileToDataUri(customerPhotoPath) : '');

  const browser = await getBrowser();
  const page    = await browser.newPage();
  await page.setViewport({ width: 1199, height: 1312 });

  await page.goto(`file://${TEMPLATE}`, { waitUntil: 'networkidle0', timeout: 30000 });

  await page.evaluate(async (d) => {
    await window.poster.update(d);
    await document.fonts.ready;
    await new Promise(r => setTimeout(r, 600));
  }, {
    name:          customerName    || '',
    photo:         photoUri,
    contact1Label: `Volunteer: ${volunteerName || ''} :`,
    contact1Phone: volunteerMobile || '',
    contact2Label: 'Admin:',
    contact2Phone: adminMobile    || '',
  });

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

  const raw = Buffer.from(base64, 'base64');
  return Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
}

process.on('exit',    () => _browser?.close());
process.on('SIGTERM', () => _browser?.close());

module.exports = { generatePoster };
