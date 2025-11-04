# Essay Service

Basic essay analysis and management tools for college application essays.

## Features

- Essay creation and management
- Word and character counting
- Readability analysis (Flesch-Kincaid score)
- Issue detection (length, structure, formatting)
- Version tracking and history (up to 10 versions per essay)
- Essay statistics and analytics
- React hook for easy integration

## Usage

### Basic Analysis

```typescript
import { EssayAnalyzer } from '@/services/essays';

const analyzer = new EssayAnalyzer();

// Analyze essay content
const analysis = analyzer.analyze(essayContent, 650);

console.log(`Word count: ${analysis.wordCount}`);
console.log(`Readability: ${analysis.readabilityGrade}`);
console.log(`Issues: ${analysis.issues.length}`);
console.log(`Strengths: ${analysis.strengths.join(', ')}`);
```

### Essay Management

```typescript
import { EssayManager } from '@/services/essays';

const manager = new EssayManager();

// Create new essay
const essay = manager.createEssay({
  schoolId: 'stanford-001',
  prompt: 'Why Stanford?',
  promptType: 'why-school',
  content: 'Your essay content...',
  status: 'draft'
});

// Update essay
manager.updateEssay(essay.id, {
  content: 'Updated content...',
  status: 'review'
});

// Get essay versions
const versions = manager.getVersions(essay.id);

// Restore previous version
manager.restoreVersion(essay.id, 2);

// Get statistics
const stats = manager.getStatistics();
console.log(`${stats.finalCount}/${stats.totalEssays} essays completed`);
```

## React Hook

```typescript
import { useEssays } from '@/services/essays';

function EssayEditor() {
  const {
    essays,
    createEssay,
    updateEssay,
    analyzeEssay,
    getStatistics
  } = useEssays();

  const [content, setContent] = useState('');
  const analysis = analyzeEssay(content, 650);

  return (
    <div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write your essay..."
      />

      <div>
        <p>Words: {analysis.wordCount}/650</p>
        <p>Readability: {analysis.readabilityGrade}</p>

        {analysis.issues.map((issue, i) => (
          <div key={i} className={issue.severity}>
            {issue.message}
            {issue.suggestion && <p>{issue.suggestion}</p>}
          </div>
        ))}

        {analysis.strengths.map((strength, i) => (
          <div key={i}>{strength}</div>
        ))}

        {analysis.suggestions.map((suggestion, i) => (
          <div key={i}>{suggestion}</div>
        ))}
      </div>
    </div>
  );
}
```

## Analysis Features

### Readability Scoring
Uses the Flesch Reading Ease formula:
- Score 0-100 (higher = easier to read)
- Grade level classification
- Optimal range for college essays: 60-70 (8th-10th grade)

### Issue Detection

**Length Issues:**
- Too short (< 100 words)
- Too long (exceeds limit)
- Near limit warning (> 95% of limit)

**Structure Issues:**
- No complete sentences
- Single long paragraph (> 300 words)

**Readability Issues:**
- Very long sentences (> 30 words average)

**Formatting Issues:**
- Tab characters
- Multiple blank lines

### Strengths Identification
- Good length (400-650 words)
- Sentence variety (15-25 words average)
- Well-structured paragraphs (3-6 paragraphs)

## Types

### Essay Status
- `draft` - Initial writing
- `review` - Ready for feedback
- `revision` - Being revised
- `final` - Completed

### Prompt Types
- `personal` - Common App / UC personal statement
- `supplemental` - School-specific supplementals
- `why-school` - "Why [School Name]?" prompts
- `why-major` - "Why this major?" prompts
- `other` - Other essay types

### Common Prompts

```typescript
import { COMMON_PROMPTS } from '@/services/essays';

// Access standard prompts
COMMON_PROMPTS.COMMON_APP_1
COMMON_PROMPTS.WHY_SCHOOL
COMMON_PROMPTS.WHY_MAJOR
// ... etc
```

### Essay Limits

```typescript
import { ESSAY_LIMITS } from '@/services/essays';

ESSAY_LIMITS.COMMON_APP           // 650 words
ESSAY_LIMITS.SUPPLEMENTAL_SHORT   // 250 words
ESSAY_LIMITS.SUPPLEMENTAL_MEDIUM  // 350 words
ESSAY_LIMITS.SUPPLEMENTAL_LONG    // 500 words
ESSAY_LIMITS.ACTIVITIES           // 150 words
ESSAY_LIMITS.MINIMUM              // 100 words
```

## Version Tracking

- Automatic version creation on content changes
- Keeps last 10 versions per essay
- Version restoration capability
- Timestamp tracking

```typescript
// View version history
const versions = manager.getVersions(essayId);
versions.forEach(v => {
  console.log(`Version ${v.version}: ${v.wordCount} words`);
  console.log(`Saved: ${v.timestamp}`);
});

// Restore old version
manager.restoreVersion(essayId, 2);
// Creates new version with old content
```

## Statistics

```typescript
const stats = manager.getStatistics();

// Available metrics:
stats.totalEssays        // Total number of essays
stats.draftCount         // Essays in draft status
stats.reviewCount        // Essays in review
stats.finalCount         // Completed essays
stats.totalWords         // Combined word count
stats.averageWordCount   // Average per essay
stats.completionRate     // finalCount / totalEssays
```

## Data Persistence

All essays and versions are automatically saved to `localStorage` with the key `pathwise-essays`.

Data includes:
- Essay content and metadata
- Version history
- Timestamps (automatically converted to Date objects)

## Integration Points

### Component #38 (Applications)
Link essays to specific applications:
```typescript
createEssay({
  schoolId: 'stanford-001',
  applicationId: 'app-stanford-001',
  prompt: 'Why Stanford?',
  promptType: 'why-school',
  content: essayContent,
  status: 'draft'
});
```

### Component #41 (Timeline)
Track essay deadlines:
```typescript
// Add essay deadline to timeline
timeline.addMilestone({
  type: 'application',
  title: 'Complete Stanford essays',
  date: new Date('2025-11-01'),
  applicationId: essay.applicationId
});
```

## Testing

Run tests with:
```bash
npm test src/services/essays/__tests__
```

Test coverage:
- **EssayAnalyzer**: 20 tests (word counting, analysis, readability, issues, suggestions)
- **EssayManager**: 18 tests (CRUD, versions, statistics, persistence)
- **Total**: 38 tests passing

## Future Enhancements

Planned features for future versions:

- [ ] AI-powered content suggestions
- [ ] Grammar checking integration (Grammarly API)
- [ ] Tone and style analysis
- [ ] Plagiarism detection
- [ ] Essay templates by school
- [ ] Peer review workflow
- [ ] Export to PDF/Word
- [ ] Essay comparison tool
- [ ] Collaborative editing
- [ ] Rich text editor integration

## Example: Complete Essay Workflow

```typescript
import { useEssays } from '@/services/essays';

function EssayWorkflow() {
  const {
    essays,
    createEssay,
    updateEssay,
    analyzeEssay,
    getVersions,
    restoreVersion
  } = useEssays();

  // 1. Create new essay
  const newEssay = createEssay({
    schoolId: 'stanford',
    prompt: 'Why Stanford?',
    promptType: 'why-school',
    content: '',
    status: 'draft'
  });

  // 2. Write and analyze
  const analysis = analyzeEssay(content, 250);

  // 3. Update as you write
  updateEssay(newEssay.id, {
    content: updatedContent,
    status: 'review'
  });

  // 4. View version history
  const versions = getVersions(newEssay.id);

  // 5. Restore if needed
  if (needsRestore) {
    restoreVersion(newEssay.id, previousVersion);
  }

  // 6. Finalize
  updateEssay(newEssay.id, {
    status: 'final'
  });
}
```

## Best Practices

1. **Use Word Limits**: Always pass word limits to `analyze()` for accurate issue detection
2. **Track Versions**: Content changes automatically create versions - use them!
3. **Check Issues First**: Review critical issues before detailed suggestions
4. **Regular Analysis**: Analyze frequently as you write for real-time feedback
5. **Save Often**: Updates are persisted automatically, but refresh to ensure sync
