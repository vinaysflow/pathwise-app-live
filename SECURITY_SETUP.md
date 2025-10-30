# 🔒 Security Setup Guide

## ⚠️ CRITICAL: Environment Variables Migration

This guide walks you through securing your credentials that were previously hardcoded in `index.html.backup`.

---

## 🚨 Immediate Actions Required

### 1. Verify .env.local is Created
The `.env.local` file has been created with your current credentials. **This file is gitignored and will NOT be committed.**

```bash
# Verify the file exists
ls -la .env.local

# Verify it's in .gitignore
cat .gitignore | grep ".env"
```

### 2. Update Your Code

Replace the hardcoded credentials in your source files with environment variables.

#### Option A: Create New Supabase Client File (Recommended)

Create `src/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check your .env.local file.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

Then import it everywhere you need Supabase:
```typescript
import { supabase } from './lib/supabase'
```

#### Option B: Update Existing Code in index.html

Find lines 294-296 in your working files and replace:

**OLD (INSECURE):**
```javascript
const SUPABASE_URL = 'https://ukcvwwjvovgwfmzkxkzm.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Dkyhf6I2nEq7eKkrAbkQyQ_PmbVTYlS';
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

**NEW (SECURE):**
```javascript
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing Supabase credentials. Check your .env.local file.');
}

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

### 3. Update Web3Forms Integration

Find lines 3921 and 4001 where `accessKey` is defined:

**OLD (INSECURE):**
```javascript
const accessKey = 'fdedb2eb-d1a2-4b3a-9d16-ef173e5a3973';
```

**NEW (SECURE):**
```javascript
const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

if (!accessKey) {
  console.error('Missing Web3Forms access key. Feedback submission will fail.');
  // Handle gracefully - show error to user
}
```

---

## 🔐 Environment Variables Reference

### Available Variables

| Variable | Purpose | Required | Default |
|----------|---------|----------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL | ✅ Yes | None |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous/public key | ✅ Yes | None |
| `VITE_WEB3FORMS_ACCESS_KEY` | Web3Forms API key for feedback | ✅ Yes | None |
| `VITE_GA_MEASUREMENT_ID` | Google Analytics tracking ID | ❌ No | None |

### Important Notes

1. **Vite Prefix Required**: All environment variables MUST start with `VITE_` to be exposed to the client
2. **No Secrets in Client**: Only use public/anonymous keys in client-side code
3. **Restart Dev Server**: After changing `.env.local`, restart your dev server

---

## 🚀 Deployment Setup

### Vercel

1. Go to your project settings in Vercel
2. Navigate to **Environment Variables**
3. Add each variable:

```
VITE_SUPABASE_URL = https://ukcvwwjvovgwfmzkxkzm.supabase.co
VITE_SUPABASE_ANON_KEY = sb_publishable_Dkyhf6I2nEq7eKkrAbkQyQ_PmbVTYlS
VITE_WEB3FORMS_ACCESS_KEY = fdedb2eb-d1a2-4b3a-9d16-ef173e5a3973
```

4. Select environments: **Production**, **Preview**, **Development**
5. Click **Save**

### Netlify

1. Go to **Site settings** → **Environment variables**
2. Click **Add a variable**
3. Add each variable:

```
Key: VITE_SUPABASE_URL
Value: https://ukcvwwjvovgwfmzkxkzm.supabase.co

Key: VITE_SUPABASE_ANON_KEY
Value: sb_publishable_Dkyhf6I2nEq7eKkrAbkQyQ_PmbVTYlS

Key: VITE_WEB3FORMS_ACCESS_KEY
Value: fdedb2eb-d1a2-4b3a-9d16-ef173e5a3973
```

4. Select scopes: **All deploys**
5. Click **Save**

### GitHub Actions (if using CI/CD)

Add to your repository secrets:

1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Add each secret:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_WEB3FORMS_ACCESS_KEY`

Then in your workflow file (`.github/workflows/deploy.yml`):

```yaml
env:
  VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
  VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
  VITE_WEB3FORMS_ACCESS_KEY: ${{ secrets.VITE_WEB3FORMS_ACCESS_KEY }}
```

### Railway

1. Go to your project
2. Click **Variables** tab
3. Add each variable (Railway automatically detects Vite variables)

### Render

1. Go to **Environment** tab
2. Add each environment variable
3. Deploy

---

## ✅ Verification Checklist

After updating your code, verify everything works:

- [ ] `.env.local` file exists and contains credentials
- [ ] `.env.local` is listed in `.gitignore`
- [ ] Code uses `import.meta.env.VITE_*` instead of hardcoded values
- [ ] Dev server restarts successfully
- [ ] Application loads without errors
- [ ] Supabase authentication works
- [ ] Feedback form submission works
- [ ] No credentials visible in browser DevTools → Sources
- [ ] No credentials in git history (check `git log --all --full-history --source -- '*env*'`)

### Test in Development

```bash
# Start dev server
npm run dev

# Check environment variables are loaded
# In browser console:
console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL);
// Should print: https://ukcvwwjvovgwfmzkxkzm.supabase.co
```

### Test Authentication Flow

1. Try to sign up
2. Try to sign in
3. Try to sign out
4. Verify no errors in console

### Test Feedback Form

1. Open feedback modal
2. Submit feedback
3. Verify submission succeeds
4. Check Web3Forms dashboard for submission

---

## 🆘 Troubleshooting

### "Environment variable is undefined"

**Problem:** `import.meta.env.VITE_SUPABASE_URL` returns `undefined`

**Solutions:**
1. Verify variable name starts with `VITE_`
2. Restart dev server (`Ctrl+C`, then `npm run dev`)
3. Check `.env.local` file exists and has correct syntax
4. No spaces around `=` sign

### "Supabase client creation failed"

**Problem:** Supabase client throws error on initialization

**Solutions:**
1. Verify Supabase project is active at https://app.supabase.com
2. Check API keys are correct (copy from Supabase dashboard)
3. Ensure `VITE_SUPABASE_ANON_KEY` is the **anonymous** key, not the service key

### "Feedback form not submitting"

**Problem:** Web3Forms returns error

**Solutions:**
1. Verify access key is correct
2. Test key at https://web3forms.com/
3. Check rate limits (free tier: 250/month)

### Build fails in deployment

**Problem:** Production build fails with "Missing environment variable"

**Solutions:**
1. Verify environment variables are set in deployment platform
2. Check variable names match exactly (case-sensitive)
3. Ensure variables are set for **production** environment

---

## 🔄 Key Rotation (Important!)

Since these credentials were previously committed to version control, consider rotating them:

### Rotate Supabase Keys

1. Go to https://app.supabase.com/project/ukcvwwjvovgwfmzkxkzm/settings/api
2. Click **Reset** next to the anonymous key
3. Copy new key
4. Update `.env.local`
5. Update deployment environment variables
6. Restart application

### Rotate Web3Forms Key

1. Go to https://web3forms.com/
2. Generate new access key
3. Update `.env.local`
4. Update deployment environment variables

---

## 📚 Additional Resources

- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [Supabase Security Best Practices](https://supabase.com/docs/guides/api/securing-your-api)
- [Web3Forms Documentation](https://docs.web3forms.com/)

---

## 🎯 Next Steps

1. **Immediate:**
   - [ ] Update code to use environment variables
   - [ ] Test locally
   - [ ] Commit changes (credentials are now safe!)

2. **Before Production:**
   - [ ] Set environment variables in deployment platform
   - [ ] Test authentication in production
   - [ ] Consider rotating keys

3. **Ongoing:**
   - [ ] Never commit `.env.local`
   - [ ] Use `.env.example` for documentation
   - [ ] Rotate keys periodically (every 90 days)

---

**🔒 Remember:** These credentials are public API keys (anon/publishable keys), not secret keys. However, they should still be protected from public repositories to prevent abuse and rate limiting issues.
