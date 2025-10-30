# MyPathWiz - College Planning Platform

Modern React application built with Vite, Tailwind CSS, and Supabase.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

```bash
cp .env.example .env
# Edit .env with your actual keys
```

### 3. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
pathwise-app/
├── src/
│   ├── components/      # React components
│   ├── utils/          # Utility functions (matching algorithms, etc.)
│   ├── services/       # API services (Supabase, external APIs)
│   ├── hooks/          # Custom React hooks
│   ├── App.jsx         # Main application component
│   ├── main.jsx        # Application entry point
│   └── index.css       # Global styles with Tailwind
├── public/             # Static assets
├── tests/              # Test files
├── index.html.backup   # Original 17K line monolithic file
└── index.html          # New Vite entry point
```

## 🤖 Using Claude Code for Migration

### Install Claude Code

```bash
npm install -g @anthropic-ai/claude-code
```

### Start Claude Code

```bash
cd pathwise-app
claude
```

### Recommended Migration Tasks

#### Task 1: Extract Core Components

```
"Analyze index.html.backup and extract the main React component 
(MyPathWizTracker) into proper component files:

1. Create src/components/Dashboard.jsx for the main dashboard
2. Create src/components/SchoolSearch.jsx for search functionality
3. Create src/components/StudentProfile.jsx for profile management
4. Create src/components/SchoolCard.jsx for displaying school info

Maintain all existing functionality. Add PropTypes for validation."
```

#### Task 2: Extract Utility Functions

```
"Extract all utility functions from index.html.backup into organized files:

1. src/utils/matching.js - All matching algorithms (calculateAcademicFit, etc.)
2. src/utils/calculations.js - Financial calculations
3. src/utils/dataCollection.js - Historical data collection functions
4. src/utils/storage.js - localStorage operations

Add JSDoc comments to all functions."
```

#### Task 3: Set Up Supabase Service

```
"Create src/services/supabase.js that:
1. Initializes Supabase client with environment variables
2. Exports all database operations as functions
3. Includes proper error handling
4. Add TypeScript JSDoc comments for better IDE support"
```

#### Task 4: Add Testing

```
"Create tests for the matching algorithm using TDD:

1. Create tests/matching.test.js
2. Write tests for all five fit calculations:
   - calculateAcademicFit
   - calculateFinancialFit
   - calculateProgramFit
   - calculateCampusFit
   - calculateOutcomesFit
3. Include edge cases and error scenarios
4. Run tests and verify they pass"
```

#### Task 5: Add Error Boundaries

```
"Add React Error Boundaries to prevent full app crashes:

1. Create src/components/ErrorBoundary.jsx
2. Wrap main sections of the app
3. Add user-friendly error messages
4. Include error logging for debugging"
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage
```

## 🏗️ Building for Production

```bash
# Create production build
npm run build

# Preview production build locally
npm run preview
```

## 📝 Development Workflow

1. **Feature Branch**: Create a new branch for each feature
   ```bash
   git checkout -b feature/school-matching-v2
   ```

2. **Use Claude Code**: Let Claude implement features with TDD
   ```bash
   claude
   # Then describe your feature
   ```

3. **Test**: Verify all tests pass
   ```bash
   npm test
   ```

4. **Commit**: Create descriptive commits
   ```bash
   git add .
   git commit -m "Add enhanced school matching algorithm with tests"
   ```

5. **Review**: Use Claude Code's PR review feature
   ```bash
   claude
   # Type: /install-github-app
   ```

## 🔧 Scripts

- `npm run dev` - Start development server
- `npm run build` - Create production build
- `npm run preview` - Preview production build
- `npm test` - Run tests
- `npm run lint` - Run ESLint

## 🌐 Deployment

The app is deployed to **mypathwiz.com**. 

To deploy:
1. Build the app: `npm run build`
2. Upload the `dist/` folder to your hosting provider
3. Ensure environment variables are set on the server

## 📚 Key Features to Migrate

- [ ] Student profile management
- [ ] School search and filtering
- [ ] College matching algorithm (5 fit calculations)
- [ ] Financial aid calculator
- [ ] Scholarship matching
- [ ] Essay analysis (AI-powered)
- [ ] Multi-user portal
- [ ] Historical data collection
- [ ] PWA functionality
- [ ] Mobile responsiveness

## 🐛 Known Issues to Fix

1. Production warnings about CDN usage ✅ FIXED
2. In-browser Babel compilation ✅ FIXED
3. Need proper error handling
4. Need comprehensive testing
5. Need proper TypeScript/JSDoc types
6. Need performance optimization

## 📖 Documentation

- Original monolithic file: `index.html.backup` (17,465 lines)
- Migration tracked in git commits
- Each component should have inline documentation

## 🤝 Contributing

When using Claude Code:
1. Always research before implementing
2. Create tests before code (TDD)
3. Document your changes
4. Verify mobile responsiveness

## 📄 License

Proprietary - Aurvia Global Consulting
