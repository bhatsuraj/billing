import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { t } from '../../i18n/translations';
import { Eye, FileText, Search, Filter, Download, FileSpreadsheet, FileDown, Ban, Send as SendIcon, MessageCircle, Mail } from 'lucide-react';
import InvoicePreview from './InvoicePreview';
import { useConfirm } from '../ui/confirm-dialog';

// Format YYYY-MM-DD → "April - 2026"
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'];
const getMonthLabel = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${MONTHS[d.getMonth()]} - ${d.getFullYear()}`;
};
const getMonthKey = (dateStr) => {
  if (!dateStr) return '';
  return dateStr.slice(0, 7); // YYYY-MM
};

export default function BillSummary() {
  const { language, getBills, tick, cancelBill, markBillSent, getCompanyProfile } = useApp();
  const { notify, confirm } = useConfirm();
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [previewBill, setPreviewBill] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [sendOpenId, setSendOpenId] = useState(null);
  const exportBtnRef = useRef(null);
  const sendMenuRef = useRef(null);

  // Re-render on context tick (cross-tab updates)
  // eslint-disable-next-line no-unused-vars
  const _ = tick;

  const bills = getBills();

  // Close export menu on outside click
  useEffect(() => {
    if (!exportOpen) return;
    const onDocClick = (e) => {
      if (exportBtnRef.current && !exportBtnRef.current.contains(e.target)) setExportOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [exportOpen]);

  // Close per-row send menu on outside click
  useEffect(() => {
    if (!sendOpenId) return;
    const onDocClick = (e) => {
      if (sendMenuRef.current && !sendMenuRef.current.contains(e.target)) setSendOpenId(null);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [sendOpenId]);

  // Normalise a phone number to digits suitable for wa.me. Defaults to India (+91).
  const toWhatsappDigits = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return `91${digits}`;
    return digits;
  };

  const buildMessage = (bill) => {
    const company = getCompanyProfile();
    const total = (bill.grandTotal || bill.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    const greeting = bill.customerName ? `Hello ${bill.customerName},` : 'Hello,';
    return (
      `${greeting}\n\n` +
      `Please find your invoice details below:\n` +
      `• Invoice No: ${bill.billNumber}\n` +
      `• Date: ${bill.date || ''}\n` +
      `• Amount: ₹${total}\n\n` +
      `Thank you for your business.\n\n` +
      `Regards,\n${company.name || 'Eco Pest Solutions'}`
    );
  };

  const sendViaWhatsApp = async (bill) => {
    const phone = toWhatsappDigits(bill.customerPhone);
    if (!phone) {
      await notify({
        title: 'No customer phone',
        message: 'This bill has no customer phone number. Edit the bill to add one and try again.',
        variant: 'warning',
      });
      setSendOpenId(null);
      return;
    }
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(buildMessage(bill))}`;
    const win = window.open(url, '_blank', 'noopener');
    setSendOpenId(null);
    if (win) markBillSent(bill.billNumber, 'whatsapp');
  };

  const sendViaEmail = async (bill) => {
    const email = (bill.customerEmail || '').trim();
    if (!email) {
      await notify({
        title: 'No customer email',
        message: 'This bill has no customer email address. Edit the bill to add one and try again.',
        variant: 'warning',
      });
      setSendOpenId(null);
      return;
    }
    const subject = `Invoice ${bill.billNumber} from ${(getCompanyProfile().name || 'Eco Pest Solutions')}`;
    const url = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildMessage(bill))}`;
    window.location.href = url;
    setSendOpenId(null);
    markBillSent(bill.billNumber, 'email');
  };

  const filtered = bills.filter(b => {
    const matchSearch    = (b.billNumber || '').toLowerCase().includes(search.toLowerCase()) ||
                           (b.customerName || '').toLowerCase().includes(search.toLowerCase());
    const matchDate      = !dateFilter || b.date === dateFilter;
    const matchMonth     = !monthFilter || getMonthKey(b.date) === monthFilter;
    const matchCustomer  = !customerFilter || b.customerName === customerFilter;
    const matchType      = !typeFilter || b.type === typeFilter;
    const matchStatus    = !statusFilter || (b.status || 'pending') === statusFilter;
    return matchSearch && matchDate && matchMonth && matchCustomer && matchType && matchStatus;
  }).reverse();

  const uniqueCustomers = [...new Set(bills.map(b => b.customerName))].filter(Boolean);

  // Unique months from bills, sorted desc
  const uniqueMonths = [...new Set(bills.map(b => getMonthKey(b.date)).filter(Boolean))]
    .sort()
    .reverse();

  const totalRevenue = filtered.reduce((s, b) => s + (b.grandTotal || b.total || 0), 0);

  const hasActiveFilters = dateFilter || monthFilter || customerFilter || typeFilter || statusFilter;

  // ── Export rows in the EXACT requested format ──
  // Columns: Sl No | Month | Bill Date | Invoice No | Company Name | Bill Amount | Bill Status
  const buildExportRows = () => filtered.map((b, idx) => ({
    'Sl No':        idx + 1,
    'Month':        getMonthLabel(b.date),
    'Bill Date':    b.date,
    'Invoice No':   b.billNumber,
    'Company Name': b.customerName || '',
    'Bill Amount':  b.grandTotal || b.total || 0,
    'Bill Status':  (b.status || 'pending').toUpperCase(),
  }));

  const exportCsv = async () => {
    const rows = buildExportRows();
    if (rows.length === 0) {
      await notify({ title: 'No bills to export', message: 'There are no bills matching the current filters.', variant: 'info' });
      return;
    }
    const headers = Object.keys(rows[0]);
    const escape = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    const ts   = new Date().toISOString().slice(0, 10);
    a.href = url; a.download = `bills_${ts}.csv`; a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const exportXlsx = async () => {
    const rows = buildExportRows();
    if (rows.length === 0) {
      await notify({ title: 'No bills to export', message: 'There are no bills matching the current filters.', variant: 'info' });
      return;
    }
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(rows);
    // Column widths for nicer Excel rendering
    ws['!cols'] = [
      { wch: 6 }, { wch: 20 }, { wch: 12 }, { wch: 14 }, { wch: 32 }, { wch: 14 }, { wch: 12 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bill Summary');
    const ts = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `bills_${ts}.xlsx`);
    setExportOpen(false);
  };

  const handleCancel = async (bill) => {
    const ok = await confirm({
      title: `Cancel bill ${bill.billNumber}?`,
      message:
        `This will mark ${bill.billNumber} (${bill.customerName || 'customer'}, ` +
        `₹${(bill.grandTotal || bill.total || 0).toLocaleString('en-IN')}) as CANCELLED. ` +
        'The bill record will be preserved but flagged as cancelled. Continue?',
      confirmText: 'Cancel Bill',
      cancelText: 'Keep Bill',
      variant: 'danger',
    });
    if (!ok) return;
    cancelBill(bill.billNumber, '');
  };

  return (
    <div className="fade-in space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
            {t(language, 'billSummary')}
          </h2>
          <p className="text-slate-500 text-sm">
            {filtered.length} bills · Total: ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            {hasActiveFilters && <span className="ml-2 text-amber-600 font-medium">(filtered)</span>}
          </p>
        </div>
        {/* Export menu */}
        <div className="relative" ref={exportBtnRef}>
          <button data-testid="export-menu-toggle" onClick={() => setExportOpen(o => !o)}
            className="flex items-center gap-2 px-4 py-2.5 bg-green-700 text-white rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors">
            <Download size={15} /> {t(language, 'export')}
          </button>
          {exportOpen && (
            <div data-testid="export-menu"
              className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg z-30 overflow-hidden">
              <button data-testid="export-xlsx" onClick={exportXlsx}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-green-50 transition-colors">
                <FileSpreadsheet size={16} className="text-green-700" />
                <div>
                  <p className="font-semibold">{t(language, 'exportExcel')}</p>
                  <p className="text-xs text-slate-400">.xlsx · {filtered.length} rows</p>
                </div>
              </button>
              <button data-testid="export-csv" onClick={exportCsv}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-green-50 transition-colors border-t border-slate-100">
                <FileDown size={16} className="text-green-700" />
                <div>
                  <p className="font-semibold">{t(language, 'exportCsv')}</p>
                  <p className="text-xs text-slate-400">.csv · {filtered.length} rows</p>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input data-testid="bill-search-input" type="text"
              placeholder={t(language, 'search')}
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input data-testid="date-filter-input" type="date"
              value={dateFilter} onChange={e => setDateFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <select data-testid="month-filter-select"
            value={monthFilter} onChange={e => setMonthFilter(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
            <option value="">{t(language, 'allMonths')}</option>
            {uniqueMonths.map(m => {
              const [y, mo] = m.split('-');
              const idx = parseInt(mo, 10) - 1;
              return <option key={m} value={m}>{MONTHS[idx]} - {y}</option>;
            })}
          </select>
          <select data-testid="customer-filter-select"
            value={customerFilter} onChange={e => setCustomerFilter(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
            <option value="">{t(language, 'allCustomers')}</option>
            {uniqueCustomers.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <select data-testid="status-filter-select"
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
            <option value="">{t(language, 'allStatuses')}</option>
            <option value="pending">{t(language, 'pending')}</option>
            <option value="approved">{t(language, 'approved')}</option>
            <option value="rejected">{t(language, 'rejected')}</option>
            <option value="cancelled">{t(language, 'cancelled')}</option>
          </select>
        </div>
        <div className="flex items-center gap-3 mt-3">
          <select data-testid="type-filter-select"
            value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-green-500">
            <option value="">{t(language, 'allTypes')}</option>
            <option value="cashless">{t(language, 'cashless')}</option>
            <option value="tax">{t(language, 'tax')}</option>
          </select>
          {hasActiveFilters && (
            <button onClick={() => { setDateFilter(''); setMonthFilter(''); setCustomerFilter(''); setTypeFilter(''); setStatusFilter(''); }}
              className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors">
              Clear Filters ×
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <FileText size={48} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">{t(language, 'noData')}</p>
          <p className="text-sm mt-1">Generate your first bill to see it here</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'slNo')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'month')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'billDate') || 'Bill Date'}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'invoiceNo') || 'Invoice No'}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Company Name</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'billAmount') || 'Bill Amount'}</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'billStatus') || 'Bill Status'}</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">{t(language, 'actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((bill, idx) => {
                  const status = bill.status || 'pending';
                  const cls = status === 'approved' ? 'bg-green-100 text-green-700'
                            : status === 'rejected' ? 'bg-red-100 text-red-700'
                            : status === 'cancelled' ? 'bg-slate-200 text-slate-600 line-through'
                            : 'bg-amber-100 text-amber-700';
                  const isCancelled = status === 'cancelled';
                  return (
                    <tr key={bill.id} className={`hover:bg-slate-50 transition-colors ${isCancelled ? 'opacity-70' : ''}`}>
                      <td className="px-4 py-3 text-sm text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{getMonthLabel(bill.date)}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{bill.date}</td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-semibold text-green-700 text-sm ${isCancelled ? 'line-through' : ''}`}>{bill.billNumber}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 text-sm">{bill.customerName}</p>
                        {bill.customerPhone && <p className="text-xs text-slate-400">{bill.customerPhone}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 text-sm">
                        ₹{(bill.grandTotal || bill.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span data-testid={`bill-status-${bill.id}`} className={`text-xs px-2 py-1 rounded-full font-semibold ${cls}`}>
                          {t(language, status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          <button data-testid={`view-bill-${bill.id}`} onClick={() => setPreviewBill(bill)}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-colors">
                            <Eye size={12} />
                            {t(language, 'viewBill')}
                          </button>

                          {/* Send / Resend dropdown */}
                          {!isCancelled && (
                            <div className="relative" ref={sendOpenId === bill.id ? sendMenuRef : null}>
                              <button
                                data-testid={`send-bill-${bill.id}`}
                                onClick={() => setSendOpenId(sendOpenId === bill.id ? null : bill.id)}
                                title={(bill.sentChannels?.length) ? 'Resend invoice' : 'Send invoice to customer'}
                                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                  bill.sentChannels?.length
                                    ? 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100'
                                    : 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                                }`}>
                                <SendIcon size={12} />
                                {bill.sentChannels?.length ? t(language, 'resend') : t(language, 'send')}
                              </button>
                              {sendOpenId === bill.id && (
                                <div
                                  data-testid={`send-menu-${bill.id}`}
                                  className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-lg z-30 overflow-hidden">
                                  <div className="px-3 py-2 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                                    {t(language, 'sendVia')}
                                  </div>
                                  <button
                                    data-testid={`send-whatsapp-${bill.id}`}
                                    onClick={() => sendViaWhatsApp(bill)}
                                    className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-green-50 transition-colors">
                                    <MessageCircle size={14} className="text-green-600" />
                                    <div className="flex-1">
                                      <p className="font-semibold">{t(language, 'sendViaWhatsApp')}</p>
                                      {bill.sentChannels?.includes('whatsapp') && (
                                        <p className="text-[10px] text-slate-400">Already sent — will resend</p>
                                      )}
                                    </div>
                                  </button>
                                  <button
                                    data-testid={`send-email-${bill.id}`}
                                    onClick={() => sendViaEmail(bill)}
                                    className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-blue-50 transition-colors border-t border-slate-100">
                                    <Mail size={14} className="text-blue-600" />
                                    <div className="flex-1">
                                      <p className="font-semibold">{t(language, 'sendViaEmailLabel')}</p>
                                      {bill.sentChannels?.includes('email') && (
                                        <p className="text-[10px] text-slate-400">Already sent — will resend</p>
                                      )}
                                    </div>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {!isCancelled && (
                            <button data-testid={`cancel-bill-${bill.id}`} onClick={() => handleCancel(bill)}
                              title="Cancel this bill"
                              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
                              <Ban size={12} />
                              {t(language, 'cancelBill')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {previewBill && (
        <InvoicePreview bill={previewBill} onClose={() => setPreviewBill(null)} language={language} />
      )}
    </div>
  );
}
