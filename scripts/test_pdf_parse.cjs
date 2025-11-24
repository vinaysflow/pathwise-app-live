/**
 * Test PDF parsing library to understand correct usage
 */

// Try different import methods
console.log('Testing pdf-parse import methods:\n');

try {
  const pdfParse1 = require('pdf-parse');
  console.log('1. require("pdf-parse"):');
  console.log('   Type:', typeof pdfParse1);
  console.log('   Constructor:', pdfParse1.constructor?.name);
  console.log('   Keys:', Object.keys(pdfParse1).slice(0, 5));
  console.log('   Is function?', typeof pdfParse1 === 'function');
  console.log('');
} catch (e) {
  console.log('1. Failed:', e.message);
}

try {
  const { PDFParse } = require('pdf-parse');
  console.log('2. const { PDFParse } = require("pdf-parse"):');
  console.log('   Type:', typeof PDFParse);
  console.log('   Is function?', typeof PDFParse === 'function');
  console.log('');
} catch (e) {
  console.log('2. Failed:', e.message);
}

try {
  const pdfParse = require('pdf-parse');
  console.log('3. Testing if default export is callable:');
  console.log('   Is callable?', typeof pdfParse === 'function');

  if (typeof pdfParse === 'function') {
    console.log('   ✓ Can call directly: pdfParse(buffer)');
  } else if (pdfParse.default && typeof pdfParse.default === 'function') {
    console.log('   ✓ Can call via .default: pdfParse.default(buffer)');
  } else {
    console.log('   ✗ Not directly callable');
  }
} catch (e) {
  console.log('3. Failed:', e.message);
}
