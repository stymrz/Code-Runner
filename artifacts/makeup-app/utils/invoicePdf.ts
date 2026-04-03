import { Booking } from "@/context/BookingsContext";

const STUDIO_NAME = "NJ MAKEUP STUDIO & ACADEMY";
const STUDIO_ADDRESS = "Defence Colony, Rambag, Purnea, BIHAR";
const STUDIO_PHONE = "+91 8709005014";
const STUDIO_EMAIL = "nehajhapurnea@gmail.com";
const STUDIO_INSTA = "@mua.nsj";
const DISCLAIMER =
  "Please note: The rates listed above are part of a customized promotional bundle and are exclusive to this booking. Individual service prices may vary when booked separately.";

function padDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// ── Amount in words (Indian system) ────────────────────────────────────────────
const ones = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function wordsBelowThousand(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ones[n] + " ";
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "") + " ";
  return ones[Math.floor(n / 100)] + " Hundred " + wordsBelowThousand(n % 100);
}

function amountInWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);

  let result = "";
  if (rupees === 0) {
    result = "Zero";
  } else {
    const crore = Math.floor(rupees / 10000000);
    const lakh = Math.floor((rupees % 10000000) / 100000);
    const thousand = Math.floor((rupees % 100000) / 1000);
    const rem = rupees % 1000;
    if (crore) result += wordsBelowThousand(crore) + "Crore ";
    if (lakh) result += wordsBelowThousand(lakh) + "Lakh ";
    if (thousand) result += wordsBelowThousand(thousand) + "Thousand ";
    if (rem) result += wordsBelowThousand(rem);
    result = result.trim();
  }

  if (paise > 0) result += ` and ${wordsBelowThousand(paise).trim()} Paise`;
  return "INR " + result + " Only";
}

// ── Invoice number from booking ─────────────────────────────────────────────
function invoiceNumber(booking: Booking): string {
  const d = new Date(booking.date);
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const seq = booking.id.slice(-4).toUpperCase();
  return `${yy}${mm}${seq}`;
}

// ── Service rows HTML ────────────────────────────────────────────────────────
function serviceTableRows(booking: Booking): string {
  return booking.services
    .filter((s) => s.service)
    .map((s, i) => {
      const member = s.memberName || booking.name;
      const rate = s.price > 0 ? `₹${s.price.toLocaleString("en-IN")}` : "";
      return `
      <tr>
        <td class="td-num">${i + 1}.</td>
        <td class="td-service">${s.service}</td>
        <td class="td-rate">${rate}</td>
        <td class="td-nos">${member}</td>
        <td class="td-amount">${s.price > 0 ? `₹${s.price.toLocaleString("en-IN")}` : ""}</td>
      </tr>`;
    })
    .join("");
}

// ── Main PDF HTML ─────────────────────────────────────────────────────────────
export function generateInvoiceHtml(booking: Booking, logoBase64?: string): string {
  const invNo = invoiceNumber(booking);
  const invoiceDate = padDate(booking.date);
  const eventDate = booking.eventDate ? padDate(booking.eventDate) : "—";
  const totalWords = amountInWords(booking.price);

  const logoImg = logoBase64
    ? `<img src="${logoBase64}" alt="NJ Logo" class="logo-img" />`
    : `<div class="logo-text-fallback">NJ</div>`;

  const notesRow = booking.notes
    ? `<tr><td colspan="5" class="notes-cell"><strong>Note:</strong> ${booking.notes}</td></tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Tax Invoice — ${booking.name}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body {
    font-family: 'Times New Roman', Times, serif;
    background: #fff;
    color: #111;
    font-size: 12px;
  }
  .page {
    max-width: 720px;
    margin: 0 auto;
    padding: 28px 32px;
    background: #fff;
  }

  /* ── HEADER ── */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 14px;
    border-bottom: 2px solid #c2a020;
    margin-bottom: 6px;
  }
  .logo-img {
    width: 110px;
    height: 110px;
    object-fit: contain;
  }
  .logo-text-fallback {
    width: 100px;
    height: 100px;
    background: #111;
    color: #c2a020;
    font-size: 38px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 3px solid #c2a020;
  }
  .studio-info {
    flex: 1;
    text-align: center;
    padding: 0 16px;
  }
  .studio-name {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #1a0a0f;
    text-transform: uppercase;
  }
  .studio-address {
    font-size: 11px;
    color: #444;
    margin-top: 4px;
  }
  .studio-contacts {
    font-size: 11px;
    color: #333;
    margin-top: 6px;
    line-height: 1.7;
  }
  .title-block {
    text-align: right;
    min-width: 110px;
  }
  .title-block .tax-invoice {
    font-size: 17px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: #c2185b;
    border: 2px solid #c2185b;
    padding: 5px 12px;
    display: inline-block;
    border-radius: 4px;
  }

  /* ── META TABLE ── */
  .meta-table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 12px;
  }
  .meta-table td {
    padding: 4px 6px;
    vertical-align: top;
  }
  .meta-key { font-weight: 700; white-space: nowrap; color: #333; width: 120px; }
  .meta-val { color: #111; }
  .meta-sep { width: 10px; }

  /* ── DIVIDER ── */
  .divider { border: none; border-top: 1.5px solid #e0c8d0; margin: 10px 0; }
  .divider-gold { border: none; border-top: 2px solid #c2a020; margin: 10px 0; }

  /* ── SERVICE TABLE ── */
  .service-table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0;
    font-size: 12px;
  }
  .service-table thead tr {
    background: #1a0a0f;
    color: #fff;
  }
  .service-table thead th {
    padding: 8px 10px;
    font-weight: 600;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .service-table tbody tr { border-bottom: 1px solid #f0e4e8; }
  .service-table tbody tr:nth-child(even) { background: #fdf4f6; }
  .service-table td { padding: 7px 10px; vertical-align: middle; }
  .td-num { width: 28px; color: #888; }
  .td-service { font-weight: 600; }
  .td-rate { width: 80px; text-align: right; color: #555; }
  .td-nos { width: 130px; text-align: center; font-size: 11px; color: #444; }
  .td-amount { width: 90px; text-align: right; font-weight: 700; color: #c2185b; }
  th.th-rate, th.th-amount { text-align: right; }
  th.th-nos { text-align: center; }
  .notes-cell { font-size: 11px; color: #555; font-style: italic; padding: 6px 10px; background: #fffde7; }

  /* ── TOTALS ── */
  .totals-wrap {
    display: flex;
    justify-content: flex-end;
    margin-top: 6px;
  }
  .totals-table {
    border-collapse: collapse;
    min-width: 260px;
    font-size: 12px;
  }
  .totals-table td { padding: 5px 10px; }
  .totals-table .t-label { text-align: left; color: #444; font-weight: 600; }
  .totals-table .t-value { text-align: right; font-weight: 700; }
  .totals-table .total-row td {
    background: #1a0a0f;
    color: #fff;
    font-size: 13px;
    font-weight: 700;
    padding: 8px 12px;
  }
  .totals-table .dues-row td { color: #c2185b; }

  /* ── WORDS ── */
  .words-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px solid #e0c8d0;
    font-size: 11px;
  }
  .words-label { font-weight: 700; color: #333; }
  .words-value { color: #111; font-style: italic; max-width: 320px; text-align: right; }

  /* ── SIGNATORY ── */
  .signatory-wrap {
    text-align: right;
    margin-top: 28px;
    padding-top: 16px;
  }
  .signatory-for {
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .signatory-space { height: 44px; }
  .signatory-label {
    font-size: 11px;
    color: #555;
    border-top: 1px solid #999;
    display: inline-block;
    padding-top: 4px;
    min-width: 160px;
    text-align: center;
  }

  /* ── CONGRATULATIONS / FOOTER ── */
  .congrats {
    margin-top: 20px;
    padding: 12px 16px;
    background: linear-gradient(135deg, #fce4ec, #fff8f9);
    border-left: 4px solid #c2185b;
    border-radius: 0 8px 8px 0;
    font-size: 12px;
    color: #880e4f;
    font-style: italic;
  }

  /* ── DISCLAIMER ── */
  .disclaimer {
    margin-top: 12px;
    padding: 10px 14px;
    background: #f9f9f9;
    border: 1px dashed #ccc;
    border-radius: 6px;
    font-size: 10.5px;
    color: #555;
    font-style: italic;
    line-height: 1.6;
  }

  /* ── TERMS ── */
  .terms {
    margin-top: 14px;
    font-size: 10.5px;
    color: #666;
    line-height: 1.8;
  }
  .terms ol { padding-left: 18px; }

  /* ── BOTTOM BORDER ── */
  .footer-bar {
    margin-top: 16px;
    height: 6px;
    background: linear-gradient(90deg, #c2185b, #c2a020, #c2185b);
    border-radius: 3px;
  }
</style>
</head>
<body>
<div class="page">

  <!-- HEADER -->
  <div class="header">
    ${logoImg}
    <div class="studio-info">
      <div class="studio-name">${STUDIO_NAME}</div>
      <div class="studio-address">${STUDIO_ADDRESS}</div>
      <div class="studio-contacts">
        Mobile: ${STUDIO_PHONE}<br/>
        EmailID: ${STUDIO_EMAIL}<br/>
        INSTA ID: ${STUDIO_INSTA}
      </div>
    </div>
    <div class="title-block">
      <span class="tax-invoice">Tax Invoice</span>
    </div>
  </div>

  <hr class="divider-gold"/>

  <!-- META INFO -->
  <table class="meta-table">
    <tr>
      <td class="meta-key">Invoice No:</td>
      <td class="meta-sep">:</td>
      <td class="meta-val">${invNo}</td>
      <td style="width:40px"></td>
      <td class="meta-key">Invoice Date:</td>
      <td class="meta-sep">:</td>
      <td class="meta-val">${invoiceDate}</td>
      <td style="width:40px"></td>
      <td class="meta-key">Event Date:</td>
      <td class="meta-sep">:</td>
      <td class="meta-val">${eventDate}</td>
    </tr>
    <tr>
      <td class="meta-key">Customer Name:</td>
      <td class="meta-sep">:</td>
      <td class="meta-val" colspan="8"><strong>${booking.name}</strong>${booking.phone ? ` &nbsp;|&nbsp; 📞 ${booking.phone}` : ""}</td>
    </tr>
    ${booking.location ? `
    <tr>
      <td class="meta-key">Event Location:</td>
      <td class="meta-sep">:</td>
      <td class="meta-val" colspan="8">${booking.location}</td>
    </tr>` : ""}
  </table>

  <hr class="divider"/>

  <!-- SERVICE TABLE -->
  <table class="service-table">
    <thead>
      <tr>
        <th>#</th>
        <th>Service Name</th>
        <th class="th-rate">Rate</th>
        <th class="th-nos">For / Person</th>
        <th class="th-amount">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${serviceTableRows(booking)}
      ${notesRow}
      <!-- SPACER -->
      <tr style="height:8px;"></tr>
      <!-- AMOUNT TOTAL -->
      <tr>
        <td colspan="4" style="text-align:right;font-weight:700;padding:6px 10px;">Bill Amount</td>
        <td class="td-amount">₹${booking.price.toLocaleString("en-IN")}/-</td>
      </tr>
      ${booking.advance > 0 ? `
      <tr>
        <td colspan="4" style="text-align:right;padding:4px 10px;color:#2e7d32;font-weight:600;">Advance</td>
        <td class="td-amount" style="color:#2e7d32;">₹${booking.advance.toLocaleString("en-IN")}/-</td>
      </tr>` : ""}
      ${booking.dues > 0 ? `
      <tr>
        <td colspan="4" style="text-align:right;padding:4px 10px;color:#c2185b;font-weight:700;">Dues</td>
        <td class="td-amount" style="color:#c2185b;">₹${booking.dues.toLocaleString("en-IN")}/-</td>
      </tr>` : `
      <tr>
        <td colspan="4" style="text-align:right;padding:4px 10px;color:#2e7d32;font-weight:700;">Status</td>
        <td class="td-amount" style="color:#2e7d32;font-size:11px;">✓ Paid</td>
      </tr>`}
    </tbody>
  </table>

  <hr class="divider"/>

  <!-- TOTAL IN WORDS + SERVICE COUNT -->
  <div class="words-row">
    <div>
      <div class="words-label">Total Service: ${booking.services.filter((s) => s.service).length}</div>
    </div>
    <div>
      <div class="words-label">Total Amount (in words):</div>
      <div class="words-value">${totalWords}</div>
    </div>
  </div>

  <!-- SIGNATORY -->
  <div class="signatory-wrap">
    <div class="signatory-for">For ${STUDIO_NAME}</div>
    <div class="signatory-space"></div>
    <div class="signatory-label">Authorized Signatory</div>
  </div>

  <hr class="divider" style="margin-top:20px;"/>

  <!-- CONGRATULATIONS -->
  <div class="congrats">
    Congratulations, beautiful bride-to-be! Thank you for trusting NJ Makeup Studio &amp; Academy. 💖
  </div>

  <!-- DISCLAIMER -->
  <div class="disclaimer">
    ⚠️ ${DISCLAIMER}
  </div>

  <!-- TERMS -->
  <div class="terms">
    <ol>
      <li>This is a digitally signed document and doesn't require physical signature.</li>
      <li>All disputes are subject to Purnea Jurisdiction only.</li>
    </ol>
  </div>

  <div class="footer-bar"></div>
</div>
</body>
</html>`;
}

// ── Plain text invoice (for copy) ────────────────────────────────────────────
export function generateInvoiceText(booking: Booking): string {
  const line = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
  const thin = "─────────────────────────────────────";
  const invNo = invoiceNumber(booking);

  const serviceLines = booking.services
    .filter((s) => s.service)
    .map((s, i) => {
      const member = s.memberName || booking.name;
      return `  ${i + 1}. ${s.service.padEnd(22)} ${member}\n     ₹${s.price.toLocaleString("en-IN")}`;
    });

  const rows: string[] = [
    line,
    `  TAX INVOICE`,
    thin,
    `  ${STUDIO_NAME}`,
    `  ${STUDIO_ADDRESS}`,
    `  📞 ${STUDIO_PHONE}  |  ${STUDIO_EMAIL}`,
    `  Instagram: ${STUDIO_INSTA}`,
    line,
    `  Invoice No: ${invNo}            Date: ${padDate(booking.date)}`,
    booking.eventDate ? `  Event Date: ${padDate(booking.eventDate)}` : "",
    thin,
    `  Customer:  ${booking.name}`,
    booking.phone ? `  Phone:     ${booking.phone}` : "",
    booking.location ? `  Location:  ${booking.location}` : "",
    thin,
    "  SERVICES",
    ...serviceLines,
    thin,
    `  Bill Amount   ₹${booking.price.toLocaleString("en-IN")}/-`,
    booking.advance > 0 ? `  Advance      ₹${booking.advance.toLocaleString("en-IN")}/-` : "",
    booking.dues > 0 ? `  Dues         ₹${booking.dues.toLocaleString("en-IN")}/-` : `  Status       ✓ Paid in Full`,
    thin,
    `  Total Services: ${booking.services.filter((s) => s.service).length}`,
    `  Amount in Words: ${amountInWords(booking.price)}`,
    line,
    `  ${DISCLAIMER}`,
    thin,
    "  1. Digitally signed — no physical signature required.",
    "  2. All disputes subject to Purnea Jurisdiction only.",
    line,
    "  Thank you for trusting NJ Makeup Studio & Academy! 💖",
    line,
  ];
  return rows.filter((r) => r !== "").join("\n");
}
