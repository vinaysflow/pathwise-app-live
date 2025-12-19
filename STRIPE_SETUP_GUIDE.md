# Stripe Setup Guide for PathWise App

**Date**: 2025-12-08
**Purpose**: Enable payment processing for $89.99/year PLUS subscription tier

---

## Step 1: Create Stripe Account

### 1.1 Sign Up
1. Visit https://dashboard.stripe.com/register
2. Enter your email, name, and password
3. Choose **United States** as your country
4. Select **Software/SaaS** as your business type

### 1.2 Activate Your Account
1. Verify your email address (check inbox)
2. Complete business details:
   - Business name: **PathWise** (or your legal entity)
   - Website: Your production URL (or leave blank for now)
   - Industry: **Education Technology**
3. **Skip** bank account setup for now (you can add it later)

---

## Step 2: Get API Keys

### 2.1 Locate API Keys
1. Log into Stripe Dashboard: https://dashboard.stripe.com
2. Click **Developers** → **API keys** (top right)
3. You'll see two modes: **Test mode** and **Production mode**

### 2.2 Copy Test Mode Keys
**Start with TEST MODE to develop safely:**

1. Ensure **"Test mode"** toggle is ON (top right, orange indicator)
2. Copy these two keys:
   - **Publishable key** (starts with `pk_test_...`)
   - **Secret key** (click "Reveal" to see, starts with `sk_test_...`)

### 2.3 Test Credit Cards
For testing, use these fake cards (they won't charge real money):
- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- **3D Secure**: `4000 0025 0000 3155`
- Any future expiration date (e.g., `12/34`)
- Any 3-digit CVC (e.g., `123`)
- Any ZIP code (e.g., `12345`)

---

## Step 3: Configure Environment Variables

### 3.1 Add to `.env` File
Open `/Users/vinaytripathi/Documents/MyPathWiz/pathwise-app/.env` and add:

```bash
# ========================================
# STRIPE CONFIGURATION
# ========================================

# Publishable Key (safe to expose in client-side code)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE

# Secret Key (NEVER expose this - server-side only)
# For now, we'll use this in development, but production should use Netlify Functions
STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE

# Webhook Secret (get this after setting up webhooks in Step 4)
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE

# Product/Price IDs (we'll generate these in Step 5)
VITE_STRIPE_ANNUAL_PRICE_ID=price_YOUR_ANNUAL_PRICE_ID_HERE
```

### 3.2 Update `.env.example`
Add placeholders (without real values):

```bash
# Stripe Configuration
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
VITE_STRIPE_ANNUAL_PRICE_ID=price_...
```

---

## Step 4: Create Annual Subscription Product

### 4.1 Create Product in Stripe Dashboard
1. Go to **Products** → **Add product**
2. Fill in details:
   - **Name**: PathWise PLUS (Annual)
   - **Description**: Full access to college matching, essay feedback, financial aid calculator, unlimited applications, and exclusive scholarships
   - **Image**: Upload PathWise logo (optional)
3. Pricing details:
   - **Pricing model**: Standard pricing
   - **Price**: $89.99 USD
   - **Billing period**: Yearly
4. Click **Save product**

### 4.2 Copy Price ID
1. After saving, click on the product you just created
2. In the **Pricing** section, you'll see the **Price ID** (starts with `price_...`)
3. Copy this ID
4. Add it to your `.env` file as `VITE_STRIPE_ANNUAL_PRICE_ID`

---

## Step 5: Set Up Webhooks (For Production)

**NOTE**: You can skip this for now and do it when deploying to production.

### Why Webhooks?
Webhooks let Stripe notify your app when events occur (e.g., subscription created, payment succeeded, subscription canceled).

### 5.1 Create Webhook Endpoint
1. Go to **Developers** → **Webhooks**
2. Click **Add endpoint**
3. Enter endpoint URL:
   - **Development**: Use ngrok or Stripe CLI for testing
   - **Production**: `https://yourdomain.com/.netlify/functions/stripe-webhook`
4. Select events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Click **Add endpoint**

### 5.2 Copy Webhook Signing Secret
1. After creating the endpoint, click on it
2. Copy the **Signing secret** (starts with `whsec_...`)
3. Add it to your `.env` file as `STRIPE_WEBHOOK_SECRET`

---

## Step 6: Install Stripe Dependencies

I'll handle this for you automatically. The following packages will be installed:

```bash
npm install @stripe/stripe-js stripe
```

**What these do:**
- `@stripe/stripe-js`: Client-side Stripe integration (for checkout UI)
- `stripe`: Server-side Stripe API (for creating checkout sessions)

---

## Step 7: Database Setup

### 7.1 Add Subscription Columns to Supabase

We need to track which users have paid subscriptions. Run this SQL in Supabase:

```sql
-- Add subscription tracking to user_profiles table
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'free';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS subscription_start_date TIMESTAMP;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS subscription_end_date TIMESTAMP;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_stripe_customer_id ON user_profiles(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_subscription_status ON user_profiles(subscription_status);

-- Create subscription_events table for audit trail
CREATE TABLE IF NOT EXISTS subscription_events (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  event_type TEXT NOT NULL,
  stripe_event_id TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Step 8: Testing Checklist

Before going live, test these scenarios:

### Test Mode Testing:
- [ ] User clicks "Subscribe to PLUS" button
- [ ] Stripe checkout page opens
- [ ] Enter test card: `4242 4242 4242 4242`
- [ ] Payment succeeds
- [ ] User is redirected back to app
- [ ] Subscription status updates in database
- [ ] User sees PLUS features unlocked
- [ ] Dashboard shows "PLUS" badge

### Edge Cases:
- [ ] Test declined card: `4000 0000 0000 0002`
- [ ] Test 3D Secure: `4000 0025 0000 3155`
- [ ] Cancel subscription in Stripe Dashboard → Verify app updates
- [ ] Expired subscription → Verify app downgrades to FREE tier

---

## Step 9: Production Deployment

### When Ready to Accept Real Payments:

1. **Switch to Production Mode** in Stripe Dashboard
2. **Complete account activation**:
   - Add business details
   - Add bank account for payouts
   - Verify identity (may require ID upload)
3. **Copy PRODUCTION keys**:
   - Replace `pk_test_...` with `pk_live_...`
   - Replace `sk_test_...` with `sk_live_...`
4. **Update environment variables** in Netlify:
   - Go to Netlify Dashboard → Site settings → Environment variables
   - Add production Stripe keys
5. **Create production webhook**:
   - Add endpoint: `https://yourdomain.com/.netlify/functions/stripe-webhook`
   - Copy new webhook secret
6. **Test with real card** (charge yourself $0.50 to verify)

---

## Security Best Practices

### DO:
✅ Use environment variables for all keys
✅ Keep `STRIPE_SECRET_KEY` on server-side only (Netlify Functions)
✅ Verify webhook signatures
✅ Use HTTPS in production
✅ Log all subscription events to database

### DON'T:
❌ Commit API keys to git
❌ Expose secret key in client-side code
❌ Skip webhook signature verification
❌ Store credit card numbers (Stripe handles this)

---

## Troubleshooting

### "Publishable key is invalid"
- Make sure you copied the full key (starts with `pk_test_` or `pk_live_`)
- Check for extra spaces or line breaks
- Verify `.env` file has correct variable name

### "Payment method required"
- Ensure you're using a test card in test mode
- Verify card number is `4242 4242 4242 4242` (no spaces in code)

### "Webhook signature verification failed"
- Ensure `STRIPE_WEBHOOK_SECRET` matches the webhook in Stripe Dashboard
- Check that webhook URL matches your deployed function

### "Subscription not updating in app"
- Verify webhook is receiving events (check Stripe Dashboard → Developers → Webhooks → Recent events)
- Check database for subscription_events entries
- Ensure user_id is correctly linked

---

## Cost Estimate

**Stripe Pricing**:
- **2.9% + $0.30** per successful charge
- **No monthly fees** for standard plan
- **No setup fees**

**Example**:
- Charge: $89.99
- Stripe fee: $2.92 (2.9%) + $0.30 = **$3.22**
- You receive: **$86.77** per annual subscription

**At 100 subscribers**:
- Gross revenue: $8,999
- Stripe fees: $322
- Net revenue: **$8,677**

---

## Next Steps

Once you complete Steps 1-3 above, I will:
1. ✅ Install Stripe dependencies
2. ✅ Create Stripe service module
3. ✅ Build PricingPage component
4. ✅ Add PaywallBanner component
5. ✅ Integrate checkout flow
6. ✅ Add subscription verification
7. ✅ Create Netlify Function for webhook handling

**Ready to proceed!** 🚀

Let me know once you have:
- [ ] Stripe account created
- [ ] Test mode API keys copied
- [ ] Product created with Price ID

Then I'll start building the payment infrastructure.
