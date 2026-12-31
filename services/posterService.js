const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const TEMPLATE = path.join(__dirname, '..', 'public', 'images', 'poster-template.png');

// Template dimensions: 1199 x 1312
// Coordinates derived from visual analysis of the template
const POS = {
  W: 1199,
  H: 1312,
  // Customer photo circle (center x, center y, radius)
  photoX: 835,
  photoY: 282,
  photoR: 182,
  // Customer name text (center x, baseline y)
  nameX: 835,
  nameY: 528,
  nameMaxW: 360,
  // Volunteer info row: in the dark section below "Book Your Dates Online"
  volY: 1148,
  volX: 285,
  adminX: 820,
  adminY: 1148,
};

async function circularCrop(inputPath, diameter) {
  const r = Math.floor(diameter / 2);
  const svg = `<svg width="${diameter}" height="${diameter}">
    <circle cx="${r}" cy="${r}" r="${r}" fill="white"/>
  </svg>`;

  const resized = await sharp(inputPath)
    .resize(diameter, diameter, { fit: 'cover', position: 'center' })
    .png()
    .toBuffer();

  return sharp(resized)
    .composite([{ input: Buffer.from(svg), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

function nameSvg(name, W, H) {
  const fontSize = name.length > 20 ? 34 : name.length > 14 ? 40 : 46;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <text
      x="${POS.nameX}"
      y="${POS.nameY}"
      text-anchor="middle"
      dominant-baseline="middle"
      font-family="Arial, Helvetica, sans-serif"
      font-size="${fontSize}"
      font-weight="bold"
      fill="#1a3e1a"
      letter-spacing="1"
    >${escapeXml(name.toUpperCase())}</text>
  </svg>`;
}

function infoSvg(volName, volMobile, adminMobile, W, H) {
  const volText = volName && volMobile ? `${volName}  |  ${volMobile}` : volName || volMobile || '';
  const adminText = adminMobile || '';
  const fontSize = 28;
  const bgY = POS.volY - 20;
  const bgH = 42;
  // Dark cover rects to erase template placeholder text
  const coverLeft  = `<rect x="10"  y="${bgY}" width="560" height="${bgH}" fill="#1a3222" rx="4"/>`;
  const coverRight = `<rect x="590" y="${bgY}" width="590" height="${bgH}" fill="#1a3222" rx="4"/>`;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${coverLeft}${coverRight}
    <text x="${POS.volX}" y="${POS.volY}" text-anchor="middle" dominant-baseline="middle"
      font-family="Arial Black, Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="900"
      fill="#FFD700"
    >${escapeXml(volText)}</text>
    <text x="${POS.adminX}" y="${POS.adminY}" text-anchor="middle" dominant-baseline="middle"
      font-family="Arial Black, Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="900"
      fill="#FFD700"
    >${escapeXml(adminText)}</text>
  </svg>`;
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function generatePoster({ customerName, customerPhotoPath, volunteerName, volunteerMobile, adminMobile }) {
  const { W, H, photoX, photoY, photoR } = POS;
  const diameter = photoR * 2;
  const composites = [];

  // 1. Circular customer photo
  if (customerPhotoPath && fs.existsSync(customerPhotoPath)) {
    const circPhoto = await circularCrop(customerPhotoPath, diameter);
    composites.push({
      input: circPhoto,
      left: photoX - photoR,
      top: photoY - photoR,
    });
  }

  // 2. Customer name overlay
  composites.push({
    input: Buffer.from(nameSvg(customerName || 'CUSTOMER NAME', W, H)),
    top: 0, left: 0,
  });

  // 3. Volunteer + admin contact overlay
  if (volunteerName || volunteerMobile || adminMobile) {
    composites.push({
      input: Buffer.from(infoSvg(volunteerName, volunteerMobile, adminMobile, W, H)),
      top: 0, left: 0,
    });
  }

  return sharp(TEMPLATE)
    .composite(composites)
    .jpeg({ quality: 92 })
    .toBuffer();
}

module.exports = { generatePoster };
