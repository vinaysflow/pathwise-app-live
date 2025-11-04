# PathWise Production Deployment Guide

## 📋 Prerequisites

- Node.js 18+ installed
- Supabase project configured
- Domain name ready
- SSL certificates (handled by hosting platform)
- Environment variables prepared

## 🔐 Step 1: Environment Configuration

Create `.env.production`:

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Application URLs
VITE_APP_URL=https://pathwise.app
VITE_API_URL=https://api.pathwise.app

# Feature Flags (Optional)
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_ERROR_TRACKING=true

# External APIs (Optional)
VITE_COLLEGE_SCORECARD_API_KEY=your-api-key
```

## 🏗️ Step 2: Build for Production

```bash
# Install dependencies
npm install

# Run linter
npm run lint

# Run tests
npm test

# Build for production
npm run build

# Preview production build locally
npm run preview
```

## 🚀 Step 3: Deploy to Platform

### Option A: Netlify

#### Using Netlify CLI

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Initialize site
netlify init

# Deploy to production
netlify deploy --prod
```

#### Using Netlify UI

1. Go to [https://app.netlify.com](https://app.netlify.com)
2. Click "Add new site" → "Import an existing project"
3. Connect to your Git repository
4. Configure build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
5. Add environment variables from `.env.production`
6. Click "Deploy site"

#### netlify.toml Configuration

Create `netlify.toml` in project root:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[build.environment]
  NODE_VERSION = "18"
```

### Option B: Vercel

#### Using Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy to production
vercel --prod
```

#### Using Vercel UI

1. Go to [https://vercel.com](https://vercel.com)
2. Click "Add New" → "Project"
3. Import your Git repository
4. Configure:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add environment variables
6. Click "Deploy"

#### vercel.json Configuration

Create `vercel.json`:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### Option C: AWS Amplify

1. Go to AWS Amplify Console
2. Connect repository
3. Configure build settings:
   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: dist
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
   ```
4. Add environment variables
5. Deploy

## 🌐 Step 4: Configure DNS

### Using Custom Domain

#### Netlify
1. Go to Site settings → Domain management
2. Add custom domain
3. Configure DNS records:
   ```
   Type: A
   Name: @
   Value: <Netlify Load Balancer IP>

   Type: CNAME
   Name: www
   Value: <your-site>.netlify.app
   ```

#### Vercel
1. Go to Project settings → Domains
2. Add domain
3. Update DNS:
   ```
   Type: CNAME
   Name: @
   Value: cname.vercel-dns.com
   ```

## ✅ Step 5: Post-Deployment Verification

### Automated Checks

```bash
# Check if site is accessible
curl -I https://pathwise.app

# Test API endpoints
curl https://pathwise.app/api/health

# Run smoke tests
npm run test:e2e:production
```

### Manual Checks

- [ ] Homepage loads correctly
- [ ] User can sign up/login
- [ ] Database operations work
- [ ] File uploads work (if applicable)
- [ ] All pages accessible
- [ ] No console errors
- [ ] Mobile responsiveness
- [ ] SSL certificate valid

## 📊 Step 6: Monitoring Setup

### Error Tracking (Sentry)

```bash
# Install Sentry
npm install @sentry/react @sentry/tracing

# Add to main.tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: import.meta.env.MODE,
  tracesSampleRate: 1.0
});
```

### Analytics (Google Analytics 4)

Add to `index.html`:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

### Performance Monitoring

Use Netlify Analytics or Vercel Analytics (built-in):
- Page views
- Load times
- Geographic distribution
- Device breakdown

## 🔄 Step 7: CI/CD Setup

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Build
        run: npm run build
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}

      - name: Deploy to Netlify
        uses: netlify/actions/cli@master
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
        with:
          args: deploy --prod
```

## 🔙 Rollback Plan

### Netlify
```bash
# List recent deployments
netlify sites:list

# Rollback to previous deployment
netlify rollback
```

### Vercel
```bash
# List deployments
vercel ls

# Promote previous deployment
vercel promote <deployment-url>
```

### Manual Rollback
1. Revert Git commit
2. Trigger new deployment
3. Verify rollback successful

## 📱 Step 8: Mobile App (Optional)

### Progressive Web App (PWA)

Already configured! Users can install PathWise:
- **Chrome**: Click "Install" in address bar
- **iOS Safari**: Share → Add to Home Screen
- **Android**: "Add to Home Screen" prompt

### Native App (Future)

Consider using:
- **React Native**: Reuse components
- **Capacitor**: Wrap existing web app
- **Flutter**: Build separate native app

## 🎯 Performance Optimization

### Lighthouse Score

Run audit:
```bash
npm install -g @lhci/cli

lhci autorun --config=lighthouserc.json
```

Target scores:
- Performance: 90+
- Accessibility: 95+
- Best Practices: 95+
- SEO: 100

### CDN Configuration

Already handled by Netlify/Vercel:
- Automatic asset optimization
- Brotli/Gzip compression
- Edge caching
- Image optimization

## 📧 Step 9: Email Configuration (Optional)

For notification emails:

1. **SendGrid**
   ```bash
   npm install @sendgrid/mail
   ```

2. **AWS SES**
   ```bash
   npm install @aws-sdk/client-ses
   ```

3. **Resend** (Recommended)
   ```bash
   npm install resend
   ```

## 🔒 Security Checklist

- [ ] HTTPS enforced
- [ ] Environment variables secured
- [ ] API keys not in source code
- [ ] SQL injection prevention (RLS in Supabase)
- [ ] XSS protection
- [ ] CSRF protection
- [ ] Rate limiting configured
- [ ] Regular security audits

## 📝 Post-Deployment Tasks

### Day 1
- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Verify all features working
- [ ] Test critical user flows

### Week 1
- [ ] Review analytics data
- [ ] Address any bugs
- [ ] Optimize slow queries
- [ ] Update documentation

### Month 1
- [ ] Analyze user behavior
- [ ] Plan feature improvements
- [ ] Review infrastructure costs
- [ ] Update dependencies

## 🆘 Troubleshooting

### Build Fails
```bash
# Clear cache and rebuild
rm -rf node_modules dist .cache
npm install
npm run build
```

### Environment Variables Not Working
- Check variable names (must start with VITE_)
- Verify values in hosting platform
- Restart deployment

### Database Connection Issues
- Verify Supabase URL and key
- Check RLS policies
- Review network logs

### Slow Performance
- Enable caching
- Optimize images
- Lazy load components
- Use code splitting

## 🎉 Success!

Your PathWise application is now live in production!

**Next Steps:**
1. Share with users
2. Gather feedback
3. Iterate and improve
4. Scale as needed

---

**Need Help?**
- Documentation: [https://docs.pathwise.app](https://docs.pathwise.app)
- Support: [support@pathwise.app](mailto:support@pathwise.app)
- GitHub Issues: [github.com/yourorg/pathwise/issues](https://github.com/yourorg/pathwise/issues)
