# ECO PEST SOLUTIONS - Billing Software Overview

## 🎯 Application Summary
A comprehensive billing and invoice management system built for ECO PEST SOLUTIONS, a pest control services company. The application provides complete workflow for bill generation, customer management, verification, and approval processes.

## 🔗 Access Information
- **Frontend URL**: https://billing-preview-12.preview.emergentagent.com
- **Backend API**: https://billing-preview-12.preview.emergentagent.com/api
- **Default Login Credentials**:
  - Email: `test@ecopest.com`
  - User Type: Superior Admin
  - Employee ID: ECO001
  - OTP: Generated dynamically on login (6-digit code shown in console)

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19.0.0
- **Router**: React Router DOM v7.5.1
- **UI Library**: Radix UI Components (shadcn/ui)
- **Styling**: Tailwind CSS v3.4.17
- **State Management**: React Context API
- **Build Tool**: Create React App with CRACO
- **Icons**: Lucide React
- **Charts**: Recharts
- **Forms**: React Hook Form with Zod validation
- **Date Picker**: React Day Picker
- **PDF Export**: html2pdf.js
- **Excel Export**: xlsx

### Backend
- **Framework**: FastAPI 0.110.1
- **Database**: MongoDB (Motor async driver v3.3.1)
- **Authentication**: Custom OTP-based system with localStorage
- **Runtime**: Python 3.11
- **Server**: Uvicorn 0.25.0

### Storage
- **Primary Storage**: Browser localStorage (no backend persistence yet)
- **Database**: MongoDB (configured but not actively used for bills/customers)

## 📋 Key Features

### 1. User Management
- **Superior Admin Role**: Full system access
  - Create and manage assistants
  - Generate bills
  - Request verification from assistants
  - View all bills and customers
  
- **Assistant Role**: Limited access
  - Verify bills assigned by Superior
  - Approve/reject bills with reasons
  - View assigned verification requests

### 2. Bill Generation (Invoice Creation)
- **Bill Number Format**: EPS000001, EPS000002, etc. (auto-incremented)
- **Service Selection**: 22 pre-defined pest control services with dynamic location placeholders
- **Customer Details**: Name, phone, email, address, GST number (optional)
- **Line Items**: Multiple services with quantity, unit price, taxable value
- **Tax Calculation**: CGST (9%) + SGST (9%) = 18% total
- **Invoice Preview**: Professional PDF-ready invoice with company logo and details
- **Export Options**:
  - PDF download
  - Print invoice

### 3. Customer Management
- Store customer information (name, phone, email, GST, address)
- Quick customer selection during bill generation
- Search and filter customers
- View customer history

### 4. Bill Verification Workflow
- **Superior → Assistant**:
  - Superior creates a bill
  - Requests verification from specific assistant(s)
  - Adds optional reason/note for verification request
  
- **Assistant → Superior**:
  - Assistant receives notification
  - Reviews bill details
  - Approves or rejects with reason
  - Superior gets notified of the decision

### 5. Bill Summary & Management
- View all bills with filters:
  - Status: Pending, Approved, Rejected
  - Date range
  - Customer name
  - Bill number
- Edit existing bills (with re-verification notification)
- Delete bills
- Export to Excel
- Quick actions: View, Edit, Delete

### 6. Verification Requests Page
- Received requests (bills you need to verify)
- Sent requests (bills you sent for verification)
- Real-time status updates
- Approve/Reject with reason modal
- Badge count for pending verifications

### 7. Company Profile Management
- Edit company details:
  - Company name, GST number, SAC code
  - Contact information (phone, email, website)
  - Address
  - Bank details (holder, account, IFSC, MICR)
  - Company logo upload
  - Tax rates (CGST, SGST)

### 8. Admin Management
- Create new assistant users
- View all users with their details:
  - Name, email, phone
  - Role (Superior/Assistant)
  - Employee ID
  - Created date
- Delete assistant users (Superior cannot delete themselves)

### 9. My Account
- View current user profile
- Edit personal information:
  - Name
  - Email
  - Phone number
- Change password
- Logout

### 10. Real-time Notifications
- **Cross-tab sync**: Changes in one tab reflected in all open tabs
- **Browser notifications**: Desktop notifications for important events
- **Notification types**:
  - New verification request
  - Bill approved
  - Bill rejected
  - Bill edited after verification
  - New bill pending approval
- Mark all as read / Clear all

### 11. Multi-language Support
- English (en)
- हिंदी (hi)
- ಕನ್ನಡ (kn)
- Language switcher in sidebar

### 12. Dashboard Overview
- Total bills count
- Pending approvals count
- This month revenue
- Active customers count
- Recent bills table
- Pending approvals table
- Quick actions

## 📁 Project Structure

```
/app/
├── backend/
│   ├── server.py           # FastAPI application
│   ├── requirements.txt    # Python dependencies
│   └── .env               # Backend environment variables
│
├── frontend/
│   ├── src/
│   │   ├── App.js                    # Main app component
│   │   ├── index.js                  # Entry point
│   │   ├── context/
│   │   │   └── AppContext.js         # Global state management
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx         # Login with OTP
│   │   │   ├── RegisterPage.jsx      # Registration (Assistant only)
│   │   │   └── DashboardPage.jsx     # Main dashboard layout
│   │   ├── components/
│   │   │   ├── Header.jsx            # Top navigation bar
│   │   │   ├── Sidebar.jsx           # Left sidebar menu
│   │   │   ├── modules/
│   │   │   │   ├── Overview.jsx              # Dashboard home
│   │   │   │   ├── BillGenerate.jsx          # Create/Edit bills
│   │   │   │   ├── InvoicePreview.jsx        # Invoice PDF view
│   │   │   │   ├── Customers.jsx             # Customer management
│   │   │   │   ├── BillSummary.jsx           # All bills view
│   │   │   │   ├── VerificationRequests.jsx  # Verification workflow
│   │   │   │   ├── CompanyProfile.jsx        # Company settings
│   │   │   │   ├── AdminManagement.jsx       # User management
│   │   │   │   └── MyAccount.jsx             # User profile
│   │   │   └── ui/                   # Radix UI components (40+ components)
│   │   ├── i18n/
│   │   │   └── translations.js       # Multi-language strings
│   │   └── hooks/
│   │       └── use-toast.js          # Toast notifications
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env                  # Frontend environment variables
│
└── memory/
    └── APPLICATION_OVERVIEW.md  # This file
```

## 🔧 Environment Configuration

### Backend (.env)
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
CORS_ORIGINS="*"
```

### Frontend (.env)
```
REACT_APP_BACKEND_URL=https://billing-preview-12.preview.emergentagent.com
WDS_SOCKET_PORT=443
ENABLE_HEALTH_CHECK=false
```

## 🚀 Running the Application

### Start All Services
```bash
sudo supervisorctl restart all
```

### Check Service Status
```bash
sudo supervisorctl status
```

### View Logs
```bash
# Backend logs
tail -f /var/log/supervisor/backend.*.log

# Frontend logs
tail -f /var/log/supervisor/frontend.*.log
```

## 🗄️ Data Storage

Currently, all data is stored in browser `localStorage`:
- **eco_users**: User accounts (Superior + Assistants)
- **eco_customers**: Customer records
- **eco_bills**: All generated bills
- **eco_requests**: Verification requests (legacy, now merged with bills)
- **eco_services**: Service templates with {LOCATION} placeholders
- **eco_company**: Company profile settings
- **eco_notifications**: User notifications by userId
- **eco_current_user**: Currently logged-in user
- **eco_language**: Selected language
- **eco_dark**: Dark mode preference
- **eco_seed_version**: Data migration version

## 🎨 Design Highlights

- **Color Scheme**: Green theme (eco-friendly branding)
- **Typography**: DM Sans font family
- **Responsive**: Mobile-first design with hamburger menu
- **Accessibility**: Proper ARIA labels and keyboard navigation
- **Professional Invoice**: Clean, print-ready invoice layout with company branding

## 🔄 Current Workflow Example

1. **Superior logs in** with test@ecopest.com
2. **Creates a new bill**:
   - Selects customer (or creates new)
   - Adds services (e.g., "Fumigation Treatment for Wooden Pallets")
   - Selects location (e.g., "Apartment")
   - Service description auto-fills: "...carried out at your **Apartment** premises."
   - Enters quantity and price
   - Reviews invoice preview with all calculations
3. **Requests verification** from an assistant with optional note
4. **Assistant receives notification**, reviews, and approves/rejects
5. **Superior gets notification** of approval/rejection
6. **Bill can be exported** as PDF or Excel
7. **Cross-tab sync** updates all open tabs in real-time

## 📦 Dependencies Installed

### Python Packages (27 packages)
- fastapi, uvicorn, motor, pymongo
- pydantic, python-dotenv, bcrypt
- pytest, black, isort, flake8, mypy
- emergentintegrations (LLM support)
- And more...

### Node Packages (56 dependencies)
- React 19, React Router v7
- 40+ Radix UI components
- Tailwind CSS, lucide-react
- axios, date-fns, recharts
- xlsx, html2pdf.js
- And more...

## 🐛 Known Issues & Warnings

1. **Frontend Compilation Warnings** (non-breaking):
   - Source map missing for html2pdf.js (cosmetic only)
   - React Hook dependency warning in InvoicePreview.jsx
   - Peer dependency warnings for react-day-picker and recharts

2. **MongoDB Integration**:
   - Backend has MongoDB setup but frontend uses localStorage
   - Future enhancement: Move data persistence to MongoDB

## 🔮 Future Development Opportunities

1. **Backend Integration**:
   - Migrate localStorage data to MongoDB
   - Implement proper authentication with JWT
   - Add API endpoints for all CRUD operations

2. **Features**:
   - Email notifications (SendGrid/Resend)
   - SMS notifications for OTP (Twilio)
   - Recurring invoices
   - Payment tracking
   - Customer portal for invoice viewing
   - Advanced analytics and reporting
   - Bulk invoice generation
   - Invoice templates customization
   - Tax compliance reports

3. **Improvements**:
   - Dark mode full implementation
   - Offline mode with service worker
   - Mobile app (React Native)
   - Multi-company support
   - Role-based permissions expansion
   - Audit logs
   - Data backup and restore

## 📞 Support

- **Build Tool**: Emergent AI
- **Repository**: https://github.com/bhatsuraj/Billsoftware.git (branch: update3)
- **Clone Date**: May 9, 2025 (08:00 UTC)

---

✅ **Status**: Application successfully cloned, configured, and running
🌐 **Preview**: https://billing-preview-12.preview.emergentagent.com
📅 **Setup Date**: May 9, 2025
