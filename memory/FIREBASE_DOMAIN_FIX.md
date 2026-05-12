# 🔥 CRITICAL: Firebase Domain Authorization Required

## ⚠️ Action Required to Fix Login Error

You're seeing this error:
```
Firebase: Error (auth/network-request-failed)
```

This happens because your domain is **not authorized** in Firebase Console.

---

## 📋 Quick Fix (5 minutes)

### Step 1: Identify Your Domain
Your current domain is:
```
billing-preview-12.preview.emergentagent.com
```

### Step 2: Open Firebase Console
1. Go to: https://console.firebase.google.com
2. Sign in with your Google account
3. Select project: **ecopestsolutions-221d9**

### Step 3: Navigate to Authorized Domains
1. Click **Authentication** (🔐) in the left sidebar
2. Click **Settings** tab at the top
3. Scroll to **Authorized domains** section

### Step 4: Add Your Domain
1. Click **Add domain** button
2. Enter: `billing-preview-12.preview.emergentagent.com`
3. Click **Add**

### Step 5: Verify
1. Wait 30 seconds for changes to propagate
2. Refresh your app
3. Try logging in again

---

## 🎯 What Domains to Add

For complete coverage, add these domains:

### Preview/Staging:
```
billing-preview-12.preview.emergentagent.com
```

### Development:
```
localhost
127.0.0.1
```

### Production (when you deploy):
```
yourdomain.com
www.yourdomain.com
```

---

## 📸 Visual Guide

### Where to find it:
```
Firebase Console
└── 📂 Select Project (ecopestsolutions-221d9)
    └── 🔐 Authentication
        └── ⚙️ Settings
            └── 📋 Authorized domains
                └── ➕ Add domain
```

### What it looks like:
- You'll see a list of authorized domains
- Default domains (firebaseapp.com) are already there
- Click the blue "Add domain" button
- Paste your domain (without https://)
- Click "Add"

---

## 🐛 Troubleshooting

### Still getting the error after adding domain?

1. **Clear browser cache**
   - Press Ctrl+Shift+Delete (Windows) or Cmd+Shift+Delete (Mac)
   - Clear cached images and files
   - Close and reopen browser

2. **Wait a few minutes**
   - Firebase changes take 1-2 minutes to propagate
   - Be patient and try again

3. **Try incognito/private mode**
   - This rules out cache issues
   - Press Ctrl+Shift+N (Chrome) or Cmd+Shift+N (Safari)

4. **Verify domain spelling**
   - Go to your app URL bar
   - Copy the exact domain
   - Make sure it matches what you added in Firebase

5. **Check Firebase project**
   - Make sure you're in the correct project (ecopestsolutions-221d9)
   - Check the project selector in top-left

### Error persists?

Check these:

1. **API Key valid?**
   - Frontend .env has correct REACT_APP_FIREBASE_API_KEY
   - Match with Firebase Console → Project Settings → General

2. **Internet connection**
   - Firebase needs internet to verify
   - Check if firewall/VPN is blocking googleapis.com

3. **Firebase status**
   - Check: https://status.firebase.google.com
   - Ensure no outages

---

## 💡 Understanding the Error

**What's happening:**
- Firebase requires explicit domain authorization for security
- When you try to authenticate, Firebase checks if your domain is allowed
- If not found → `auth/network-request-failed`

**Why it happens:**
- Default: only localhost and *.firebaseapp.com are authorized
- Preview/production domains must be manually added
- This prevents unauthorized apps from using your Firebase project

**How the fix works:**
- Adding domain to whitelist tells Firebase "this domain is safe"
- Firebase then allows authentication requests from that domain
- Security maintained, app works ✅

---

## ✅ Verification

After adding the domain, test:

### Email Login:
1. Go to `/login`
2. Click Email tab
3. Enter your email
4. Click "Send Magic Link"
5. Should see: "Check your inbox 📩" (not an error)

### Phone Login:
1. Go to `/login`
2. Click Phone tab
3. Select country code
4. Enter phone number
5. Click "Send OTP via SMS"
6. Should see: "OTP sent to..." (not an error)

If you see success messages → ✅ Domain authorized correctly!

---

## 🎓 Additional Resources

- [Firebase Auth Domains Docs](https://firebase.google.com/docs/auth/web/redirect-best-practices)
- [Troubleshooting Auth Errors](https://firebase.google.com/docs/auth/admin/errors)
- [Firebase Console](https://console.firebase.google.com)

---

## 🆘 Still Need Help?

If you've followed all steps and still seeing errors:

1. **Take a screenshot** of:
   - Firebase Console → Authorized domains list
   - Your browser error console (F12 → Console tab)
   - The exact error message

2. **Check the browser console**:
   - Press F12
   - Go to Console tab
   - Look for detailed Firebase error messages
   - Share those for better diagnosis

3. **Verify Firebase project ownership**:
   - Ensure you have access to ecopestsolutions-221d9
   - Check with project owner if needed

---

**This is a one-time setup. Once configured, authentication will work for all users! 🎉**
