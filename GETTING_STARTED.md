# Getting Started with Claude Code for PathWise

This guide walks you through setting up and using Claude Code to migrate your monolithic PathWise application into a modern, maintainable React app.

## 📋 Prerequisites Checklist

Before you begin, make sure you have:

- [ ] Node.js 18 or newer installed
- [ ] Git installed
- [ ] A code editor (VS Code recommended)
- [ ] Terminal/command line access
- [ ] Claude.ai or Claude Console account

## 🚀 Step-by-Step Setup

### Step 1: Run the Setup Script

```bash
# Navigate to the project directory
cd pathwise-app

# Run the automated setup
./setup.sh
```

This will:
- Verify Node.js and npm are installed
- Install all dependencies
- Create .env file from template
- Initialize git repository

### Step 2: Configure Environment Variables

Open `.env` and add your actual credentials:

```bash
# Edit with your preferred editor
code .env
# or
nano .env
# or
vim .env
```

Fill in:
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key
- Other API keys as needed

### Step 3: Verify the Setup

```bash
# Start the dev server
npm run dev
```

You should see:
- Server running at http://localhost:3000
- A welcome screen confirming the setup

Press Ctrl+C to stop the server.

### Step 4: Install Claude Code

```bash
# Install globally
npm install -g @anthropic-ai/claude-code

# Verify installation
claude --version
```

### Step 5: Start Claude Code

```bash
# Make sure you're in the project directory
cd pathwise-app

# Start Claude Code
claude
```

**First time?** You'll be prompted to log in:
1. A browser window will open
2. Log in with your Claude.ai account
3. Authorize the application
4. Return to the terminal

## 🎯 Your First Claude Code Task

Now that you're set up, let's do your first migration task!

### Task 1: Analyze the Monolithic File

In the Claude Code terminal, type:

```
Analyze the index.html.backup file and create a detailed report on:

1. Main components and their responsibilities
2. State management patterns used
3. Data flow architecture
4. External dependencies and integrations
5. Potential bugs or code smells

Provide a markdown report with line number references.
```

Claude will:
- Read through the 17K lines
- Analyze the structure
- Create a comprehensive report
- Save it as `ANALYSIS.md`

### Task 2: Extract the First Component

Once you've reviewed the analysis, try:

```
Based on the analysis, let's extract the student profile component:

1. Create src/components/StudentProfile.jsx
2. Extract all student profile related code from index.html.backup
3. Convert to modern React with hooks
4. Add PropTypes for type safety
5. Add JSDoc comments
6. Ensure it integrates with the existing state management

Test that it works by importing it into App.jsx
```

Claude will:
- Create the component file
- Extract and refactor the code
- Add type checking
- Test the integration
- Show you what changed

### Task 3: Add Tests for the Component

```
Write comprehensive tests for the StudentProfile component:

1. Create tests/components/StudentProfile.test.jsx
2. Test all user interactions
3. Test edge cases (empty data, invalid input)
4. Test state updates
5. Ensure 80%+ code coverage

Run the tests and fix any issues found.
```

## 🎨 Claude Code Tips & Tricks

### Use Research → Plan → Implement Pattern

For complex tasks, always ask Claude to research first:

```
Research the college matching algorithm in index.html.backup 
(around lines 10000-12000). Create a detailed plan for:
1. Extracting it into separate functions
2. Adding comprehensive tests
3. Optimizing performance
4. Improving maintainability

Don't implement yet - just create the plan.
```

Then review the plan and say:

```
The plan looks good. Proceed with implementation.
```

### Use Test-Driven Development

For critical features:

```
Let's use TDD for the financial calculator:

1. First, write tests for calculateFinancialFit() that cover:
   - Basic scenarios
   - Edge cases (zero income, max income)
   - Scholarship scenarios
   - Out-of-state tuition
2. Verify tests fail
3. Implement the function to pass tests
4. Don't modify tests after writing them

Keep iterating until all tests pass.
```

### Run Multiple Claude Instances

Open separate terminals for parallel work:

**Terminal 1:**
```bash
claude
# Work on components
```

**Terminal 2:**
```bash
claude
# Work on utility functions
```

**Terminal 3:**
```bash
claude
# Write tests
```

### Use Hooks for Automation

After you've done some work:

```
Set up a hook to automatically run tests after any file change:

1. Configure the PostToolUse hook
2. When files in src/ are modified, run npm test
3. Show results in the terminal
```

## 🐛 Common Issues & Solutions

### Issue: "Permission denied" when running commands

**Solution:**
```bash
claude --dangerously-skip-permissions
```

This is safe for your own codebase. It's like "yolo mode" in Cursor.

### Issue: Claude wants to modify too many files

**Solution:**
Be more specific in your prompts:

❌ Bad: "Refactor the app"
✅ Good: "Refactor only the SchoolCard component in src/components/SchoolCard.jsx"

### Issue: Tests are failing after refactoring

**Solution:**
```
The tests are failing after the refactor. Debug this:
1. Read the test output
2. Identify what broke
3. Fix the code (not the tests)
4. Run tests again
5. Repeat until all pass
```

### Issue: Lost track of changes

**Solution:**
```bash
# See what Claude changed
git status

# See detailed changes
git diff

# Create a commit to save progress
git add .
git commit -m "Checkpoint: Extracted StudentProfile component"
```

## 📊 Tracking Your Progress

### Migration Checklist

Create a migration tracking file:

```
Create MIGRATION_PROGRESS.md that tracks:
- [ ] Components extracted (0/10)
- [ ] Utility functions extracted (0/15)
- [ ] Tests written (0/25)
- [ ] Error handling added (0/8)
- [ ] Performance optimizations (0/5)

Update this file after each major task.
```

### Measure Code Quality

```
After extracting components, run a code quality check:
1. Run ESLint
2. Check test coverage
3. Analyze bundle size
4. Check for unused dependencies
5. Generate a report

Show me the results.
```

## 🎓 Advanced Claude Code Usage

### Custom Commands

Create shortcuts for common tasks:

```
Create a custom command @migrate-component that:
1. Extracts a component from index.html.backup
2. Creates the new .jsx file
3. Writes tests
4. Updates App.jsx to use it
5. Runs tests to verify

Usage: @migrate-component SchoolSearch
```

### CI/CD Integration

Once stable, set up automated testing:

```
Set up GitHub Actions to:
1. Run tests on every push
2. Run ESLint checks
3. Build the app
4. Deploy to staging if tests pass

Create .github/workflows/ci.yml
```

### Code Review Automation

```
Set up automatic PR reviews:
1. Install the GitHub app with /install-github-app
2. Configure to check for:
   - Security issues
   - Performance problems
   - Test coverage
   - Code quality issues
3. Focus on bugs, not style
```

## 🎯 Your Migration Roadmap

### Week 1: Foundation
- [ ] Extract core components (Dashboard, StudentProfile, SchoolSearch)
- [ ] Set up testing framework
- [ ] Add error boundaries

### Week 2: Features
- [ ] Extract matching algorithm
- [ ] Add comprehensive tests
- [ ] Optimize performance

### Week 3: Polish
- [ ] Security audit
- [ ] Mobile optimization
- [ ] Production deployment

### Week 4: Advanced
- [ ] Add TypeScript
- [ ] Performance monitoring
- [ ] Analytics integration

## 🆘 Getting Help

### In Claude Code:

```
/help          - Show available commands
/bug           - Report an issue
/settings      - View/change settings
```

### External Resources:

- [Claude Code Documentation](https://docs.claude.com/en/docs/claude-code)
- [Claude Developers Discord](https://discord.gg/claude-ai)
- [Best Practices](https://www.anthropic.com/engineering/claude-code-best-practices)

## 🎉 You're Ready!

You now have:
- ✅ A modern React setup
- ✅ Claude Code installed
- ✅ A clear migration path
- ✅ Testing framework ready
- ✅ Best practices guide

**Next command to run:**

```bash
claude
```

Then start with the analysis task above!

---

**Remember:** 
- Start small (one component at a time)
- Always test before moving on
- Commit frequently
- Let Claude do the heavy lifting!

Good luck with your migration! 🚀
