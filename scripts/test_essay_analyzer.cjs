/**
 * Manual test script for enhanced essay analyzer
 * Run: node scripts/test_essay_analyzer.cjs
 */

// Import the enhanced analyzer (using CommonJS for Node)
const { EssayAnalyzer } = require('../src/services/essays/core/EssayAnalyzer.ts');

const analyzer = new EssayAnalyzer();

console.log('🧪 Testing Enhanced Essay Analyzer\n');
console.log('='.repeat(80));

// Test 1: Poor essay with multiple issues
console.log('\n📝 TEST 1: Poor Essay (should find many issues)');
console.log('-'.repeat(80));

const poorEssay = `Ever since I was a child, I have been interested in science. Webster's Dictionary defines science as knowledge. I was very nervous about my first experiment. It was amazing. The teacher was kind. I learned that hard work is important.`;

const result1 = analyzer.analyze(poorEssay, undefined, {
  enableClicheDetection: true,
  enableShowVsTell: true,
  enableSentenceComplexity: true
});

console.log(`\n📊 Results:`);
console.log(`  Word Count: ${result1.wordCount}`);
console.log(`  Issues Found: ${result1.issues.length}`);
console.log(`  Cliché Count: ${result1.clicheCount || 0}`);
console.log(`  Show vs Tell Score: ${result1.showVsTellScore || 'N/A'}/100`);
console.log(`  Sentence Complexity Score: ${result1.sentenceComplexityScore || 'N/A'}/100`);

console.log(`\n⚠️  Issues Detected:`);
result1.issues.slice(0, 5).forEach((issue, i) => {
  console.log(`  ${i + 1}. [${issue.severity}] ${issue.message}`);
});

console.log(`\n💡 Suggestions:`);
result1.suggestions.slice(0, 3).forEach((suggestion, i) => {
  console.log(`  ${i + 1}. ${suggestion}`);
});

// Test 2: Good essay with fewer issues
console.log('\n\n📝 TEST 2: Well-Written Essay (should find few issues)');
console.log('-'.repeat(80));

const goodEssay = `I have always been fascinated by artificial intelligence. When I first encountered machine learning in my sophomore year, I was captivated by its potential. Building neural networks became my obsession.

Through countless late nights debugging code, I discovered not just algorithms, but my own resilience. Each error message taught me patience. Every successful training run reinforced my determination.

My project on image recognition opened doors I never imagined. Working with real-world datasets challenged my assumptions about AI's capabilities. The complexity humbled me, while the possibilities inspired me to push further.`;

const result2 = analyzer.analyze(goodEssay, undefined, {
  enableClicheDetection: true,
  enableShowVsTell: true,
  enableSentenceComplexity: true
});

console.log(`\n📊 Results:`);
console.log(`  Word Count: ${result2.wordCount}`);
console.log(`  Issues Found: ${result2.issues.length}`);
console.log(`  Cliché Count: ${result2.clicheCount || 0}`);
console.log(`  Show vs Tell Score: ${result2.showVsTellScore || 'N/A'}/100`);
console.log(`  Sentence Complexity Score: ${result2.sentenceComplexityScore || 'N/A'}/100`);

if (result2.issues.length > 0) {
  console.log(`\n⚠️  Issues Detected:`);
  result2.issues.forEach((issue, i) => {
    console.log(`  ${i + 1}. [${issue.severity}] ${issue.message}`);
  });
}

console.log(`\n✅ Strengths:`);
result2.strengths.forEach((strength, i) => {
  console.log(`  ${i + 1}. ${strength}`);
});

// Test 3: Compare with/without enhanced features
console.log('\n\n📝 TEST 3: Feature Flag Comparison');
console.log('-'.repeat(80));

const testText = `I went home. I ate food. I did homework. I was very nervous.`;

console.log('\n🔴 WITHOUT enhanced features:');
const resultWithout = analyzer.analyze(testText);
console.log(`  Issues: ${resultWithout.issues.length}`);

console.log('\n🟢 WITH enhanced features:');
const resultWith = analyzer.analyze(testText, undefined, {
  enableClicheDetection: true,
  enableShowVsTell: true,
  enableSentenceComplexity: true
});
console.log(`  Issues: ${resultWith.issues.length}`);
console.log(`  Cliché Count: ${resultWith.clicheCount}`);
console.log(`  Show vs Tell Score: ${resultWith.showVsTellScore}/100`);
console.log(`  Complexity Score: ${resultWith.sentenceComplexityScore}/100`);

console.log('\n' + '='.repeat(80));
console.log('✅ Testing complete!\n');
