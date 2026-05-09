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
  const cgst       = bill.cgst       ?? 0;
  const sgst       = bill.sgst       ?? 0;
  // Prefer the rate stored on the bill (snapshot at generation), fall back to current company profile
  const cgstRate   = bill.cgstRate ?? parseFloat(company.cgst) ?? 9;
  const sgstRate   = bill.sgstRate ?? parseFloat(company.sgst) ?? 9;
  const grandTotal = bill.grandTotal ?? bill.total ?? subtotal;
  const amtWords   = numberToWords(Math.floor(grandTotal));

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
    // Use synchronous-style chain so the download is triggered within the same tick
    import('html2pdf.js').then(({ default: html2pdf }) => {
      const billNum = bill.billNumber?.replace('BILL-', '') || '001';
      
      // Get the invoice element
      const element = invoiceRef.current;
      
      // Clone the element to avoid modifying the display
      const clone = element.cloneNode(true);
      
      // Temporarily remove padding for PDF (we'll use margin instead)
      clone.style.padding = '0';
      clone.style.boxShadow = 'none';
      clone.style.width = '186mm';  // A4 width minus margins (210mm - 12mm * 2)
      clone.style.minHeight = '273mm';  // A4 height minus margins (297mm - 12mm * 2)
      
      html2pdf()
        .set({
          margin: [12, 12, 12, 12],  // 12mm margins on all sides
          filename: `Invoice_${billNum}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { 
            scale: 2, 
            useCORS: true, 
            allowTaint: true, 
            logging: false, 
            backgroundColor: '#ffffff',
            width: element.scrollWidth,
            windowWidth: element.scrollWidth
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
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

      {/* ─────────────── INVOICE BODY (A4 Size: 210mm x 297mm) ─────────────── */}
      <div id="invoice-print-area" ref={invoiceRef}
        style={{ 
          background: '#fff', 
          width: '210mm',  // A4 width
          minHeight: '297mm',  // A4 height
          maxWidth: '210mm',
          margin: '0 auto',
          padding: '12mm',  // Increased padding from 10mm
          boxSizing: 'border-box',
          fontFamily: 'Arial, sans-serif', 
          fontSize: '12px',  // Increased base font from 11px
          color: '#000',
          boxShadow: '0 0 10px rgba(0,0,0,0.1)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'  // Distribute content evenly
        }}>

        {/* ── Row 1: ORIGINAL COPY | TAX INVOICE ── */}
        <table style={{ ...tbl, marginBottom: '8px' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', width: '33%', fontSize: '13px', padding: '10px' }) }}>ORIGINAL COPY</td>
              <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', fontSize: '18px', letterSpacing: '1.5px', width: '34%', padding: '12px' }) }}>TAX INVOICE</td>
              <td style={{ ...cell({ width: '33%', padding: '10px' }) }}></td>
            </tr>
          </tbody>
        </table>

        {/* ── Row 2: Logo + Company Details ── */}
        <table style={{ ...tbl, marginBottom: '8px' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '15%', textAlign: 'center', verticalAlign: 'middle', padding: '12px' }) }}>
                {logoSrc && (
                  <img src={logoSrc} alt="Logo" data-pdf-logo
                    style={{ width: '100px', height: '100px', objectFit: 'contain' }} />
                )}
              </td>
              <td style={{ ...cell({ width: '85%', verticalAlign: 'top', lineHeight: '1.8', padding: '12px' }) }}>
                <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '6px' }}>{company.name}</div>
                <div style={{ whiteSpace: 'pre-line', fontSize: '12px', marginBottom: '3px' }}>Address: {company.address || ''}</div>
                <div style={{ fontSize: '12px', marginBottom: '3px' }}>Mobile No: {phones}</div>
                <div style={{ fontSize: '12px', marginBottom: '3px' }}>E Mail ID: {company.email}</div>
                <div style={{ fontSize: '12px' }}>Website: {company.website}</div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Row 3: Customer Info (left) + Invoice Details (right) ── */}
        <table style={{ ...tbl, marginBottom: '8px' }}>
          <tbody>
            {/* Header row */}
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', width: '50%', background: '#f5f5f5', padding: '10px', fontSize: '13px' }) }}>CUSTOMER NAME &amp; ADDRESS</td>
              <td style={{ ...cell({ fontWeight: 'bold', width: '28%', background: '#f5f5f5', padding: '10px', fontSize: '13px' }) }}>Invoice No:</td>
              <td style={{ ...cell({ width: '22%', background: '#f5f5f5', fontWeight: 'bold', padding: '10px', fontSize: '13px' }) }}>{bill.billNumber}</td>
            </tr>
            {/* Customer address rows with invoice fields */}
            <tr>
              <td rowSpan={9} style={{ ...cell({ verticalAlign: 'top', lineHeight: '2.0', padding: '12px' }) }}>
                <div style={{ fontSize: '12px' }}><strong>M/S.</strong></div>
                <div style={{ fontSize: '12px' }}>To,</div>
                <div style={{ fontWeight: 'bold', fontSize: '13px', marginTop: '6px' }}>{bill.customerName}</div>
                {bill.customerAddress && (
                  <div style={{ marginTop: '4px', fontSize: '12px' }}>{bill.customerAddress}</div>
                )}
                {bill.customerPhone && (
                  <div style={{ marginTop: '4px', fontSize: '12px' }}>Ph: {bill.customerPhone}</div>
                )}
                <div style={{ marginTop: '15px', fontSize: '12px' }}>
                  <strong>CUSTOMER GST N:</strong> {bill.customerGst || ''}
                </div>
              </td>
              <td style={{ ...cell({ padding: '10px' }) }}>Invoice Date:</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{bill.date}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>P.O No:</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{bill.poNumber || ''}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>P.O Date:</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{bill.poDate || ''}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>GST No</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{company.gstNumber}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>SAC No.</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{company.sacCode}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', color: '#cc0000', padding: '10px' }) }}>BANK HOLDER</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{company.bankHolder}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>BANK.</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{company.bankName}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>BANK ACL</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{company.bankAccount}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '10px' }) }}>IFSC CODE -</td>
              <td style={{ ...cell({ padding: '10px' }) }}>{company.ifscCode}</td>
            </tr>
          </tbody>
        </table>

        {/* MICR row below */}
        <table style={{ ...tbl, marginBottom: '10px' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '50%', verticalAlign: 'top', padding: '10px' }) }}></td>
              <td style={{ ...cell({ width: '28%', padding: '10px' }) }}>MICR (</td>
              <td style={{ ...cell({ width: '22%', padding: '10px' }) }}>{company.micrCode}</td>
            </tr>
          </tbody>
        </table>

        {/* ── Service Table ── */}
        <table style={{ ...tbl, marginBottom: '10px' }}>
          <thead>
            <tr style={{ background: '#f0f0f0' }}>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '6%', padding: '12px 8px', fontSize: '13px' }) }}>SL<br />No.</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '46%', padding: '12px 10px', fontSize: '13px' }) }}>Description of service</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '14%', padding: '12px 8px', fontSize: '13px' }) }}>Type of<br />Visit</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '12%', padding: '12px 8px', fontSize: '13px' }) }}>Rate Per<br />Visit / Service</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '8%', padding: '12px 8px', fontSize: '13px' }) }}>Qty /<br />Services</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '8%', padding: '12px 8px', fontSize: '13px' }) }}>Amount<br />Rs</td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '6%', padding: '12px 8px', fontSize: '13px' }) }}>Ps</td>
            </tr>
          </thead>
          <tbody>
            {(bill.rows || []).map((row, idx) => {
              const a = fmtAmt(calcAmount(row));
              const visitLabel = row.visitType || row.visits || 'Per Visit';
              return (
                <tr key={idx}>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '10px 8px' }) }}>{idx + 1}.</td>
                  <td style={{ ...cell({ verticalAlign: 'top', minHeight: '70px', padding: '12px 10px' }) }}>
                    {row.description ? renderDescriptionWithHighlight(row) : '—'}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '10px 8px' }) }}>{visitLabel}</td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '10px 8px' }) }}>
                    Rs {(parseFloat(row.rate) || 0).toLocaleString('en-IN')}/-
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '10px 8px' }) }}>{row.qty || 1}</td>
                  <td style={{ ...cell({ textAlign: 'right', verticalAlign: 'middle', fontWeight: '600', padding: '10px 8px' }) }}>{a.rs}</td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '10px 8px' }) }}>{a.ps}</td>
                </tr>
              );
            })}
            {/* Empty filler rows */}
            {(bill.rows || []).length < 3 && Array.from({ length: 3 - (bill.rows || []).length }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ ...cell({ height: '40px', padding: '10px 8px' }) }}></td>
                <td style={{ ...cell({ padding: '10px' }) }}></td>
                <td style={{ ...cell({ padding: '10px' }) }}></td>
                <td style={{ ...cell({ padding: '10px' }) }}></td>
                <td style={{ ...cell({ padding: '10px' }) }}></td>
                <td style={{ ...cell({ padding: '10px' }) }}></td>
                <td style={{ ...cell({ padding: '10px' }) }}></td>
              </tr>
            ))}
          </tbody>
          {/* Totals */}
          <tfoot>
            {(() => {
              const tot = fmtAmt(subtotal);
              const cg  = fmtAmt(cgst);
              const sg  = fmtAmt(sgst);
              const gt  = fmtAmt(grandTotal);
              return (
                <>
                  <tr>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9' }) }} colSpan={5}>TOTAL</td>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: '700', background: '#f9f9f9' }) }}>{tot.rs}</td>
                    <td style={{ ...cell({ textAlign: 'center', background: '#f9f9f9' }) }}>{tot.ps}</td>
                  </tr>
                  {bill.type === 'tax' ? (
                    <>
                      <tr>
                        <td style={cell({ textAlign: 'right', background: '#fff9f0' })} colSpan={5}>CGST {cgstRate}%</td>
                        <td style={cell({ textAlign: 'right', background: '#fff9f0' })}>{cg.rs}</td>
                        <td style={cell({ textAlign: 'center', background: '#fff9f0' })}>{cg.ps}</td>
                      </tr>
                      <tr>
                        <td style={cell({ textAlign: 'right', background: '#fff9f0' })} colSpan={5}>SGST {sgstRate}%</td>
                        <td style={cell({ textAlign: 'right', background: '#fff9f0' })}>{sg.rs}</td>
                        <td style={cell({ textAlign: 'center', background: '#fff9f0' })}>{sg.ps}</td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td style={cell({ background: '#fff', color: '#666', fontSize: '10px', textAlign: 'center' })} colSpan={7}>
                        (Cashless Bill — No GST Applied)
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#e8f5e9', fontSize: '12px' }) }} colSpan={5}>
                      GRAND TOTAL
                    </td>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#e8f5e9', fontSize: '12px' }) }}>{gt.rs}</td>
                    <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', background: '#e8f5e9' }) }}>{gt.ps}</td>
                  </tr>
                </>
              );
            })()}
          </tfoot>
        </table>

        {/* ── Amount in Words ── */}
        <table style={{ ...tbl, marginBottom: '10px' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', padding: '12px', fontSize: '13px' }) }}>
                Total Amount In Words: &nbsp;
                <span style={{ fontWeight: 'normal' }}>{amtWords} Only</span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Footer: Terms & Conditions | Signature ── */}
        <table style={tbl}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '60%', verticalAlign: 'top', padding: '12px' }) }}>
                <div style={{ fontWeight: 'bold', marginBottom: '8px', textDecoration: 'underline', fontSize: '13px' }}>Terms &amp; Conditions</div>
                {TERMS.map((t, i) => (
                  <div key={i} style={{ marginBottom: '5px', fontSize: '11px', lineHeight: '1.6' }}>{t}</div>
                ))}
              </td>
              <td style={{ ...cell({ width: '40%', textAlign: 'center', verticalAlign: 'bottom', padding: '12px' }) }}>
                <div style={{ fontWeight: 'bold', marginBottom: '50px', fontSize: '13px' }}>For {company.name}</div>
                <div style={{ borderTop: '1px solid #000', paddingTop: '8px', fontWeight: 'bold', fontSize: '12px' }}>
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
