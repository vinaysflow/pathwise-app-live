// Quick test to see if seminary filter works
const school1 = { name: "Holy Apostles College and Seminary", id: 1 };
const school2 = { name: "MIT", id: 2 };

const student = {
  major: ['Technology', 'Science', 'Engineering']
};

// Simulated category detection
function getCategory(schoolName) {
  const name = schoolName.toLowerCase();
  if (/seminary|theological|apostles/i.test(name)) return 'seminary';
  return 'default';
}

// Simulated relevance check
function isRelevant(category, major) {
  if (category === 'seminary') {
    const majorStr = Array.isArray(major) ? major.join(' ') : major;
    return /theolog|relig|ministry/i.test(majorStr);
  }
  return true;
}

console.log('School 1:', school1.name);
console.log('  Category:', getCategory(school1.name));
console.log('  Is Relevant?:', isRelevant(getCategory(school1.name), student.major));

console.log('\nSchool 2:', school2.name);
console.log('  Category:', getCategory(school2.name));
console.log('  Is Relevant?:', isRelevant(getCategory(school2.name), student.major));
