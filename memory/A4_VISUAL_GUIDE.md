# A4 Invoice Preview - Visual Guide

## 📐 A4 Paper Dimensions

```
┌─────────────────────────────────────────┐
│                                         │
│         210mm (8.27 inches)            │
│                                         │
│  ┌───────────────────────────────┐    │
│  │     10mm margin (top)          │    │
│  │                                 │    │
│  │  ┌─────────────────────────┐  │    │
│  │  │                          │  │    │
│  │10│                          │10│    │
│  │mm│    CONTENT AREA          │mm│    │
│  │  │    190mm x 277mm         │  │    │  297mm
│  │  │                          │  │    │  (11.69 inches)
│  │  │    Invoice Details       │  │    │
│  │  │    Customer Info         │  │    │
│  │  │    Line Items            │  │    │
│  │  │    Totals                │  │    │
│  │  │    Terms & Signature     │  │    │
│  │  │                          │  │    │
│  │  └─────────────────────────┘  │    │
│  │                                 │    │
│  │     10mm margin (bottom)       │    │
│  └───────────────────────────────┘    │
│                                         │
└─────────────────────────────────────────┘
```

## 🎨 Invoice Layout Structure

```
╔═══════════════════════════════════════════════════════════╗
║  ORIGINAL COPY  │  TAX INVOICE  │                        ║
╠═══════════════════════════════════════════════════════════╣
║  [LOGO]  │  ECO PEST SOLUTIONS                           ║
║          │  Address: No. 281, Ground floor...            ║
║          │  Mobile No: 9731066971 / 9481566971          ║
║          │  E Mail ID: mge.ecopestsolutions@gmail.com   ║
╠═══════════════════════════════════════════════════════════╣
║  CUSTOMER NAME & ADDRESS     │  Invoice No: EPS000001    ║
║  ABC Company                 │  Date: 05/09/2026         ║
║  123 Main Street             │  GST No: 29DYSPM4565D2ZS  ║
║  Bangalore - 560001          │  SAC Code: 998531         ║
╠═══════════════════════════════════════════════════════════╣
║  SL │ SERVICE │ DESCRIPTION │ QTY │ RATE │ AMOUNT       ║
╟───────────────────────────────────────────────────────────╢
║  1  │ Fumigation Treatment    │ 1 │ 5000 │ ₹5,000.00   ║
║     │ for Wooden Pallets      │   │      │             ║
╟───────────────────────────────────────────────────────────╢
║                          Subtotal:  │  ₹5,000.00        ║
║                          CGST (9%): │  ₹450.00          ║
║                          SGST (9%): │  ₹450.00          ║
║                          GRAND TOTAL:│  ₹5,900.00       ║
╠═══════════════════════════════════════════════════════════╣
║  Total Amount In Words: Five Thousand Nine Hundred Only  ║
╠═══════════════════════════════════════════════════════════╣
║  Terms & Conditions          │  For ECO PEST SOLUTIONS  ║
║  1. Payment within 10 days   │                          ║
║  2. Cheque/cash only         │                          ║
║  3. 18% interest after 60d   │  ____________________    ║
║  4. Bangalore jurisdiction   │  Authorized Signature    ║
║  5. Accurate pricing         │                          ║
╚═══════════════════════════════════════════════════════════╝
```

## 🖥️ Screen Preview vs PDF Output

### On Screen Preview:
- Container: 210mm x 297mm (visible A4 box with shadow)
- Scrollable if content exceeds viewport height
- Centered on screen with dark overlay background
- Action buttons (Edit, Print, Download PDF, Close) float on top-right

### PDF Output:
- Document: Exact A4 size (210mm x 297mm)
- Margins: 10mm on all sides
- Content area: 190mm x 277mm
- No shadows, no buttons - clean document
- Print-ready format

### Browser Print:
- Page size: Forced to A4 via CSS @page rule
- Same layout as PDF
- No screen elements (buttons, overlays) visible
- Clean invoice ready for physical printing

## 📱 Responsive Behavior

### Desktop (1920px+):
```
┌────────────────────────────────────────┐
│                                        │
│    ┌──────────────────────┐           │
│    │   A4 Invoice         │           │
│    │   210mm x 297mm      │           │
│    │   (Actual Size)      │           │
│    └──────────────────────┘           │
│                                        │
└────────────────────────────────────────┘
```

### Tablet (768px - 1200px):
```
┌────────────────────────┐
│  ┌──────────────────┐  │
│  │  A4 Invoice      │  │
│  │  Scaled to fit   │  │
│  │  (Scrollable)    │  │
│  └──────────────────┘  │
└────────────────────────┘
```

### Mobile (< 768px):
```
┌──────────────┐
│ ┌──────────┐ │
│ │  A4      │ │
│ │  Invoice │ │
│ │  Scaled  │ │
│ │  Small   │ │
│ └──────────┘ │
└──────────────┘
```

Note: PDF always generates at full A4 size regardless of device.

## 🎯 Key Measurements

| Element | Size | Notes |
|---------|------|-------|
| **Page Width** | 210mm | ISO A4 standard |
| **Page Height** | 297mm | ISO A4 standard |
| **Top Margin** | 10mm | Standard document margin |
| **Bottom Margin** | 10mm | Standard document margin |
| **Left Margin** | 10mm | Standard document margin |
| **Right Margin** | 10mm | Standard document margin |
| **Content Width** | 190mm | 210mm - (10mm × 2) |
| **Content Height** | 277mm | 297mm - (10mm × 2) |
| **Font Size** | 11px | Base text size |
| **Table Border** | 1px | Solid black borders |
| **Logo Size** | 80px × 80px | Company logo |

## 🔍 Quality Settings

### PDF Generation:
- **Scale**: 2x (for crisp text and images)
- **Image Quality**: 98% JPEG quality
- **Resolution**: High (2× scale = ~192 DPI equivalent)
- **Color Space**: RGB
- **Background**: White (#ffffff)

### Print Settings:
- **Page Size**: A4 (210mm × 297mm)
- **Orientation**: Portrait
- **Margins**: 10mm all sides
- **Scale**: 100% (no scaling)
- **Headers/Footers**: None

## ✅ Compatibility

### Browsers:
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Opera 76+

### PDF Viewers:
- ✅ Adobe Acrobat Reader
- ✅ Chrome PDF Viewer
- ✅ Firefox PDF Viewer
- ✅ macOS Preview
- ✅ Windows PDF Reader

### Printers:
- ✅ All standard A4-compatible printers
- ✅ Network printers
- ✅ Print-to-PDF functions
- ✅ Virtual printers

## 🎨 Visual Examples

### Example 1: Simple Bill
```
Total Services: 1
Total Amount: ₹5,900.00
Page Count: 1 page (fits comfortably)
```

### Example 2: Multiple Services
```
Total Services: 5-8
Total Amount: ₹25,000.00
Page Count: 1-2 pages (content flows naturally)
```

### Example 3: Complex Bill
```
Total Services: 10+
Total Amount: ₹50,000+
Page Count: 2+ pages (automatic page breaks in PDF)
```

## 🚀 Usage Flow

1. **User navigates to Bill Generate**
2. **Fills in customer and service details**
3. **Clicks "Preview Invoice"**
4. **Sees A4-sized preview on screen** ← New A4 format
5. **Options available:**
   - Edit → Returns to edit mode
   - Print → Opens browser print dialog (A4)
   - Download PDF → Generates A4 PDF
   - Close → Returns to previous page

## 📄 File Naming Convention

### PDF Downloads:
- Format: `Invoice_[BillNumber].pdf`
- Examples:
  - `Invoice_EPS000001.pdf`
  - `Invoice_EPS000042.pdf`
  - `Invoice_EPS000123.pdf`

### Print Jobs:
- Default name: Same as PDF filename
- User can rename when saving print-to-PDF

---

**Visual accuracy**: The preview now shows exactly how the printed/PDF document will look - no surprises! 🎉
