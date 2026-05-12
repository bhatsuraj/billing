# ECO PEST SOLUTIONS - Testing Guide

## 🔐 Login Credentials

### Default Superior Admin Account
- **Email**: `test@ecopest.com`
- **Phone**: `9876543210`
- **Role**: Superior Admin
- **Employee ID**: ECO001
- **Password/OTP**: 6-digit OTP is displayed on screen in demo mode

### How to Login
1. Go to https://billing-preview-12.preview.emergentagent.com
2. Enter email: `test@ecopest.com` or phone: `9876543210`
3. Click "Send OTP"
4. **The OTP will be displayed on the screen** (e.g., "Your OTP (Demo): 970477")
5. Enter the displayed OTP
6. Click "Verify & Login"

## 🧪 Testing Scenarios

### 1. User Management (Superior Only)
**Test**: Create a new assistant user
1. Login as Superior Admin
2. Navigate to "Admin Management" in sidebar
3. Click "Add New Assistant" button
4. Fill in details:
   - Name: Test Assistant
   - Email: assistant@test.com
   - Phone: 9999999999
   - Employee ID: ECO002
5. Click "Create Assistant"
6. Verify user appears in the users table

**Expected Result**: ✅ New assistant created successfully

### 2. Customer Management
**Test**: Add a new customer
1. Navigate to "Customers" in sidebar
2. Click "Add Customer" button
3. Fill in details:
   - Customer Name: ABC Company
   - Contact Person: John Doe
   - Phone: 9876543210
   - Email: john@abc.com
   - GST Number: 29ABCDE1234F1Z5
   - Address: 123 Main Street, Bangalore
4. Click "Save Customer"

**Expected Result**: ✅ Customer added and appears in list

### 3. Bill Generation
**Test**: Create a new bill
1. Navigate to "Bill Generate" in sidebar
2. Click "New Bill" button
3. Fill in bill details:
   - Select Customer: ABC Company (from dropdown)
   - Bill Date: Today's date
   - Service Date: Today's date
   - Add Service:
     - Service: "Fumigation Treatment for Wooden Pallets"
     - Location: "Factory"
     - Quantity: 1
     - Unit Price: 5000
4. Click "Preview Invoice"
5. Review the invoice preview
6. Click "Save Bill"

**Expected Result**: 
- ✅ Bill number generated (e.g., EPS000001)
- ✅ Total amount calculated correctly (₹5,000 + 9% CGST + 9% SGST = ₹5,900)
- ✅ Invoice preview shows all details correctly
- ✅ Bill saved and appears in Bill Summary

### 4. Verification Request Workflow
**Prerequisites**: Must have at least one assistant user created

**Test**: Request verification from assistant
1. Login as Superior Admin
2. Navigate to "Bill Summary"
3. Find a bill in "pending" status
4. Click "Request Verification" button
5. Select assistant(s) to verify
6. Add optional reason: "Please verify the quantities"
7. Click "Request Verification"

**Expected Result**: 
- ✅ Verification request sent
- ✅ Assistant receives notification
- ✅ Bill shows in assistant's "Verification Requests" page

**Test**: Assistant approves/rejects bill
1. Logout from Superior account
2. Login as Assistant (use the assistant email created earlier)
3. Navigate to "Verification Requests"
4. Find the bill in "Received Requests" tab
5. Click "View Details"
6. Option A - Approve:
   - Click "Approve" button
   - Confirm approval
7. Option B - Reject:
   - Click "Reject" button
   - Enter reason: "Quantity seems incorrect"
   - Confirm rejection

**Expected Result**: 
- ✅ Bill status updated to "approved" or "rejected"
- ✅ Superior receives notification of the decision
- ✅ Bill shows in "Bill Summary" with updated status

### 5. Invoice Export
**Test**: Export invoice as PDF
1. Navigate to "Bill Summary"
2. Click on any bill to open details
3. Click "Preview Invoice"
4. Click "Download PDF" button

**Expected Result**: 
- ✅ PDF file downloads with filename: `invoice-EPS000001.pdf`
- ✅ PDF contains all bill details, company logo, and proper formatting

**Test**: Export all bills to Excel
1. Navigate to "Bill Summary"
2. Click "Export to Excel" button at the top

**Expected Result**: 
- ✅ Excel file downloads with filename: `eco-pest-bills-YYYY-MM-DD.xlsx`
- ✅ Excel contains all bills with proper columns

### 6. Company Profile
**Test**: Update company details
1. Navigate to "Company Profile"
2. Update any field (e.g., change phone number)
3. Click "Save Changes"

**Expected Result**: 
- ✅ Success message appears
- ✅ Changes reflected in next invoice preview

### 7. My Account
**Test**: Update profile information
1. Navigate to "My Account"
2. Update your name or phone
3. Click "Save Changes"

**Expected Result**: 
- ✅ Profile updated successfully
- ✅ Name reflected in header and notifications

### 8. Notifications
**Test**: Real-time notifications
1. Open the app in two browser tabs
2. In Tab 1: Login as Superior
3. In Tab 2: Login as Assistant (in incognito/different browser)
4. In Tab 1: Create a bill and request verification from assistant
5. In Tab 2: Check notifications bell icon

**Expected Result**: 
- ✅ Tab 2 shows notification badge with count
- ✅ Clicking bell shows the verification request
- ✅ Desktop notification may appear (if permissions granted)

### 9. Multi-language Support
**Test**: Switch language
1. Click on language selector in sidebar
2. Select "हिंदी" or "ಕನ್ನಡ"
3. Observe UI text changes

**Expected Result**: 
- ✅ Menu items, labels, and buttons change to selected language
- ✅ Invoice preview uses selected language

### 10. Mobile Responsive
**Test**: Mobile view
1. Open app on mobile device or resize browser to mobile width
2. Click hamburger menu icon (☰)
3. Navigate through different pages

**Expected Result**: 
- ✅ Sidebar opens as overlay
- ✅ All pages are fully functional
- ✅ Invoice preview is readable
- ✅ Tables are scrollable

## 🔍 Backend API Testing

### Test Backend Health
```bash
curl https://billing-preview-12.preview.emergentagent.com/api/
```
**Expected Response**: `{"message":"Hello World"}`

### Test Status Checks (Sample MongoDB endpoint)
```bash
# Create a status check
curl -X POST https://billing-preview-12.preview.emergentagent.com/api/status \
  -H "Content-Type: application/json" \
  -d '{"client_name": "Test Client"}'

# Get all status checks
curl https://billing-preview-12.preview.emergentagent.com/api/status
```

## 🐛 Common Issues & Solutions

### Issue: OTP not displaying
**Solution**: 
- Refresh the page
- Clear browser cache
- Try in incognito mode
- OTP is auto-generated and shown in green box (Demo mode)

### Issue: Bill not saving
**Solution**: 
- Check all required fields are filled
- Ensure at least one service is added
- Verify customer is selected
- Check browser console for errors

### Issue: Invoice preview not loading
**Solution**: 
- Ensure all bill details are complete
- Check if company logo URL is accessible
- Try refreshing the page

### Issue: Notifications not appearing
**Solution**: 
- Grant browser notification permissions
- Ensure user is properly logged in
- Check if notification bell icon shows badge count

### Issue: Excel/PDF export not working
**Solution**: 
- Check browser's pop-up blocker settings
- Ensure download permissions are granted
- Try using a different browser

## 📊 Test Data

### Sample Customers
```
1. ABC Industries
   Phone: 9876543210
   Email: abc@industries.com
   GST: 29ABCDE1234F1Z5
   
2. XYZ Apartments
   Phone: 9988776655
   Email: manager@xyz.com
   GST: 29XYZAB5678G2H9
```

### Sample Services (Pre-loaded)
- Fumigation Treatment for Wooden Pallets
- General Disinfestation Service for Bedbug Control
- Smoke Fumigation Treatment for Cockroaches Control
- Herbal Jell Treatment
- Rodent Control Service
- Anti-Termite Treatment
- Snake Control Service
- Honey Bee Hive Removed
- And 14 more...

### Sample Bill Numbers
- EPS000001 (First bill)
- EPS000002 (Second bill)
- EPS000003, etc.

## 🎯 Success Criteria

✅ **Application is successfully deployed** if:
1. Login page loads without errors
2. OTP is displayed in demo mode
3. Dashboard loads after login
4. All menu items are accessible
5. Bill can be created and saved
6. Invoice preview displays correctly
7. PDF/Excel export works
8. Notifications appear in real-time
9. Multi-language switch works
10. Mobile responsive design functions properly

## 📝 Notes for Development

- **Data Persistence**: Currently using localStorage, so data is browser-specific
- **Backend APIs**: MongoDB is configured but not actively used for bills/customers yet
- **Real OTP**: In production, integrate with Twilio/AWS SNS for real OTP delivery
- **Email Notifications**: Integrate SendGrid/Resend for email notifications
- **Multi-tenancy**: Currently single company (ECO PEST SOLUTIONS), can be extended

## 🚀 Next Steps for Production

1. ✅ Migrate data from localStorage to MongoDB
2. ✅ Implement JWT-based authentication
3. ✅ Add real OTP delivery (SMS/Email)
4. ✅ Set up email notifications for approvals
5. ✅ Add payment tracking integration
6. ✅ Implement data backup and restore
7. ✅ Add audit logs for all actions
8. ✅ Set up monitoring and error tracking
9. ✅ Implement rate limiting and security measures
10. ✅ Deploy to production with SSL certificate

---

**Happy Testing! 🎉**

For any issues or questions, refer to `/app/memory/APPLICATION_OVERVIEW.md` for detailed documentation.
