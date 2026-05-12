# Firebase Authentication Configuration Guide

## 🔥 Firebase Setup for ECO Pest Solutions Billing App

This guide helps you configure Firebase Authentication properly to avoid common errors like `auth/network-request-failed`.

---

## ⚠️ Common Error: `auth/network-request-failed`

**Cause**: Your application domain is not authorized in Firebase Console.

**Solution**: Add your domain to Firebase's authorized domains list (see below).

---

## 📋 Step-by-Step Setup

### 1. **Get Your Current Domain**

Open your application in a browser and run this in the console (F12 → Console):

```javascript
console.log('Add this to Firebase:', window.location.origin);
```

**Example outputs:**
- Local: `http://localhost:3000`
- Preview: `https://billing-preview-12.preview.emergentagent.com`
- Production: `https://yourdomain.com`

---

### 2. **Add Domain to Firebase Console**

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: **ecopestsolutions-221d9**
3. Navigate to: **Authentication → Settings → Authorized domains**
4. Click **"Add domain"**
5. Enter the domain from step 1 (without the path)
   - ✅ `billing-preview-12.preview.emergentagent.com`
   - ❌ `https://billing-preview-12.preview.emergentagent.com/login`

6. Click **Add**

---

### 3. **Required Authorized Domains**

Make sure these domains are authorized:

**For Development:**
```
✅ localhost
✅ 127.0.0.1
```

**For Preview/Staging:**
```
✅ billing-preview-12.preview.emergentagent.com
✅ *.preview.emergentagent.com (wildcard if supported)
```

**For Production:**
```
✅ yourdomain.com
✅ www.yourdomain.com (if applicable)
```

---

## 🔐 Firebase Configuration

Your Firebase config is stored in `/app/frontend/.env`:

```env
REACT_APP_FIREBASE_API_KEY=AIzaSyBQs2kkByD2DJW7akSZFe57AVJRFMJ2hoQ
REACT_APP_FIREBASE_AUTH_DOMAIN=ecopestsolutions-221d9.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=ecopestsolutions-221d9
REACT_APP_FIREBASE_STORAGE_BUCKET=ecopestsolutions-221d9.firebasestorage.app
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=44529773601
REACT_APP_FIREBASE_APP_ID=1:44529773601:web:2fd1ba29fac92c4bee4760
```

---

## 📱 Phone Authentication Setup

### Enable Phone Authentication in Firebase:

1. Firebase Console → Authentication → Sign-in method
2. Enable **Phone** provider
3. Click **Save**

### Test Phone Numbers (Optional)

For testing without sending real SMS:

1. Firebase Console → Authentication → Sign-in method → Phone
2. Scroll to "Phone numbers for testing"
3. Add test numbers (e.g., `+919876543210` → `123456`)

---

## 📧 Email Link Authentication Setup

### Enable Email Link Authentication:

1. Firebase Console → Authentication → Sign-in method
2. Enable **Email/Password** provider
3. Check "Email link (passwordless sign-in)"
4. Add your authorized domains (same as above)
5. Click **Save**

### Action URL Configuration:

The app uses this callback URL:
```
${window.location.origin}/login?mode=emailLink
```

This is automatically handled by the app. Just ensure the domain is authorized.

---

## 🧪 Testing Authentication

### Test Email Link:
1. Go to `/login`
2. Select **Email** tab
3. Enter email: `test@ecopest.com`
4. Click "Send Magic Link"
5. Check email inbox
6. Click the link (from same browser/device)

### Test Phone OTP:
1. Go to `/login`
2. Select **Phone** tab
3. Select country code (e.g., +91 for India)
4. Enter 10-digit number: `9876543210`
5. Click "Send OTP via SMS"
6. Enter the 6-digit OTP received
7. Click "Verify & Login"

---

## 🐛 Troubleshooting

### Error: `auth/network-request-failed`
**Fix**: Add your domain to Firebase authorized domains (see Step 2 above)

### Error: `auth/invalid-action-code`
**Fix**: The email link has expired. Request a new one.

### Error: `auth/quota-exceeded`
**Fix**: SMS quota exceeded. Use test phone numbers or wait 24 hours.

### Error: `auth/captcha-check-failed`
**Fix**: 
- Reload the page
- Try a different browser
- Check if third-party cookies are enabled

### Phone OTP not received
**Causes**:
- Phone number format incorrect (must be E.164: +919876543210)
- SMS quota exceeded
- Number blocked by Firebase

**Fix**:
- Use test phone numbers (see above)
- Check Firebase Console → Authentication → Usage for quota

### Email link not working
**Causes**:
- Opened on different device/browser
- Link expired (expires after 1 hour)
- Domain not authorized

**Fix**:
- Open on same device/browser
- Request new link
- Add domain to authorized domains

---

## 🔄 Backend Configuration

The backend service account is configured in `/app/backend/.env`:

```env
FIREBASE_SERVICE_ACCOUNT_JSON='{"type": "service_account", ...}'
```

This is used to:
- Verify Firebase ID tokens on the backend
- Create/manage users in Firebase
- Validate authentication

---

## 🎯 Quick Checklist

Before going live, ensure:

- [ ] Domain added to Firebase authorized domains
- [ ] Phone authentication enabled in Firebase
- [ ] Email link authentication enabled in Firebase
- [ ] Service account JSON configured in backend
- [ ] Test both email and phone login flows
- [ ] reCAPTCHA working (for phone auth)
- [ ] Email deliverability tested

---

## 📚 Additional Resources

- [Firebase Auth Documentation](https://firebase.google.com/docs/auth)
- [Authorized Domains Guide](https://firebase.google.com/docs/auth/web/redirect-best-practices)
- [Phone Auth Guide](https://firebase.google.com/docs/auth/web/phone-auth)
- [Email Link Auth Guide](https://firebase.google.com/docs/auth/web/email-link-auth)

---

## 🆘 Need Help?

If you're still experiencing issues:

1. Check browser console for detailed error messages
2. Check Firebase Console → Authentication → Usage for quotas
3. Verify all environment variables are set correctly
4. Test in incognito mode to rule out cache issues
5. Contact Firebase support for account-specific issues

---

**Last Updated**: May 2026
**Firebase Project**: ecopestsolutions-221d9
**App Version**: 1.0.0
