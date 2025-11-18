/**
 * Manual Interactive Test for Essay Analyzer
 *
 * Run this test to see the enhanced features in action:
 * npm test -- src/services/essays/__tests__/ManualTest.test.ts --run
 */

import { describe, it, expect } from 'vitest';
import { EssayAnalyzer } from '../core/EssayAnalyzer';

describe('🧪 Manual Testing - Enhanced Essay Analyzer', () => {
  const analyzer = new EssayAnalyzer();

  it('TEST 1: Poor essay with clichés, telling language, and choppy sentences', () => {
    const poorEssay = `Ever since I was a child, I have been interested in science. Webster's Dictionary defines science as knowledge. I was very nervous about my first experiment. It was amazing. The teacher was kind. I learned that hard work is important.`;

    const result = analyzer.analyze(poorEssay, undefined, {
      enableClicheDetection: true,
      enableShowVsTell: true,
      enableSentenceComplexity: true
    });

    console.log('\n📝 TEST 1: Poor Essay Analysis');
    console.log('='.repeat(80));
    console.log(`\n📊 Metrics:`);
    console.log(`  Word Count: ${result.wordCount}`);
    console.log(`  Issues Found: ${result.issues.length}`);
    console.log(`  Cliché Count: ${result.clicheCount || 0}`);
    console.log(`  Show vs Tell Score: ${result.showVsTellScore || 'N/A'}/100 ${result.showVsTellScore && result.showVsTellScore < 70 ? '❌ Poor' : '✅ Good'}`);
    console.log(`  Sentence Complexity: ${result.sentenceComplexityScore || 'N/A'}/100 ${result.sentenceComplexityScore && result.sentenceComplexityScore < 70 ? '❌ Poor' : '✅ Good'}`);

    console.log(`\n⚠️  Issues Detected (showing first 5):`);
    result.issues.slice(0, 5).forEach((issue, i) => {
      console.log(`  ${i + 1}. [${issue.severity.toUpperCase()}] ${issue.message}`);
      if (issue.suggestion) {
        console.log(`     💡 Suggestion: ${issue.suggestion}`);
      }
    });

    console.log(`\n💡 Top Suggestions:`);
    result.suggestions.slice(0, 3).forEach((suggestion, i) => {
      console.log(`  ${i + 1}. ${suggestion}`);
    });

    // Verify it detected issues
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.clicheCount).toBeGreaterThan(0);
  });

  it('TEST 2: Well-written essay with good structure and showing', () => {
    const goodEssay = `I have always been fascinated by artificial intelligence. When I first encountered machine learning in my sophomore year, I was captivated by its potential. Building neural networks became my obsession.

Through countless late nights debugging code, I discovered not just algorithms, but my own resilience. Each error message taught me patience. Every successful training run reinforced my determination.

My project on image recognition opened doors I never imagined. Working with real-world datasets challenged my assumptions about AI's capabilities. The complexity humbled me, while the possibilities inspired me to push further.

This journey transformed my approach to problem-solving. I learned to embrace failure as feedback, to iterate rapidly, and to trust the process. Machine learning taught me more than computer science—it taught me perseverance.`;

    const result = analyzer.analyze(goodEssay, undefined, {
      enableClicheDetection: true,
      enableShowVsTell: true,
      enableSentenceComplexity: true
    });

    console.log('\n📝 TEST 2: Well-Written Essay Analysis');
    console.log('='.repeat(80));
    console.log(`\n📊 Metrics:`);
    console.log(`  Word Count: ${result.wordCount}`);
    console.log(`  Issues Found: ${result.issues.length}`);
    console.log(`  Cliché Count: ${result.clicheCount || 0} ${result.clicheCount === 0 ? '✅' : '⚠️'}`);
    console.log(`  Show vs Tell Score: ${result.showVsTellScore || 'N/A'}/100 ${result.showVsTellScore && result.showVsTellScore >= 70 ? '✅ Good' : '❌ Needs work'}`);
    console.log(`  Sentence Complexity: ${result.sentenceComplexityScore || 'N/A'}/100 ${result.sentenceComplexityScore && result.sentenceComplexityScore >= 70 ? '✅ Good' : '❌ Needs work'}`);

    if (result.issues.length > 0) {
      console.log(`\n⚠️  Minor Issues:`);
      result.issues.slice(0, 3).forEach((issue, i) => {
        console.log(`  ${i + 1}. [${issue.severity.toUpperCase()}] ${issue.message}`);
      });
    }

    console.log(`\n✅ Strengths:`);
    result.strengths.forEach((strength, i) => {
      console.log(`  ${i + 1}. ${strength}`);
    });

    // Verify it's better than poor essay
    expect(result.issues.length).toBeLessThan(5);
  });

  it('TEST 3: Feature flag comparison - Same text with/without enhancements', () => {
    const testText = `Ever since I was a child, I went home. I ate food. I was very nervous. It was amazing.`;

    console.log('\n📝 TEST 3: Feature Flag Comparison');
    console.log('='.repeat(80));
    console.log(`\nTest Text: "${testText}"\n`);

    // Without enhancements
    const resultBasic = analyzer.analyze(testText);
    console.log('🔴 WITHOUT Enhanced Features:');
    console.log(`  Issues Detected: ${resultBasic.issues.length}`);
    console.log(`  Issue Types: ${resultBasic.issues.map(i => i.type).join(', ')}`);

    // With enhancements
    const resultEnhanced = analyzer.analyze(testText, undefined, {
      enableClicheDetection: true,
      enableShowVsTell: true,
      enableSentenceComplexity: true
    });
    console.log('\n🟢 WITH Enhanced Features:');
    console.log(`  Issues Detected: ${resultEnhanced.issues.length}`);
    console.log(`  Cliché Count: ${resultEnhanced.clicheCount}`);
    console.log(`  Show vs Tell Score: ${resultEnhanced.showVsTellScore}/100`);
    console.log(`  Complexity Score: ${resultEnhanced.sentenceComplexityScore}/100`);
    console.log(`  Extra issues caught: ${resultEnhanced.issues.length - resultBasic.issues.length}`);

    // Show what new issues were detected
    console.log('\n  New Issues Caught by Enhanced Features:');
    resultEnhanced.issues.slice(resultBasic.issues.length).forEach((issue, i) => {
      console.log(`    ${i + 1}. ${issue.message}`);
    });

    // Verify enhanced version catches more
    expect(resultEnhanced.issues.length).toBeGreaterThan(resultBasic.issues.length);
  });

  it('TEST 4: Specific feature demonstrations', () => {
    console.log('\n📝 TEST 4: Individual Feature Demonstrations');
    console.log('='.repeat(80));

    // Test cliché detection
    console.log('\n1️⃣  Cliché Detection:');
    const clicheText = 'Ever since I was a child, Webster\'s Dictionary defines success. At the end of the day, it\'s been an eye-opening experience.';
    const clicheResult = analyzer.analyze(clicheText, undefined, {
      enableClicheDetection: true
    });
    console.log(`   Text: "${clicheText}"`);
    console.log(`   Clichés found: ${clicheResult.clicheCount}`);
    clicheResult.issues.forEach(issue => {
      if (issue.message.includes('Cliché')) {
        console.log(`   - ${issue.message}`);
      }
    });

    // Test show vs tell
    console.log('\n2️⃣  Show vs Tell Detection:');
    const tellingText = 'I was very nervous. The teacher was kind. It was amazing. I felt excited.';
    const showTellResult = analyzer.analyze(tellingText, undefined, {
      enableShowVsTell: true
    });
    console.log(`   Text: "${tellingText}"`);
    console.log(`   Show vs Tell Score: ${showTellResult.showVsTellScore}/100`);
    console.log(`   Telling instances found: ${showTellResult.issues.filter(i => i.message.includes('telling') || i.message.includes('show')).length}`);

    // Test sentence complexity
    console.log('\n3️⃣  Sentence Complexity Detection:');
    const choppyText = 'I went home. I ate dinner. I did homework. I watched TV. I went to bed.';
    const complexityResult = analyzer.analyze(choppyText, undefined, {
      enableSentenceComplexity: true
    });
    console.log(`   Text: "${choppyText}"`);
    console.log(`   Complexity Score: ${complexityResult.sentenceComplexityScore}/100`);
    console.log(`   Structure issues: ${complexityResult.issues.filter(i => i.type === 'structure').length}`);

    expect(clicheResult.clicheCount).toBeGreaterThan(0);
    expect(showTellResult.showVsTellScore).toBeLessThan(80);
    expect(complexityResult.sentenceComplexityScore).toBeLessThan(70);
  });

  it('TEST 5: Backward compatibility - No options still works', () => {
    const text = 'I love computer science. It has changed my life in many ways.';

    // Should work without any options
    const result = analyzer.analyze(text);

    console.log('\n📝 TEST 5: Backward Compatibility');
    console.log('='.repeat(80));
    console.log('✅ Analyzer works without options (backward compatible)');
    console.log(`   Word Count: ${result.wordCount}`);
    console.log(`   Has extended fields: ${'clicheCount' in result ? 'No (as expected)' : 'No (as expected)'}`);

    expect(result.wordCount).toBeGreaterThan(0);
    expect('clicheCount' in result).toBe(false); // Should not have extended fields
  });
});
