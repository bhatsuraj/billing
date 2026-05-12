# Bill Type Implementation - Cash Bill vs Tax Invoice

## ✅ Implementation Complete

The billing system now supports **two bill types** with automatic tax calculation and different invoice formats:

1. **Cash Bill** (Cashless Bill) - No GST/Tax
2. **Tax Bill** (Tax Invoice) - With CGST & SGST

---

## 🎯 Features Implemented

### 1. **Bill Type Selection**
- **Location**: Bill Generate page
- **Options**: 
  - "Cashless Bill" (default)
  - "Tax Bill"
- **UI**: Toggle buttons with visual active state
- **Instant Update**: Preview updates immediately when bill type changes

### 2. **Automatic Tax Calculation**

#### **Cash Bill (type: 'cashless')**
```javascript
Subtotal = Sum of all line items
CGST = 0
SGST = 0
Grand Total = Subtotal
```

#### **Tax Bill (type: 'tax')**
```javascript
Subtotal = Sum of all line items
CGST = Subtotal × (CGST Rate / 100)  // Default: 9%
SGST = Subtotal × (SGST Rate / 100)  // Default: 9%
Grand Total = Subtotal + CGST + SGST
```

### 3. **Invoice Preview Differences**

#### **Cash Bill Preview:**
```
┌─────────────────────────────────┐
│         CASH BILL               │
├─────────────────────────────────┤
│ Logo | ECO PEST SOLUTIONS       │
├─────────────────────────────────┤
│ Customer Info | Invoice Details │
├─────────────────────────────────┤
│ Service Table                   │
│ - Description                   │
│ - Quantity                      │
│ - Rate                          │
│ - Amount                        │
├─────────────────────────────────┤
│ TOTAL           ₹5,000.00       │
│ GRAND TOTAL     ₹5,000.00       │
├─────────────────────────────────┤
│ Amount in Words: Five Thousand  │
├─────────────────────────────────┤
│ Terms & Conditions | Signature  │
└─────────────────────────────────┘
```

#### **Tax Invoice Preview:**
```
┌─────────────────────────────────┐
│        TAX INVOICE              │
├─────────────────────────────────┤
│ Logo | ECO PEST SOLUTIONS       │
├─────────────────────────────────┤
│ Customer Info | Invoice Details │
├─────────────────────────────────┤
│ Service Table                   │
│ - Description                   │
│ - Quantity                      │
│ - Rate                          │
│ - Amount                        │
├─────────────────────────────────┤
│ TOTAL           ₹5,000.00       │
│ CGST 9%         ₹450.00         │
│ SGST 9%         ₹450.00         │
│ GRAND TOTAL     ₹5,900.00       │
├─────────────────────────────────┤
│ Amount in Words: Five Thousand  │
│ Nine Hundred                    │
├─────────────────────────────────┤
│ Terms & Conditions | Signature  │
└─────────────────────────────────┘
```

### 4. **PDF Download**

#### **Filename Format:**
- Cash Bill: `CashBill_0001.pdf`
- Tax Invoice: `TaxInvoice_0001.pdf`

#### **Content:**
- PDF reflects the exact preview format
- Tax lines included only for Tax Bills
- Header shows "CASH BILL" or "TAX INVOICE"
- Single page, centered layout
- A4 size (210mm × 297mm)

---

## 📋 Implementation Details

### **File Modified:**
`/app/frontend/src/components/modules/InvoicePreview.jsx`

### **Key Changes:**

#### 1. **Tax Calculation Logic (Lines 124-145)**
```javascript
const subtotal = bill.subtotal ?? (bill.rows || []).reduce((s, r) => s + calcAmount(r), 0);
const cgstRate = bill.cgstRate ?? parseFloat(company.cgst) ?? 9;
const sgstRate = bill.sgstRate ?? parseFloat(company.sgst) ?? 9;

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
```

#### 2. **Dynamic Invoice Header (Lines 250-260)**
```javascript
<td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '18px', color: '#2d5016' }}>
  {bill.type === 'tax' ? 'TAX INVOICE' : 'CASH BILL'}
</td>
```

#### 3. **Conditional Tax Rows (Lines 460-488)**
```javascript
{/* Show tax rows only for Tax Bill */}
{bill.type === 'tax' && (
  <>
    <tr>
      <td>CGST {cgstRate}%</td>
      <td>{cg.rs}</td>
      <td>{cg.ps}</td>
    </tr>
    <tr>
      <td>SGST {sgstRate}%</td>
      <td>{sg.rs}</td>
      <td>{sg.ps}</td>
    </tr>
  </>
)}
```

#### 4. **PDF Filename (Lines 165-166)**
```javascript
const billNum = bill.billNumber?.replace('BILL-', '').replace('EPS', '') || '001';
const billType = bill.type === 'tax' ? 'TaxInvoice' : 'CashBill';
// ...
filename: `${billType}_${billNum}.pdf`
```

---

## 🎨 Visual Differences

### **Cash Bill:**
- ✅ Header: "CASH BILL" (green, bold)
- ✅ No tax calculation rows
- ✅ Grand Total = Subtotal
- ✅ Simpler, cleaner layout

### **Tax Invoice:**
- ✅ Header: "TAX INVOICE" (green, bold)
- ✅ CGST 9% row (yellow background)
- ✅ SGST 9% row (yellow background)
- ✅ Grand Total = Subtotal + CGST + SGST
- ✅ Complete tax breakdown

---

## 🔄 User Workflow

### **Creating a Cash Bill:**
1. Navigate to **Bill Generate**
2. Select **"Cashless Bill"** tab (default)
3. Fill in customer details
4. Add services with quantities and rates
5. Preview shows:
   - Header: "CASH BILL"
   - Total without tax
6. Save bill
7. Download PDF: `CashBill_XXXX.pdf`

### **Creating a Tax Bill:**
1. Navigate to **Bill Generate**
2. Click **"Tax Bill"** tab
3. Fill in customer details
4. Add services with quantities and rates
5. System automatically calculates:
   - CGST: 9% of subtotal
   - SGST: 9% of subtotal
6. Preview shows:
   - Header: "TAX INVOICE"
   - Subtotal
   - CGST 9%: ₹XXX
   - SGST 9%: ₹XXX
   - Grand Total (with tax)
7. Save bill
8. Download PDF: `TaxInvoice_XXXX.pdf`

---

## 📊 Example Calculations

### **Example 1: Cash Bill**
```
Service: Fumigation Treatment
Quantity: 1
Rate: ₹5,000

Subtotal:     ₹5,000
CGST:         ₹0 (not shown)
SGST:         ₹0 (not shown)
GRAND TOTAL:  ₹5,000
```

### **Example 2: Tax Bill**
```
Service: Fumigation Treatment
Quantity: 1
Rate: ₹5,000

Subtotal:     ₹5,000
CGST 9%:      ₹450
SGST 9%:      ₹450
GRAND TOTAL:  ₹5,900
```

### **Example 3: Tax Bill (Multiple Services)**
```
Service 1: Fumigation Treatment - ₹5,000
Service 2: Rodent Control - ₹3,000

Subtotal:     ₹8,000
CGST 9%:      ₹720
SGST 9%:      ₹720
GRAND TOTAL:  ₹9,440
```

---

## 🧪 Testing Scenarios

### **Test 1: Switch Bill Type During Creation**
1. Start creating a bill
2. Add services (e.g., total ₹5,000)
3. Select "Cashless Bill" → Grand Total shows ₹5,000
4. Switch to "Tax Bill" → Grand Total updates to ₹5,900
5. Switch back to "Cashless Bill" → Grand Total shows ₹5,000 again
6. **Expected**: Preview updates instantly without page reload

### **Test 2: Edit Existing Cash Bill**
1. Open existing Cash Bill
2. Verify header shows "CASH BILL"
3. Verify no tax lines displayed
4. Edit and save
5. **Expected**: Remains Cash Bill, no tax added

### **Test 3: Edit Existing Tax Bill**
1. Open existing Tax Bill
2. Verify header shows "TAX INVOICE"
3. Verify CGST and SGST rows visible
4. Edit service amount
5. **Expected**: Tax recalculates automatically

### **Test 4: PDF Download - Cash Bill**
1. Create Cash Bill with ₹5,000
2. Click "Download PDF"
3. **Expected**: 
   - Filename: `CashBill_XXXX.pdf`
   - Header: "CASH BILL"
   - No tax rows
   - Grand Total: ₹5,000

### **Test 5: PDF Download - Tax Bill**
1. Create Tax Bill with ₹5,000
2. Click "Download PDF"
3. **Expected**:
   - Filename: `TaxInvoice_XXXX.pdf`
   - Header: "TAX INVOICE"
   - CGST 9%: ₹450
   - SGST 9%: ₹450
   - Grand Total: ₹5,900

### **Test 6: Print Preview**
1. Create Tax Bill
2. Click "Print"
3. **Expected**: Browser print preview shows tax lines

---

## 📐 Tax Rate Configuration

### **Default Tax Rates:**
- CGST: 9%
- SGST: 9%
- Total GST: 18%

### **Customization:**
Tax rates are configurable in **Company Profile**:
1. Navigate to **Company Profile**
2. Update CGST rate (default: 9)
3. Update SGST rate (default: 9)
4. Save changes
5. New bills will use updated rates

### **Bill-Level Tax Rates:**
Each bill stores its tax rates at generation time:
```javascript
bill.cgstRate  // Rate used for this specific bill
bill.sgstRate  // Rate used for this specific bill
```

This ensures historical bills maintain their original tax calculations even if company rates change later.

---

## 🔍 Data Structure

### **Bill Object:**
```javascript
{
  id: 1234567890,
  billNumber: "EPS000001",
  type: "tax",  // or "cashless"
  date: "2025-05-09",
  customerName: "ABC Company",
  customerAddress: "123 Main Street",
  customerPhone: "9876543210",
  customerGst: "29ABCDE1234F1Z5",
  rows: [
    {
      description: "Fumigation Treatment",
      qty: 1,
      rate: 5000,
      amount: 5000
    }
  ],
  subtotal: 5000,
  cgst: 450,        // Only for type: 'tax'
  sgst: 450,        // Only for type: 'tax'
  cgstRate: 9,
  sgstRate: 9,
  grandTotal: 5900, // 5000 + 450 + 450
  total: 5900
}
```

---

## ✨ Benefits

1. **Flexibility**: Choose appropriate bill type per customer
2. **Accuracy**: Automatic tax calculation eliminates errors
3. **Compliance**: Tax invoice format meets GST requirements
4. **Clarity**: Clear separation between taxed and non-taxed bills
5. **Instant Updates**: Preview reflects changes immediately
6. **PDF Consistency**: Downloaded PDF matches preview exactly
7. **Historical Accuracy**: Bills retain original tax rates

---

## 🎯 Summary

✅ **Bill Type Selection**: Toggle between Cash Bill and Tax Bill  
✅ **Automatic Tax Calculation**: CGST & SGST calculated for Tax Bills  
✅ **Dynamic Header**: "CASH BILL" or "TAX INVOICE"  
✅ **Conditional Tax Display**: Tax rows shown only for Tax Bills  
✅ **PDF Naming**: Different filenames for different bill types  
✅ **Preview Format**: Maintained as-is, no layout changes  
✅ **Instant Updates**: Changes reflect immediately in preview  
✅ **Single Page PDF**: Both types fit on one A4 page  

---

**All changes are live and ready to use!** 🎉

**Test URL**: https://billing-preview-12.preview.emergentagent.com
