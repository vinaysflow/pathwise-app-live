const pdfLib = require('pdf-parse');

console.log('pdf-parse module structure:');
console.log('Type:', typeof pdfLib);
console.log('Constructor:', pdfLib.constructor?.name);
console.log('\nAll exports:');
Object.keys(pdfLib).forEach(key => {
  console.log(`  ${key}: ${typeof pdfLib[key]}`);
});

// Check for default pattern (commonly used in npm packages)
if (pdfLib.default) {
  console.log('\npdfLib.default exists!');
  console.log('  Type:', typeof pdfLib.default);
}

// The actual usage according to npm docs should be:
// const pdf = require('pdf-parse');
// pdf(dataBuffer).then(data => ...)

console.log('\n✓ Correct usage pattern from npm docs:');
console.log('  const pdf = require("pdf-parse");');
console.log('  pdf(dataBuffer).then(data => { ... });');
