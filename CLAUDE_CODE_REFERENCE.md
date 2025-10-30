# Claude Code Quick Reference

## 🚀 Getting Started

```bash
claude                          # Start Claude Code in current directory
claude --version                # Check version
claude -p "task description"    # Run one-off task
```

## 📝 Slash Commands

```bash
/help                          # Show all available commands
/settings                      # View/change settings
/bug                           # Report a bug
/install-github-app            # Set up PR reviews
/terminal-setup                # Fix terminal settings (Shift+Enter)
/hooks                         # Configure hooks
```

## 🎯 Effective Prompts

### Component Extraction
```
Extract the [ComponentName] from index.html.backup:
1. Create src/components/[ComponentName].jsx
2. Use modern React hooks
3. Add PropTypes
4. Add JSDoc comments
5. Test integration with App.jsx
```

### Test-Driven Development
```
Write tests for [FunctionName] using TDD:
1. Write comprehensive tests first
2. Verify tests fail
3. Implement to pass tests
4. Don't modify tests after writing
5. Keep iterating until all pass
```

### Debugging
```
Debug this error: [paste error message]
1. Analyze the codebase
2. Identify root cause
3. Implement fix
4. Add test to prevent regression
5. Verify fix works
```

### Refactoring
```
Refactor [FileName] to:
1. Improve readability
2. Extract reusable functions
3. Add error handling
4. Optimize performance
5. Maintain all functionality
```

### Code Review
```
Review [FileName] for:
1. Bugs and security issues
2. Performance problems
3. Best practice violations
4. Missing error handling
5. Test coverage gaps
```

## 🔧 Advanced Usage

### Parallel Work
```bash
# Terminal 1 - Components
claude

# Terminal 2 - Tests
claude

# Terminal 3 - Documentation
claude
```

### Hooks
```bash
# Auto-run tests after file changes
/hooks

# Then in Claude:
Set up PostToolUse hook to run tests after src/ modifications
```

### Custom Commands
```
Create a custom command @test-component that:
1. Writes tests for a component
2. Runs the tests
3. Reports coverage
4. Creates a summary

Usage: @test-component SchoolCard
```

## 💡 Best Practices

### Research → Plan → Implement
```
Step 1: Research [feature] in the codebase
Step 2: Create detailed implementation plan
Step 3: [Review plan, then] Implement the plan
```

### Iterative Development
```
Build [feature] incrementally:
1. Create minimal working version
2. Add tests
3. Extend functionality
4. Add edge case handling
5. Optimize performance
```

### Safe Refactoring
```
Before refactoring [component]:
1. Write comprehensive tests
2. Verify tests pass
3. Refactor code
4. Ensure tests still pass
5. Review changes
```

## 🎨 Project-Specific Shortcuts

### PathWise Migration
```
@migrate [ComponentName]        # Extract component + tests
@analyze                        # Analyze code quality
@test-matching                  # Test matching algorithm
@check-mobile                   # Verify mobile responsiveness
```

### Quick Tasks
```
Add error boundary around [component]
Optimize [function] for performance
Add loading state to [component]
Document [file] with JSDoc comments
```

## 🐛 Troubleshooting

### Skip Permissions
```bash
claude --dangerously-skip-permissions
```

### Clear Cache
```bash
rm -rf ~/.claude/cache
claude
```

### Debug Mode
```bash
claude --verbose
```

## 🎓 Example Workflows

### New Feature
```
1. Research existing similar features
2. Create implementation plan
3. Write tests first (TDD)
4. Implement feature
5. Verify tests pass
6. Create PR with /install-github-app
```

### Bug Fix
```
1. Reproduce the bug
2. Write test that fails
3. Fix implementation
4. Verify test passes
5. Add regression test
6. Commit with descriptive message
```

### Refactoring
```
1. Ensure test coverage exists
2. Run tests (baseline)
3. Refactor code
4. Run tests (verify no breaks)
5. Review performance impact
6. Document changes
```

## 🔗 Resources

- Docs: https://docs.claude.com/en/docs/claude-code
- Best Practices: https://anthropic.com/engineering/claude-code-best-practices
- Discord: https://discord.gg/claude-ai

## 🎯 Quick Tips

✅ **DO:**
- Be specific in prompts
- Use TDD for critical code
- Research before implementing
- Commit frequently
- Review changes before accepting

❌ **DON'T:**
- Give vague instructions
- Skip testing
- Rush through refactoring
- Accept changes blindly
- Modify tests after writing them

---

**Remember:** Claude Code is most effective when you:
1. Give clear, specific instructions
2. Let it research and plan first
3. Use TDD for quality
4. Review and iterate
