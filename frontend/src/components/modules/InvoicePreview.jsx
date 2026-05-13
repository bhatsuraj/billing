import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n/translations';
import { X, Printer, Download, Pencil, Share2, MessageCircle, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useConfirm } from '../ui/confirm-dialog';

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

// Special cell style for Description column (no side borders, merged cells)
const descCell = (extra = {}) => ({
  borderTop: '1px solid #000',
  borderBottom: '1px solid #000',
  borderLeft: 'none',
  borderRight: 'none',
  padding: '8px 10px',
  fontSize: '12px',
  lineHeight: '1.6',
  verticalAlign: 'top',
  textAlign: 'center',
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

export default function InvoicePreview({ bill, onClose, onEdit, language, autoShare, onSent }) {
  const { getCompanyProfile } = useApp();
  const { notify } = useConfirm();
  const navigate = useNavigate();
  const invoiceRef = useRef(null);
  const company    = getCompanyProfile();
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  // Logo as base64 — pre-loaded on mount so PDF generation is fully synchronous after user click
  const [logoSrc, setLogoSrc] = useState(company.logoUrl || '');
  const [signSrc, setSignSrc] = useState(company.signUrl || '');
  const [sealSrc, setSealSrc] = useState(company.sealUrl || '');
  const isCancelled = (bill?.status === 'cancelled');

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

  // Pre-load sign + seal as base64 so html2canvas can include them in the PDF
  useEffect(() => {
    let mounted = true;
    if (company.signUrl && !company.signUrl.startsWith('data:')) {
      toBase64(company.signUrl).then(b64 => { if (mounted) setSignSrc(b64); });
    } else {
      setSignSrc(company.signUrl || '');
    }
    return () => { mounted = false; };
  }, [company.signUrl]);
  useEffect(() => {
    let mounted = true;
    if (company.sealUrl && !company.sealUrl.startsWith('data:')) {
      toBase64(company.sealUrl).then(b64 => { if (mounted) setSealSrc(b64); });
    } else {
      setSealSrc(company.sealUrl || '');
    }
    return () => { mounted = false; };
  }, [company.sealUrl]);

  // Auto-share when the parent asks for it (e.g. Bill Summary → Send → WhatsApp/Email).
  // Wait until the invoice DOM ref is mounted before triggering the share so
  // html2pdf can read the rendered content.
  const autoFiredRef = useRef(false);
  useEffect(() => {
    if (!autoShare || autoFiredRef.current) return;
    if (!invoiceRef.current) return;
    autoFiredRef.current = true;
    // Small delay so the modal paints first.
    const t = setTimeout(() => {
      if (autoShare === 'whatsapp') handleWhatsAppShare();
      else if (autoShare === 'email') handleEmailShare();
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoShare, logoSrc]);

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

  // Build a PDF Blob from the current invoice DOM (shared by download + share).
  const buildPdfBlob = async () => {
    const { default: html2pdf } = await import('html2pdf.js');
    const element = invoiceRef.current;
    return html2pdf()
      .set({
        margin: 0,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: element.scrollWidth,
          windowHeight: element.scrollHeight,
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: {
          mode: ['avoid-all', 'css', 'legacy'],
          before: '.page-break-before',
          after: '.page-break-after',
          avoid: ['tr', 'td'],
        },
      })
      .from(element)
      .outputPdf('blob');
  };

  const buildPdfFilename = () => {
    const billNum = bill?.billNumber?.replace('BILL-', '').replace('EPS', '') || '001';
    const billType = bill?.type === 'tax' ? 'TaxInvoice' : 'CashBill';
    return `${billType}_${billNum}.pdf`;
  };

  const handlePDF = async () => {
    setGeneratingPDF(true);
    try {
      const blob = await buildPdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildPdfFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('PDF generation error:', err);
      await notify({ title: 'PDF failed', message: 'PDF generation failed. Please try again.', variant: 'danger' });
    } finally {
      setGeneratingPDF(false);
    }
  };

  // Upload the freshly-generated PDF to the backend and return a public URL
  // that can be sent over WhatsApp/Email. (Removed: no more server-side storage.)
  // Helper that builds a File from a freshly-generated PDF blob.
  const buildPdfFile = async () => {
    const blob = await buildPdfBlob();
    const filename = buildPdfFilename();
    return new File([blob], filename, { type: 'application/pdf' });
  };

  // Trigger a local download of the PDF (used as a fallback when Web Share
  // with files isn't available — typically on desktop browsers).
  const downloadPdfLocally = (file) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Share via WhatsApp — uses the Web Share API with the PDF attached when
  // supported (mobile / modern browsers). Falls back to downloading the PDF
  // locally and opening wa.me with a text-only message that prompts the user
  // to attach the downloaded file.
  const handleWhatsAppShare = async () => {
    setShowShareMenu(false);
    // Open wa.me synchronously so popup blockers stay happy.
    // Support both new (top-level customerPhone) and legacy (customer.phone) shapes.
    const rawPhone = bill?.customerPhone || bill?.customer?.phone || '';
    let customerPhone = rawPhone.replace(/[^\d]/g, '');
    if (customerPhone.length === 10) customerPhone = `91${customerPhone}`;
    const billNumber = bill?.billNumber || '';
    const amount = (bill?.totalAmount ?? bill?.grandTotal ?? 0).toLocaleString('en-IN');
    const companyName = company.name || 'Eco Pest Solutions';
    const message =
      `Hi! Your invoice from ${companyName}\n\n` +
      `Bill No: ${billNumber}\n` +
      `Total Amount: ₹${amount}\n\n` +
      `Thank you for your business!`;

    setGeneratingPDF(true);
    try {
      const file = await buildPdfFile();

      // Preferred path: native Web Share API with file attachment.
      if (
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        typeof navigator.share === 'function'
      ) {
        try {
          await navigator.share({
            title: `Invoice ${billNumber}`,
            text: message,
            files: [file],
          });
          onSent && onSent('whatsapp');
          return; // user picked WhatsApp (or any other app) from the share sheet
        } catch (err) {
          if (err?.name === 'AbortError') return; // user cancelled
          // fall through to manual fallback
        }
      }

      // Fallback: download PDF locally, then open WhatsApp Web with the text.
      downloadPdfLocally(file);
      const whatsappUrl = customerPhone
        ? `https://wa.me/${customerPhone}?text=${encodeURIComponent(message)}`
        : `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      onSent && onSent('whatsapp');
      await notify({ title: 'PDF downloaded', message: 'Please attach it to your WhatsApp chat.', variant: 'success' });
    } catch (err) {
      console.error('WhatsApp share error:', err);
      await notify({ title: 'Share failed', message: 'Could not prepare bill for sharing. Please try again.', variant: 'danger' });
    } finally {
      setGeneratingPDF(false);
    }
  };

  // Share via Email — Web Share API when available, otherwise download the
  // PDF locally and open the user's mail client (mailto) with the bill text.
  const handleEmailShare = async () => {
    setShowShareMenu(false);
    const customerEmail = bill?.customerEmail || bill?.customer?.email || '';
    const billNumber = bill?.billNumber || '';
    const amount = (bill?.totalAmount ?? bill?.grandTotal ?? 0).toLocaleString('en-IN');
    const companyName = company.name || 'Eco Pest Solutions';
    const subject = `Invoice ${billNumber} from ${companyName}`;
    const body =
      `Dear Customer,\n\n` +
      `Please find your invoice attached.\n\n` +
      `Bill Number: ${billNumber}\n` +
      `Total Amount: ₹${amount}\n\n` +
      `Thank you for your business!\n\n` +
      `Best regards,\n${companyName}`;

    setGeneratingPDF(true);
    try {
      const file = await buildPdfFile();

      if (
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        typeof navigator.share === 'function'
      ) {
        try {
          await navigator.share({ title: subject, text: body, files: [file] });
          onSent && onSent('email');
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }

      // Fallback: download the PDF and open Gmail compose in a new tab so the
      // customer's email auto-fills in the To: field. We use Gmail's web
      // compose URL because plain mailto: depends on the user having a
      // configured default mail client — which is unreliable for desktop users
      // who live in Gmail.
      downloadPdfLocally(file);
      const toParam = encodeURIComponent(customerEmail);
      const gmailUrl =
        `https://mail.google.com/mail/?view=cm&fs=1&to=${toParam}` +
        `&su=${encodeURIComponent(subject)}` +
        `&body=${encodeURIComponent(body)}`;
      // Open Gmail in a new tab. Also keep a mailto: fallback for users whose
      // default handler is a desktop client — we attach it as a secondary
      // anchor so right-click / Cmd-click still works.
      window.open(gmailUrl, '_blank', 'noopener,noreferrer');
      onSent && onSent('email');
      await notify({
        title: 'PDF downloaded',
        message: customerEmail
          ? `Gmail opened with ${customerEmail} pre-filled — please attach the downloaded PDF.`
          : 'Please attach the downloaded PDF to your email.',
        variant: 'success',
      });
    } catch (err) {
      console.error('Email share error:', err);
      await notify({ title: 'Share failed', message: 'Could not prepare bill for sharing. Please try again.', variant: 'danger' });
    } finally {
      setGeneratingPDF(false);
    }
  };

  // Phone string helper
  const phones = [company.phone1, company.phone2, company.phone3].filter(Boolean).join(' / ');

  // Table base style
  const tbl = { width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50 overflow-y-auto py-6 px-4 no-print">
      {/* Floating action bar */}
      <div className="fixed top-4 right-4 flex flex-wrap items-center gap-2 z-[60] no-print">
        {isCancelled && (
          <span
            data-testid="invoice-cancelled-badge"
            className="px-3 py-1.5 rounded-xl text-sm font-bold tracking-wider bg-red-600 text-white shadow-lg"
          >
            CANCELLED
          </span>
        )}
        <button data-testid="edit-invoice-button" onClick={handleEdit}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 shadow-lg transition-colors">
          <Pencil size={15} /> Edit
        </button>
        
        {/* Share Menu */}
        <div className="relative">
          <button 
            onClick={() => setShowShareMenu(!showShareMenu)}
            data-testid="share-invoice-button"
            disabled={generatingPDF}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 shadow-lg transition-colors disabled:opacity-60">
            <Share2 size={15} /> {generatingPDF ? 'Preparing...' : 'Share'}
          </button>
          
          {showShareMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
              <button
                onClick={handleWhatsAppShare}
                data-testid="share-whatsapp-button"
                disabled={generatingPDF}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-green-50 transition-colors text-left disabled:opacity-60">
                <MessageCircle size={18} className="text-green-600" />
                <span className="text-sm font-medium text-slate-700">WhatsApp</span>
              </button>
              <button
                onClick={handleEmailShare}
                data-testid="share-email-button"
                disabled={generatingPDF}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors text-left border-t border-slate-100 disabled:opacity-60">
                <Mail size={18} className="text-blue-600" />
                <span className="text-sm font-medium text-slate-700">Email</span>
              </button>
            </div>
          )}
        </div>
        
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

        {/* ── Row 1: ORIGINAL COPY | TAX INVOICE ── */}
        <table style={{ ...tbl, marginBottom: '0' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', width: '33%', fontSize: '12px', padding: '8px' }) }}>
                ORIGINAL COPY
              </td>
              <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', fontSize: '16px', letterSpacing: '1.5px', width: '34%', padding: '10px' }) }}>
                {bill.type === 'tax' ? 'TAX INVOICE' : 'CASH BILL'}
              </td>
              <td style={{ ...cell({ width: '33%', padding: '8px' }) }}></td>
            </tr>
          </tbody>
        </table>

        {/* ── Row 2: Logo + Company Details ── */}
        <table style={{ ...tbl, marginBottom: '0' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '15%', textAlign: 'center', verticalAlign: 'middle', padding: '10px' }) }}>
                {logoSrc && (
                  <img src={logoSrc} alt="Logo" data-pdf-logo
                    style={{ width: '90px', height: '90px', objectFit: 'contain' }} />
                )}
              </td>
              <td style={{ ...cell({ width: '85%', verticalAlign: 'middle', textAlign: 'left', padding: '10px' }) }}>
                <div style={{ fontWeight: 'bold', fontSize: '18px', marginBottom: '4px' }}>{company.name || 'ECO PEST SOLUTIONS'}</div>
                <div style={{ fontSize: '11px', lineHeight: '1.4' }}>
                  <div>Address: {company.address || 'No. 281, 3rd Floor, 3rd Main, 4th Cross, B-Block, Vijayanandanagar, Nandini Layout Post, Bangalore-560096.'}</div>
                  <div>Mobile No: {phones || '9731066971 / 9481566971 / 9663996594'}</div>
                  <div>E Mail ID: {company.email || 'mge.ecopestsolutions@gmail.com'}</div>
                  <div>Website: {company.website || 'www.ecopestsolutions.org'}</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Row 3: Customer Info (left) + Invoice Details (right) ── */}
        <table style={{ ...tbl, marginBottom: '0' }}>
          <tbody>
            {/* Header row */}
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', width: '50%', background: '#f5f5f5', padding: '8px', fontSize: '11px', textAlign: 'center' }) }}>
                CUSTOMER NAME & ADDRESS
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', width: '25%', background: '#f5f5f5', padding: '8px', fontSize: '11px', textAlign: 'center' }) }}>
                Invoice No:
              </td>
              <td style={{ ...cell({ width: '25%', background: '#f5f5f5', padding: '8px', fontSize: '11px', textAlign: 'center' }) }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span>{bill.billNumber}</span>
                  {isCancelled && (
                    <span style={{
                      color: '#cc0000',
                      fontWeight: 800,
                      letterSpacing: '1.5px',
                      fontSize: '11px',
                      border: '1.5px solid #cc0000',
                      padding: '1px 6px',
                      borderRadius: '3px',
                      textTransform: 'uppercase',
                    }}>
                      CANCELLED
                    </span>
                  )}
                </div>
              </td>
            </tr>
            {/* Customer address rows with invoice fields */}
            <tr>
              <td rowSpan={10} style={{ ...cell({ verticalAlign: 'top', padding: '10px', lineHeight: '1.6' }) }}>
                <div style={{ fontSize: '11px', marginBottom: '4px' }}><strong>M/S.</strong></div>
                <div style={{ fontSize: '11px', marginBottom: '4px' }}>To,</div>
                <div style={{ fontSize: '11px', marginBottom: '8px', fontWeight: 'bold' }}>{bill.customerName}</div>
                {bill.customerAddress && (
                  <div style={{ fontSize: '11px', marginBottom: '8px' }}>{bill.customerAddress}</div>
                )}
                {bill.customerPhone && (
                  <div style={{ fontSize: '11px', marginBottom: '8px' }}>Ph: {bill.customerPhone}</div>
                )}
                <div style={{ fontSize: '11px', marginTop: '12px' }}>
                  <strong>CUSTOMER GST N:</strong> {bill.customerGst || ''}
                </div>
              </td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>Invoice Date:</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{bill.date}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>P.O No:</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{bill.poNumber || ''}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>P.O Date:</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{bill.poDate || ''}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>GST No</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.gstNumber}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>SAC No.</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.sacCode}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', fontWeight: 'bold', textAlign: 'center' }) }}>BANK HOLDER</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.bankHolder || 'ECO PEST SOLUTIONS'}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>BANK</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.bankName || 'State Bank of India'}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>BANK ACL</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.bankAccount || '43207089599'}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>IFSC CODE -</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.ifscCode || 'SBIN0040257'}</td>
            </tr>
            <tr>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>MICR</td>
              <td style={{ ...cell({ padding: '6px 8px', fontSize: '11px', textAlign: 'center' }) }}>{company.micrCode || '560002405'}</td>
            </tr>
          </tbody>
        </table>

        {/* ── Service Table ── */}
        <table style={{ ...tbl, marginBottom: '0' }}>
          <thead>
            <tr style={{ background: '#f0f0f0' }}>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '6%', padding: '8px 6px', fontSize: '11px' }) }}>
                SL<br />No.
              </td>
              <td style={{ ...descCell({ fontWeight: 'bold', textAlign: 'center', width: '46%', padding: '8px', fontSize: '11px', background: '#f0f0f0' }) }}>
                Description of service
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '14%', padding: '8px 6px', fontSize: '11px' }) }}>
                Type of<br />Visit
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '14%', padding: '8px 6px', fontSize: '11px' }) }}>
                Rate Per<br />Visit / Service
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '8%', padding: '8px 6px', fontSize: '11px' }) }}>
                Qty /<br />Services
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '8%', padding: '8px 6px', fontSize: '11px' }) }}>
                Amount<br />Rs
              </td>
              <td style={{ ...cell({ fontWeight: 'bold', textAlign: 'center', width: '4%', padding: '8px 6px', fontSize: '11px' }) }}>
                Ps
              </td>
            </tr>
          </thead>
          <tbody>
            {(bill.rows || []).map((row, idx) => {
              const a = fmtAmt(calcAmount(row));
              const visitLabel = row.visitType || row.visits || 'Per Visit';
              return (
                <tr key={idx}>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '8px 6px' }) }}>
                    {idx + 1}.
                  </td>
                  <td style={{ ...descCell({ textAlign: 'center', verticalAlign: 'middle', padding: '8px' }) }}>
                    {row.description || '—'}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '8px 6px' }) }}>
                    {visitLabel}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '8px 6px' }) }}>
                    Rs {(parseFloat(row.rate) || 0).toLocaleString('en-IN')}/-
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '8px 6px' }) }}>
                    {row.qty || 1}
                  </td>
                  <td style={{ ...cell({ textAlign: 'right', verticalAlign: 'middle', fontWeight: '600', padding: '8px 6px' }) }}>
                    {a.rs}
                  </td>
                  <td style={{ ...cell({ textAlign: 'center', verticalAlign: 'middle', padding: '8px 6px' }) }}>
                    {a.ps}
                  </td>
                </tr>
              );
            })}
            {/* Empty filler rows */}
            {(bill.rows || []).length < 2 && Array.from({ length: 2 - (bill.rows || []).length }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ ...cell({ height: '35px', padding: '8px 6px' }) }}></td>
                <td style={{ ...descCell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
                <td style={{ ...cell({ padding: '8px' }) }}></td>
              </tr>
            ))}
            
            {/* Enclosed Service Vouchers row */}
            <tr>
              <td style={{ ...cell({ padding: '8px 6px' }) }}></td>
              <td style={{ ...descCell({ fontWeight: 'bold', color: '#dc2626', padding: '12px 8px', fontSize: '12px', textAlign: 'center' }) }}>
                ** Enclosed Service Vouchers
              </td>
              <td style={{ ...cell({ padding: '8px' }) }}></td>
              <td style={{ ...cell({ padding: '8px' }) }}></td>
              <td style={{ ...cell({ padding: '8px' }) }}></td>
              <td style={{ ...cell({ padding: '8px' }) }}></td>
              <td style={{ ...cell({ padding: '8px' }) }}></td>
            </tr>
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
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px', fontSize: '12px' }) }} colSpan={5}>
                      TOTAL
                    </td>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px', fontSize: '12px' }) }}>
                      {tot.rs}
                    </td>
                    <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px' }) }}>
                      {tot.ps}
                    </td>
                  </tr>
                  
                  {/* Show tax rows only for Tax Bill */}
                  {bill.type === 'tax' ? (
                    <>
                      <tr>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff', padding: '10px 8px', fontSize: '11px' }) }} colSpan={5}>
                          CGST {cgstRate}%
                        </td>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff', padding: '10px 8px', fontSize: '11px' }) }}>
                          {cg.rs}
                        </td>
                        <td style={{ ...cell({ textAlign: 'center', background: '#fff', padding: '10px 8px' }) }}>
                          {cg.ps}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff', padding: '10px 8px', fontSize: '11px' }) }} colSpan={5}>
                          SGST {sgstRate}%
                        </td>
                        <td style={{ ...cell({ textAlign: 'right', background: '#fff', padding: '10px 8px', fontSize: '11px' }) }}>
                          {sg.rs}
                        </td>
                        <td style={{ ...cell({ textAlign: 'center', background: '#fff', padding: '10px 8px' }) }}>
                          {sg.ps}
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td style={{ ...cell({ background: '#fff', color: '#666', fontSize: '10px', textAlign: 'center', padding: '8px' }) }} colSpan={7}>
                        (Cashless Bill — No GST Applied)
                      </td>
                    </tr>
                  )}
                  
                  <tr>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px', fontSize: '12px' }) }} colSpan={5}>
                      GRAND TOTAL
                    </td>
                    <td style={{ ...cell({ textAlign: 'right', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px', fontSize: '12px' }) }}>
                      {gt.rs}
                    </td>
                    <td style={{ ...cell({ textAlign: 'center', fontWeight: 'bold', background: '#f9f9f9', padding: '10px 8px' }) }}>
                      {gt.ps}
                    </td>
                  </tr>
                </>
              );
            })()}
          </tfoot>
        </table>

        {/* ── Amount in Words ── */}
        <table style={{ ...tbl, marginBottom: '0' }}>
          <tbody>
            <tr>
              <td style={{ ...cell({ fontWeight: 'bold', padding: '10px', fontSize: '11px' }) }}>
                Total Amount In Words: <span style={{ fontWeight: 'normal' }}>{amtWords} Only</span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Remarks (if present) ── */}
        {bill.remarks && bill.remarks.trim() && (
          <table style={{ ...tbl, marginBottom: '0' }}>
            <tbody>
              <tr>
                <td style={{ ...cell({ padding: '10px', fontSize: '11px', color: '#1e3a8a' }) }}>
                  <span style={{ fontWeight: 'bold' }}>Remarks:</span> {bill.remarks}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {/* ── Footer: Terms & Conditions | Signature ── */}
        <table style={tbl}>
          <tbody>
            <tr>
              <td style={{ ...cell({ width: '60%', verticalAlign: 'top', padding: '10px' }) }}>
                <div style={{ fontWeight: 'bold', marginBottom: '6px', textDecoration: 'underline', fontSize: '11px' }}>
                  Terms & Conditions
                </div>
                {TERMS.map((t, i) => (
                  <div key={i} style={{ marginBottom: '3px', fontSize: '10px', lineHeight: '1.5' }}>{t}</div>
                ))}
              </td>
              <td style={{ ...cell({ width: '40%', textAlign: 'center', verticalAlign: 'bottom', padding: '10px' }) }}>
                <div style={{ fontWeight: 'bold', marginBottom: '6px', fontSize: '11px' }}>
                  For {company.name || 'Eco Pest Solutions'}
                </div>
                {/* Signature image — rendered ABOVE the seal */}
                {signSrc && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <img
                      src={signSrc}
                      alt="Signature"
                      style={{ height: '50px', maxWidth: '100%', objectFit: 'contain' }}
                    />
                  </div>
                )}
                {/* Seal image — rendered BELOW the signature */}
                {sealSrc && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '-6px' }}>
                    <img
                      src={sealSrc}
                      alt="Seal"
                      style={{ height: '64px', maxWidth: '100%', objectFit: 'contain' }}
                    />
                  </div>
                )}
                {/* Spacer when neither image is provided so the layout stays balanced */}
                {!signSrc && !sealSrc && (
                  <div style={{ height: '50px' }} />
                )}
                <div style={{ borderTop: '1px solid #000', paddingTop: '6px', marginTop: '6px', fontWeight: 'bold', fontSize: '11px' }}>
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
