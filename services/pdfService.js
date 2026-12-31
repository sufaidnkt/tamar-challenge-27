const PDFDocument = require('pdfkit');

function formatINR(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

function formatDateTime(d) {
  if (!d) return '-';
  const dt = new Date(d);
  const date = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${date} ${time}`;
}

function formatDate(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function generateOrderReport(res, orders, title, summary) {
  const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${title.replace(/\s+/g, '_')}.pdf"`);
  doc.pipe(res);

  const LEFT  = 40;
  const RIGHT = doc.page.width - 40;
  const ROW_H = 20;

  // ——— Header ———
  doc.fontSize(16).font('Helvetica-Bold').text('Nellikuth KMCC Tamar Challenge - 2027', { align: 'center' });
  doc.fontSize(12).font('Helvetica').text(title, { align: 'center' });
  doc.fontSize(9).text(`Generated: ${formatDateTime(new Date())}`, { align: 'center' });
  doc.moveDown(0.6);

  // ——— Summary box ———
  if (summary) {
    const sumY = doc.y;
    doc.rect(LEFT, sumY, RIGHT - LEFT, 22).fillAndStroke('#f0f0f0', '#cccccc');
    doc.fillColor('black').fontSize(9).font('Helvetica-Bold');
    doc.text(
      `Total Orders: ${summary.totalOrders}    Total Boxes: ${summary.totalBoxes}    Total Value: ${formatINR(summary.totalValue)}`,
      LEFT + 6, sumY + 6, { lineBreak: false }
    );
    doc.y = sumY + 28;
  }

  doc.moveDown(0.3);

  // ——— Column definitions ———
  // Date+Time needs more width — no Status column (payment status is volunteer-only)
  const cols = [
    { label: '#',          w: 28,  align: 'center' },
    { label: 'Order No',   w: 72,  align: 'left'   },
    { label: 'Customer',   w: 115, align: 'left'   },
    { label: 'Mobile',     w: 85,  align: 'left'   },
    { label: 'Volunteer',  w: 100, align: 'left'   },
    { label: 'Boxes',      w: 42,  align: 'center' },
    { label: 'Amount (Rs)',w: 90,  align: 'right'  },
    { label: 'Source',     w: 58,  align: 'center' },
    { label: 'Date & Time',w: 120, align: 'left'   },
  ];

  const tableLeft  = LEFT;
  const tableRight = tableLeft + cols.reduce((s, c) => s + c.w, 0);

  // Draw cell text helper
  const drawCell = (text, x, y, w, align, bold = false) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(8);
    doc.text(String(text), x + 3, y + 5, { width: w - 6, align, lineBreak: false });
  };

  // Draw full bordered row (fill + border)
  const drawRow = (cells, y, h, fillColor) => {
    let x = tableLeft;
    cols.forEach((col, i) => {
      // Cell background
      if (fillColor) {
        doc.rect(x, y, col.w, h).fill(fillColor);
      }
      // Cell border
      doc.rect(x, y, col.w, h).stroke('#aaaaaa');
      // Cell text
      doc.fillColor('#000000');
      drawCell(cells[i] ?? '', x, y, col.w, col.align, fillColor === '#dce8f5');
      x += col.w;
    });
  };

  // ——— Header row ———
  const headerY = doc.y;
  drawRow(cols.map(c => c.label), headerY, ROW_H, '#dce8f5');
  doc.y = headerY + ROW_H + 1;

  // ——— Data rows ———
  orders.forEach((order, i) => {
    if (doc.y > doc.page.height - 80) {
      doc.addPage();
      // Redraw header on new page
      const ny = doc.y;
      drawRow(cols.map(c => c.label), ny, ROW_H, '#dce8f5');
      doc.y = ny + ROW_H + 1;
    }

    const rowY   = doc.y;
    const rowFill = i % 2 === 0 ? '#ffffff' : '#f8f8f8';

    drawRow([
      i + 1,
      order.orderNumber || '-',
      order.customerName || '-',
      order.customerMobile || '-',
      order.volunteerId?.name || '-',
      order.boxCount || 0,
      formatINR(order.totalAmount),
      order.source === 'public_request' ? 'Public' : 'Volunteer',
      formatDateTime(order.createdAt),
    ], rowY, ROW_H, rowFill);

    doc.y = rowY + ROW_H + 1;
  });

  // ——— Footer line ———
  doc.moveDown(0.5);
  doc.fontSize(7).fillColor('#888888').text(
    `Nellikuth KMCC Tamar Challenge 2027  |  ${orders.length} order(s)  |  Printed: ${formatDateTime(new Date())}`,
    { align: 'center' }
  );

  doc.end();
}

module.exports = { generateOrderReport };
