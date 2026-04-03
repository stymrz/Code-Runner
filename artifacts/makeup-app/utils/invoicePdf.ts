import { Booking } from "@/context/BookingsContext";

const STUDIO_NAME = "NJ Makeup Studio & Academy";
const STUDIO_PHONE = "8709005014";
const DISCLAIMER =
  "Please note: The rates listed above are part of a customized promotional bundle and are exclusive to this booking. Individual service prices may vary when booked separately.";

function formatDate(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatTime(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatEventDateTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }) +
    " at " +
    d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
  );
}

export function generateInvoiceHtml(booking: Booking, logoBase64?: string): string {
  const invoiceNumber = `INV-${booking.id.slice(-6).toUpperCase()}`;
  const bookedOn = `${formatDate(booking.date)} · ${formatTime(booking.date)}`;

  const logoSection = logoBase64
    ? `<img src="${logoBase64}" alt="Studio Logo" style="height:70px;width:auto;object-fit:contain;" />`
    : `<div class="text-logo">NJ</div>`;

  const serviceRows = booking.services
    .filter((s) => s.service)
    .map((s, i) => {
      const member = s.memberName || booking.name;
      return `
        <tr class="${i % 2 === 0 ? "row-even" : "row-odd"}">
          <td class="td-num">${i + 1}</td>
          <td class="td-member">${member}</td>
          <td class="td-service">${s.service}</td>
          <td class="td-price">₹${s.price.toFixed(2)}</td>
        </tr>`;
    })
    .join("");

  const eventInfo =
    booking.eventDate || booking.location
      ? `
      <div class="info-block">
        ${booking.eventDate ? `<div class="info-row"><span class="info-label">📅 Event Date</span><span class="info-value">${formatEventDateTime(booking.eventDate)}</span></div>` : ""}
        ${booking.location ? `<div class="info-row"><span class="info-label">📍 Location</span><span class="info-value">${booking.location}</span></div>` : ""}
      </div>`
      : "";

  const notesSection = booking.notes
    ? `<div class="notes-block"><strong>Artist Notes:</strong> ${booking.notes}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Invoice — ${booking.name}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    background: #fff8f9;
    color: #1a0a0f;
    font-size: 13px;
  }

  .page {
    max-width: 680px;
    margin: 0 auto;
    background: #ffffff;
    min-height: 100vh;
  }

  /* ── HEADER ── */
  .header {
    background: linear-gradient(135deg, #c2185b 0%, #880e4f 100%);
    color: white;
    padding: 28px 32px 24px;
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .text-logo {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: rgba(255,255,255,0.2);
    border: 2px solid rgba(255,255,255,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
    font-weight: 800;
    color: white;
    flex-shrink: 0;
    line-height: 1;
    text-align: center;
    padding-top: 14px;
  }
  .header-info { flex: 1; }
  .studio-name {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 0.3px;
    line-height: 1.2;
  }
  .studio-phone {
    font-size: 13px;
    opacity: 0.85;
    margin-top: 4px;
  }
  .invoice-badge {
    text-align: right;
    flex-shrink: 0;
  }
  .invoice-badge .label {
    font-size: 11px;
    opacity: 0.7;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .invoice-badge .number {
    font-size: 18px;
    font-weight: 700;
    margin-top: 2px;
  }
  .invoice-badge .date {
    font-size: 11px;
    opacity: 0.8;
    margin-top: 3px;
  }

  /* ── BODY ── */
  .body { padding: 28px 32px; }

  /* ── CLIENT SECTION ── */
  .client-section {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 24px;
    padding-bottom: 20px;
    border-bottom: 2px solid #fce4ec;
  }
  .section-label {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    color: #c2185b;
    margin-bottom: 6px;
  }
  .client-name {
    font-size: 18px;
    font-weight: 700;
    color: #1a0a0f;
  }
  .client-phone {
    font-size: 12px;
    color: #9e5c6e;
    margin-top: 3px;
  }

  .info-block {
    background: #fff8f9;
    border: 1px solid #f0c4d0;
    border-radius: 10px;
    padding: 12px 16px;
    margin-bottom: 20px;
  }
  .info-row {
    display: flex;
    gap: 12px;
    padding: 4px 0;
    align-items: baseline;
  }
  .info-label {
    font-size: 11px;
    font-weight: 600;
    color: #9e5c6e;
    min-width: 100px;
  }
  .info-value {
    font-size: 12px;
    color: #1a0a0f;
    font-weight: 500;
  }

  /* ── SERVICES TABLE ── */
  .services-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    color: #c2185b;
    margin-bottom: 10px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 20px;
    border-radius: 10px;
    overflow: hidden;
  }
  thead tr {
    background: linear-gradient(135deg, #c2185b, #880e4f);
    color: white;
  }
  th {
    padding: 10px 12px;
    text-align: left;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }
  .th-price { text-align: right; }
  td { padding: 9px 12px; font-size: 12px; border-bottom: 1px solid #fce4ec; }
  .row-even { background: #ffffff; }
  .row-odd { background: #fff8f9; }
  .td-num { color: #9e5c6e; width: 30px; font-size: 11px; }
  .td-member { font-weight: 600; color: #1a0a0f; }
  .td-service { color: #3d1a25; }
  .td-price { text-align: right; font-weight: 600; color: #c2185b; }

  /* ── PAYMENT SUMMARY ── */
  .payment-box {
    background: linear-gradient(135deg, #fce4ec, #f8bbd0);
    border-radius: 12px;
    padding: 16px 20px;
    margin-bottom: 20px;
    border: 1px solid #f48fb1;
  }
  .payment-title {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    color: #880e4f;
    margin-bottom: 10px;
  }
  .payment-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 0;
  }
  .payment-label { font-size: 12px; color: #4a1830; font-weight: 500; }
  .payment-value { font-size: 12px; color: #1a0a0f; font-weight: 600; }
  .payment-total-row {
    border-top: 1px solid #f48fb1;
    margin-top: 8px;
    padding-top: 10px;
  }
  .payment-total-label { font-size: 14px; font-weight: 700; color: #880e4f; }
  .payment-total-value { font-size: 20px; font-weight: 800; color: #c2185b; }
  .dues-value { color: #e65100 !important; }

  /* ── NOTES ── */
  .notes-block {
    background: #fffde7;
    border-left: 3px solid #f9a825;
    border-radius: 0 8px 8px 0;
    padding: 10px 14px;
    font-size: 12px;
    color: #4a3a00;
    margin-bottom: 20px;
    line-height: 1.5;
  }

  /* ── DISCLAIMER ── */
  .disclaimer {
    background: #f5f5f5;
    border-radius: 8px;
    padding: 12px 16px;
    font-size: 10.5px;
    color: #555;
    line-height: 1.6;
    font-style: italic;
    margin-bottom: 24px;
    border: 1px solid #e0e0e0;
  }

  /* ── FOOTER ── */
  .footer {
    background: #1a0a0f;
    color: white;
    text-align: center;
    padding: 16px 24px;
  }
  .footer-main {
    font-size: 14px;
    font-weight: 600;
    color: #f8bbd0;
  }
  .footer-sub {
    font-size: 11px;
    color: rgba(255,255,255,0.5);
    margin-top: 4px;
  }
</style>
</head>
<body>
<div class="page">

  <!-- HEADER -->
  <div class="header">
    ${logoSection}
    <div class="header-info">
      <div class="studio-name">${STUDIO_NAME}</div>
      <div class="studio-phone">📞 ${STUDIO_PHONE}</div>
    </div>
    <div class="invoice-badge">
      <div class="label">Invoice</div>
      <div class="number">${invoiceNumber}</div>
      <div class="date">${bookedOn}</div>
    </div>
  </div>

  <!-- BODY -->
  <div class="body">

    <!-- CLIENT -->
    <div class="client-section">
      <div>
        <div class="section-label">Billed To</div>
        <div class="client-name">${booking.name}</div>
        ${booking.phone ? `<div class="client-phone">📞 ${booking.phone}</div>` : ""}
      </div>
    </div>

    <!-- EVENT INFO -->
    ${eventInfo}

    <!-- SERVICES TABLE -->
    <div class="services-title">Services Availed</div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Person</th>
          <th>Service</th>
          <th class="th-price">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${serviceRows}
      </tbody>
    </table>

    <!-- PAYMENT SUMMARY -->
    <div class="payment-box">
      <div class="payment-title">Payment Summary</div>
      <div class="payment-row payment-total-row">
        <span class="payment-total-label">Total Amount</span>
        <span class="payment-total-value">₹${booking.price.toFixed(2)}</span>
      </div>
      ${booking.advance > 0 ? `
      <div class="payment-row" style="margin-top:6px;">
        <span class="payment-label">Advance Paid</span>
        <span class="payment-value" style="color:#2e7d32;">₹${booking.advance.toFixed(2)}</span>
      </div>` : ""}
      ${booking.dues > 0 ? `
      <div class="payment-row">
        <span class="payment-label">Balance Due</span>
        <span class="payment-value dues-value">₹${booking.dues.toFixed(2)}</span>
      </div>` : ""}
      ${booking.dues === 0 && booking.advance > 0 ? `
      <div class="payment-row">
        <span class="payment-label">Status</span>
        <span class="payment-value" style="color:#2e7d32;">✓ Paid in Full</span>
      </div>` : ""}
    </div>

    <!-- NOTES -->
    ${notesSection}

    <!-- DISCLAIMER -->
    <div class="disclaimer">
      ⚠️ ${DISCLAIMER}
    </div>

  </div><!-- /body -->

  <!-- FOOTER -->
  <div class="footer">
    <div class="footer-main">Thank you for choosing ${STUDIO_NAME}! 💖</div>
    <div class="footer-sub">This is a computer-generated invoice.</div>
  </div>

</div>
</body>
</html>`;
}
