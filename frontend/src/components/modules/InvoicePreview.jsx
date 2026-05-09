import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n/translations';
import { X, Printer, Download, Pencil } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const TERMS = [
  '1. Payment is to be made within ten days on receipt of the bill date.',
  '2. Cheque or cash Payment is only accepted.',
  '3. An interest rate of 18% per annum will be charged if the amount remains after 60 days.',
  '4. Subject to Bangalore jurisdiction declaration.',
  '5. We declare that this invoice shows the actual price for the service provided is true and correct.',
];

const cell = (extra = {}) => ({
  border: '1px solid #000',
  padding: '8px 10px',  // Increased from 4px 6px
  fontSize: '12px',     // Increased from 11px
  lineHeight: '1.6',    // Increased from 1.4
  verticalAlign: 'top',
  ...extra,
});

// Use the row's stored amount if present (already calculated), else fallback:
// new format → rate × qty (visitType is just a label)
// legacy format → visits × rate × qty (visits was numeric)
const calcAmount = (row) => {
  if (row && typeof row.amount === 'number') return row.amount;
  const rate = parseFloat(row?.rate) || 0;
  const qty  = parseFloat(row?.qty)  || 0;
  // Legacy support: only multiply by visits if visits is numeric (old bills)
  const visitsNum = parseFloat(row?.visits);
  const visitMul  = !isNaN(visitsNum) && visitsNum > 0 ? visitsNum : 1;
  return rate * qty * visitMul;
};

function numberToWords(num) {
  if (!num || num === 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const convert = (n) => {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  };
  return convert(Math.min(Math.floor(num), 999999999));
}

const fmtAmt = (v) => {
  const n = parseFloat(v) || 0;
  const rs = Math.floor(n);
  const ps = Math.round((n - rs) * 100);
  return { rs: rs.toLocaleString('en-IN'), ps: String(ps).padStart(2, '0') };
};

export default function InvoicePreview({ bill, onClose, onEdit, language }) {
  const { getCompanyProfile } = useApp();
  const navigate = useNavigate();
  const invoiceRef = useRef(null);
  const company    = getCompanyProfile();
  const [generatingPDF, setGeneratingPDF] = useState(false);
  // Logo as base64 — pre-loaded on mount so PDF generation is fully synchronous after user click
  const [logoSrc, setLogoSrc] = useState(company.logoUrl || '');

  // If onEdit not provided, default to navigating to /dashboard/bill-generate/:billNumber
  const handleEdit = () => {
    if (onEdit) return onEdit();
    if (bill?.billNumber) {
      onClose && onClose();
      navigate(`/dashboard/bill-generate/${encodeURIComponent(bill.billNumber)}`);
    }
  };

  // Convert any image URL (cross-origin or not) to a base64 data URI.
  // Tries fetch+blob first; falls back to canvas-from-loaded-img which works for any
  // already-rendered <img> regardless of CORS (as long as server allows crossOrigin attr).
  const toBase64 = (url) => new Promise((resolve) => {
    if (!url) return resolve('');
    if (url.startsWith('data:')) return resolve(url);
    fetch(url, { mode: 'cors' })
      .then(res => { if (!res.ok) throw new Error('fetch failed'); return res.blob(); })
      .then(blob => {
        const fr = new FileReader();
        fr.onloadend = () => resolve(fr.result);
        fr.onerror = () => fallbackCanvas(url, resolve);
        fr.readAsDataURL(blob);
      })
      .catch(() => fallbackCanvas(url, resolve));
  });

  // Canvas fallback — load the image with crossOrigin attribute, draw to canvas, export
  const fallbackCanvas = (url, resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch (e) { resolve(url); }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  };

  // Pre-load logo as base64 on mount so html2canvas can always read it
  useEffect(() => {
    let mounted = true;
    if (company.logoUrl && !company.logoUrl.startsWith('data:')) {
      toBase64(company.logoUrl).then(b64 => { if (mounted) setLogoSrc(b64); });
    } else {
      setLogoSrc(company.logoUrl);
    }
    return () => { mounted = false; };
  }, [company.logoUrl]);

  const subtotal   = bill.subtotal   ?? (bill.rows || []).reduce((s, r) => s + calcAmount(r), 0);
  // Prefer the rate stored on the bill (snapshot at generation), fall back to current company profile
  const cgstRate   = bill.cgstRate ?? parseFloat(company.cgst) ?? 9;
  const sgstRate   = bill.sgstRate ?? parseFloat(company.sgst) ?? 9;
  
  // Calculate tax based on bill type
  let cgst = 0;
  let sgst = 0;
  let grandTotal = subtotal;
  
  if (bill.type === 'tax') {
    // Tax Bill: Calculate CGST and SGST
    cgst = bill.cgst ?? (subtotal * cgstRate / 100);
    sgst = bill.sgst ?? (subtotal * sgstRate / 100);
    grandTotal = bill.grandTotal ?? bill.total ?? (subtotal + cgst + sgst);
  } else {
    // Cash Bill: No tax
    cgst = 0;
    sgst = 0;
    grandTotal = bill.grandTotal ?? bill.total ?? subtotal;
  }
  
  const amtWords = numberToWords(Math.floor(grandTotal));

  // Render a description with the {LOCATION} placeholder (or the bare location word) highlighted in red.
  // Handles legacy bills (no template) by searching for the stored `location` string and wrapping it.
  const renderDescriptionWithHighlight = (row) => {
    const desc = row?.description || '—';
    const loc  = row?.location;
    if (!loc) return desc;
    const parts = desc.split(new RegExp(`(${loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === loc.toLowerCase()
        ? <span key={i} style={{ color: '#cc0000', fontWeight: 700 }}>{part}</span>
        : <React.Fragment key={i}>{part}</React.Fragment>
    );
  };

  const handlePrint = () => window.print();

  const handlePDF = () => {
    setGeneratingPDF(true);
    import('html2pdf.js').then(({ default: html2pdf }) => {
      const billNum = bill.billNumber?.replace('BILL-', '').replace('EPS', '') || '001';
      const billType = bill.type === 'tax' ? 'TaxInvoice' : 'CashBill';
      
      const element = invoiceRef.current;
      const clone = element.cloneNode(true);
      
      // Adjust for PDF - ensure it fits on one page and is centered
      clone.style.padding = '0';
      clone.style.boxShadow = 'none';
      clone.style.width = '180mm';  // Content width
      clone.style.minHeight = 'auto';  // Let content determine height
      clone.style.maxHeight = '267mm';  // Max height to fit A4
      clone.style.margin = 'auto';  // Center horizontally
      clone.style.display = 'flex';
      clone.style.flexDirection = 'column';
      clone.style.justifyContent = 'center';  // Center vertically
      
      // Reduce spacing slightly for PDF to ensure single page fit
      const tables = clone.querySelectorAll('table');
      tables.forEach(table => {
        table.style.marginBottom = '2mm';
      });
      
      // Reduce cell padding slightly for PDF
      const cells = clone.querySelectorAll('td');
      cells.forEach(cell => {
        const currentPadding = cell.style.padding || '12px';
        if (currentPadding.includes('px')) {
          const paddingValue = parseInt(currentPadding);
          cell.style.padding = `${Math.max(6, paddingValue - 4)}px`;
        }
      });
      
      html2pdf()
        .set({
          margin: [15, 15, 15, 15],  // 15mm margins
          filename: `${billType}_${billNum}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { 
            scale: 2, 
            useCORS: true, 
            allowTaint: true, 
            logging: false, 
            backgroundColor: '#ffffff',
            windowWidth: 794,  // A4 width in pixels at 96 DPI
            windowHeight: 1123  // A4 height in pixels at 96 DPI
          },
          jsPDF: { 
            unit: 'mm', 
            format: 'a4', 
            orientation: 'portrait',
            compress: true
          },
          pagebreak: { mode: 'avoid-all' }  // Avoid page breaks
        })
        .from(clone)
        .save()
        .then(() => setGeneratingPDF(false))
        .catch(err => {
          console.error('PDF generation error:', err);
          alert('PDF generation failed. Please try again.');
          setGeneratingPDF(false);
        });
    }).catch(err => {
      console.error('Failed to load html2pdf:', err);
      alert('PDF library failed to load. Please refresh and try again.');
      setGeneratingPDF(false);
    });
  };

  // Phone string helper
  const phones = [company.phone1, company.phone2, company.phone3].filter(Boolean).join(' / ');

  // Table base style
  const tbl = { width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50 overflow-y-auto py-6 px-4 no-print">
      {/* Floating action bar */}
      <div className="fixed top-4 right-4 flex flex-wrap gap-2 z-[60] no-print">
        <button data-testid="edit-invoice-button" onClick={handleEdit}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 shadow-lg transition-colors">
          <Pencil size={15} /> Edit
        </button>
        <button data-testid="print-invoice-button" onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-50 shadow-lg transition-colors">
          <Printer size={15} /> {t(language, 'print')}
        </button>
        <button data-testid="download-pdf-button" onClick={handlePDF} disabled={generatingPDF}
          className="flex items-center gap-2 px-4 py-2 bg-green-700 text-white rounded-xl text-sm font-semibold hover:bg-green-800 shadow-lg transition-colors disabled:opacity-60">
          <Download size={15} /> {generatingPDF ? 'Generating PDF...' : 'Download PDF'}
        </button>
        <button data-testid="close-invoice-button" onClick={onClose}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 shadow-lg transition-colors">
          <X size={15} /> {t(language, 'close')}
        </button>
      </div>

      {/* ─────────────── INVOICE BODY (A4 Size: 210mm x 297mm) - CASH BILL FORMAT ─────────────── */}
      <div id="invoice-print-area" ref={invoiceRef}
        style={{ 
          background: '#fff', 
          width: '210mm',
          minHeight: '297mm',
          maxWidth: '210mm',
          margin: '0 auto',
          padding: '12mm',  // Reduced from 15mm for better fit
          boxSizing: 'border-box',
          fontFamily: 'Arial, sans-serif', 
          fontSize: '11px',  // Reduced from 12px for better fit
          color: '#000',
          boxShadow: '0 0 10px rgba(0,0,0,0.1)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'  // Center content vertically
        }}>

        {/* ── Header: CASH BILL / TAX INVOICE Title ── */}
        <table style={{ ...tbl, marginBottom: '2mm' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', fontSize: '18px', color: '#2d5016', padding: '8px', letterSpacing: '2px' }) }} colSpan={2}>
                {bill.type === 'tax' ? 'TAX INVOICE' : 'CASH BILL'}
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Logo + Company Details ── */}
        <table style={{ ...tbl, marginBottom: '2mm' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '20%', textAlign: 'center', verticalAlign: 'middle', padding: '10px' }) }}>
                {logoSrc && (
                  <img src={logoSrc} alt="Logo" data-pdf-logo
                    style={{ width: '100px', height: '100px', objectFit: 'contain' }} />
                )}
              </td>
              <td style={{ ...cell({ width: '80%', verticalAlign: 'top', padding: '10px' }) }}>
                <div style={{ fontWeight: 'bold', fontSize: '20px', marginBottom: '6px', color: '#2d5016' }}>ECO PEST SOLUTIONS</div>
                <div style={{ fontSize: '11px', lineHeight: '1.6' }}>
                  <div><strong>Address:</strong> {company.address || 'No. 281, 3rd Floor, 3rd Main, 4th Cross, B-Block, Vijayanandanagar, Nandini Layout Post, Bangalore-560096.'}</div>
                  <div><strong>Mobile No:</strong> {phones || '9731066971 / 9481566971 / 9663996594'}</div>
                  <div><strong>E Mail ID:</strong> {company.email || 'mge.ecopestsolutions@gmail.com'}</div>
                  <div><strong>Website:</strong> {company.website || 'www.ecopestsolutions.org'}</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Customer Info (Left) + Invoice Details (Right) ── */}
        <table style={{ ...tbl, marginBottom: '2mm' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', width: '50%', background: '#f5f5f5', padding: '8px', fontSize: '12px' }) }}>
                CUSTOMER NAME & ADDRESS
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', width: '25%', background: '#f5f5f5', padding: '8px', fontSize: '12px' }) }}>
                Invoice No:
              </td>
              <td style={{ ...cell({ width: '25%', background: '#f5f5f5', fontWeight: 'bold', padding: '8px', fontSize: '12px' }) }}>
                {bill.billNumber}
              </td>
            </tr>
            <tr>
              <td rowSpan={11} style={{ ...cell({ verticalAlign: 'top', padding: '10px', lineHeight: '1.6' }) }}>
                <div style={{ fontSize: '12px', marginBottom: '4px' }}><strong>M/S.</strong></div>
                <div style={{ fontSize: '12px', marginBottom: '8px' }}>{bill.customerName}</div>
                {bill.customerAddress && (
                  <div style={{ fontSize: '11px' }}>{bill.customerAddress}</div>
                )}
              </td>
              <td style={{ ...cell({ padding: '8px' }) }}>Invoice Date:</td>
              <td style={{ ...cell({ padding: '8px' }) }}>{bill.date}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '8px' }) }}>P.O No:</td>
              <td style={{ ...cell({ padding: '8px' }) }}>{bill.poNumber || ''}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '8px' }) }}>P O Date:</td>
              <td style={{ ...cell({ padding: '8px' }) }}>{bill.poDate || ''}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '8px' }) }}>GST No:</td>
              <td style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>{company.gstNumber}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '8px' }) }}>SAC No:</td>
              <td style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>{company.sacCode}</td>
            </tr>
            <tr>
              <td colSpan={2} style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>
                BANK HOLDER – {company.bankHolder || 'ECO PEST SOLUTIONS'}
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>
                BANK NAME – {company.bankName || 'State Bank of India'}
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>
                BANK ACCOUNT NO – {company.bankAccount || '43207089599'}
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>
                IFSC CODE – {company.ifscCode || 'SBIN0040257'}
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ ...cell({ padding: '8px', fontWeight: 'bold' }) }}>
                MICR CODE - {company.micrCode || '560002405'}
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Service Table ── */}
        <table style={{ ...tbl, marginBottom: '2mm' }}>
          <thead>
            <tr style={{ background: '#f0f0f0' }}>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '8%', padding: '8px 6px', fontSize: '12px' }) }}>
                SL<br />No.
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '52%', padding: '8px', fontSize: '12px' }) }}>
                Description of service
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '15%', padding: '8px 6px', fontSize: '12px' }) }}>
                No of Visit<br />& Qty
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '13%', padding: '8px 6px', fontSize: '12px' }) }}>
                Rate Per<br />Visit & Qty
              </td>
              <td colSpan={2} style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', padding: '8px 6px', fontSize: '12px' }) }}>
                Amount
              </td>
            </tr>
            <tr style={{ background: '#f0f0f0' }}>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', padding: '6px', fontSize: '11px' }) }} colSpan={4}>
                PEST CONTROL SERVICE
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '8%', padding: '6px', fontSize: '11px' }) }}>Rs</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '4%', padding: '6px', fontSize: '11px' }) }}>Ps</td>
            </tr>
          </thead>
          <tbody>
            {(bill.rows || []).map((row, idx) => {
              const a = fmtAmt(calcAmount(row));
              const visitLabel = row.visitType || row.visits || 'Per Service';
              return (
                <tr key={idx}>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'top', padding: '8px 6px' }) }}>
                    {idx + 1}.
                  </td>
                  <td style={{ ...cell({ verticalAlign: 'top', padding: '8px', lineHeight: '1.5' }) }}>
                    {row.description || '—'}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'top', padding: '8px 6px' }) }}>
                    {visitLabel}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'top', padding: '8px 6px' }) }}>
                    Rs {(parseFloat(row.rate) || 0).toLocaleString('en-IN')}/-
                  </td>
                  <td style={{ ...cell({ textAlign: 'right', verticalAlign: 'top', fontWeight: '600', padding: '8px 6px' }) }}>
                    {a.rs}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'top', padding: '8px 6px' }) }}>
                    {a.ps}
                  </td>
                </tr>
              );
            })}
            {/* Empty filler rows */}
            {(bill.rows || []).length < 2 && Array.from({ length: 2 - (bill.rows || []).length }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ ...cell({ height: '40px', padding: '8px 6px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {(() => {
              const tot = fmtAmt(subtotal);
              const cg  = fmtAmt(cgst);
              const sg  = fmtAmt(sgst);
              const gt  = fmtAmt(grandTotal);
              return (
                <>
                  <tr>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px', fontSize: '13px' }) }} colSpan={4}>
                      TOTAL
                    </td>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px', fontSize: '13px' }) }}>
                      {tot.rs}
                    </td>
                    <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px' }) }}>
                      {tot.ps}
                    </td>
                  </tr>
                  
                  {/* Show tax rows only for Tax Bill */}
                  {bill.type === 'tax' && (
                    <>
                      <tr>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff9f0', padding: '10px 8px', fontSize: '12px' }) }} colSpan={4}>
                          CGST {cgstRate}%
                        </td>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff9f0', padding: '10px 8px', fontSize: '12px' }) }}>
                          {cg.rs}
                        </td>
                        <td style={{ ...cell({ textAlign: 'center', background: '#fff9f0', padding: '10px 8px' }) }}>
                          {cg.ps}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff9f0', padding: '10px 8px', fontSize: '12px' }) }} colSpan={4}>
                          SGST {sgstRate}%
                        </td>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff9f0', padding: '10px 8px', fontSize: '12px' }) }}>
                          {sg.rs}
                        </td>
                        <td style={{ ...cell({ textAlign: 'center', background: '#fff9f0', padding: '10px 8px' }) }}>
                          {sg.ps}
                        </td>
                      </tr>
                    </>
                  )}
                  
                  <tr>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#e8f5e9', padding: '10px 8px', fontSize: '13px' }) }} colSpan={4}>
                      GRAND TOTAL
                    </td>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#e8f5e9', padding: '10px 8px', fontSize: '13px' }) }}>
                      {gt.rs}
                    </td>
                    <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', background: '#e8f5e9', padding: '10px 8px' }) }}>
                      {gt.ps}
                    </td>
                  </tr>
                </>
              );
            })()}
          </tfoot>
        </table>

        {/* ── Amount in Words ── */}
        <table style={{ ...tbl, marginBottom: '2mm' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', padding: '10px', fontSize: '12px' }) }}>
                Total Amount In Words: <span style={{ fontWeight: 'normal' }}>{amtWords} Only</span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Footer: Terms & Conditions | Signature ── */}
        <table style={tbl}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '60%', verticalAlign: 'top', padding: '10px' }) }}>
                <div style={{ fontWeight: 'bold', marginBottom: '6px', textDecoration: 'underline', fontSize: '12px' }}>
                  Terms & Conditions
                </div>
                {TERMS.map((t, i) => (
                  <div key={i} style={{ marginBottom: '3px', fontSize: '10px', lineHeight: '1.5' }}>{t}</div>
                ))}
              </td>
              <td style={{ ...cell({ width: '40%', textAlign: 'center', verticalAlign: 'bottom', padding: '10px' }) }}>
                <div style={{ fontWeight: 'bold', marginBottom: '50px', fontSize: '12px' }}>
                  For Eco Pest Solutions
                </div>
                <div style={{ borderTop: '1px solid #000', paddingTop: '6px', fontWeight: 'bold', fontSize: '11px' }}>
                  Authorized Signature
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
