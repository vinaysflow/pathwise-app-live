import React, { useState, useEffect } from 'react';
import { SchoolService } from '../services/schools/SchoolService';

/**
 * Test Page: Check School Program Data
 *
 * This page lets us verify what program/major data we actually have
 * in the database for schools.
 */
const TestSchoolData = () => {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadSchools();
  }, []);

  const loadSchools = async () => {
    try {
      const data = await SchoolService.getAll();
      setSchools(data);

      // Calculate statistics
      const total = data.length;
      const withStrengths = data.filter(s => s.strengths && s.strengths.length > 0).length;
      const withoutStrengths = total - withStrengths;

      // Find Fashion Institute
      const fashionSchools = data.filter(s =>
        s.name.toLowerCase().includes('fashion')
      );

      // Find tech-related schools
      const techSchools = data.filter(s =>
        s.strengths && s.strengths.some(str =>
          str.toLowerCase().includes('computer') ||
          str.toLowerCase().includes('technology') ||
          str.toLowerCase().includes('engineering')
        )
      );

      setStats({
        total,
        withStrengths,
        withoutStrengths,
        percentageWithData: Math.round((withStrengths / total) * 100),
        fashionSchools,
        techSchools: techSchools.slice(0, 10), // First 10
        sampleSchools: data.slice(0, 20) // First 20
      });

      setLoading(false);
    } catch (error) {
      console.error('Error loading schools:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-white text-center">
            <div className="text-6xl mb-4">⏳</div>
            <p className="text-xl">Loading school data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen-dvh bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-white">
          <h1 className="text-4xl font-bold mb-2">📊 School Program Data Analysis</h1>
          <p className="text-white/70">Checking what major/program data we have in the database</p>
        </div>

        {/* Overall Statistics */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Overall Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-white/60 text-sm mb-1">Total Schools</div>
              <div className="text-3xl font-bold text-white">{stats.total}</div>
            </div>
            <div className="bg-green-500/20 rounded-lg p-4 border border-green-500/30">
              <div className="text-green-200 text-sm mb-1">✅ With Program Data</div>
              <div className="text-3xl font-bold text-green-300">{stats.withStrengths}</div>
              <div className="text-green-200 text-xs mt-1">{stats.percentageWithData}%</div>
            </div>
            <div className="bg-red-500/20 rounded-lg p-4 border border-red-500/30">
              <div className="text-red-200 text-sm mb-1">❌ Missing Data</div>
              <div className="text-3xl font-bold text-red-300">{stats.withoutStrengths}</div>
              <div className="text-red-200 text-xs mt-1">{100 - stats.percentageWithData}%</div>
            </div>
            <div className="bg-blue-500/20 rounded-lg p-4 border border-blue-500/30">
              <div className="text-blue-200 text-sm mb-1">🎓 Tech Schools</div>
              <div className="text-3xl font-bold text-blue-300">{stats.techSchools.length}</div>
            </div>
          </div>
        </div>

        {/* Fashion Schools */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white mb-4">👗 Fashion-Related Schools</h2>
          {stats.fashionSchools.length > 0 ? (
            <div className="space-y-3">
              {stats.fashionSchools.map((school, idx) => (
                <div key={idx} className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white">{school.name}</h3>
                      <p className="text-white/60 text-sm">{school.location}</p>
                    </div>
                    {school.strengths && school.strengths.length > 0 ? (
                      <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-bold border border-green-500/30">
                        ✅ HAS DATA
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-red-500/20 text-red-300 rounded-full text-xs font-bold border border-red-500/30">
                        ❌ NO DATA
                      </span>
                    )}
                  </div>
                  {school.strengths && school.strengths.length > 0 ? (
                    <div className="mt-3">
                      <div className="text-white/60 text-xs mb-2">Programs:</div>
                      <div className="flex flex-wrap gap-2">
                        {school.strengths.map((strength, i) => (
                          <span key={i} className="px-2 py-1 bg-purple-500/20 text-purple-200 rounded text-xs border border-purple-500/30">
                            {strength}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 text-red-200 text-sm">
                      ⚠️ No program data - this is why Fashion Institute appears for tech majors!
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-white/60">No fashion schools found</p>
          )}
        </div>

        {/* Sample Tech Schools */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white mb-4">💻 Sample Tech Schools (First 10)</h2>
          <div className="space-y-3">
            {stats.techSchools.map((school, idx) => (
              <div key={idx} className="bg-white/5 rounded-lg p-4 border border-white/10">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{school.name}</h3>
                    <p className="text-white/60 text-sm">{school.location}</p>
                  </div>
                  <span className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-xs font-bold border border-green-500/30">
                    ✅ HAS TECH
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-white/60 text-xs mb-2">Tech Programs:</div>
                  <div className="flex flex-wrap gap-2">
                    {school.strengths.filter(s =>
                      s.toLowerCase().includes('computer') ||
                      s.toLowerCase().includes('technology') ||
                      s.toLowerCase().includes('engineering')
                    ).map((strength, i) => (
                      <span key={i} className="px-2 py-1 bg-green-500/20 text-green-200 rounded text-xs border border-green-500/30">
                        {strength}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sample of All Schools */}
        <div className="glass rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white mb-4">📋 First 20 Schools (Sample)</h2>
          <div className="space-y-2">
            {stats.sampleSchools.map((school, idx) => (
              <div key={idx} className="bg-white/5 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">
                    {school.strengths && school.strengths.length > 0 ? '✅' : '❌'}
                  </span>
                  <div>
                    <div className="text-white font-medium">{school.name}</div>
                    <div className="text-white/60 text-xs">
                      {school.strengths && school.strengths.length > 0
                        ? `${school.strengths.length} programs`
                        : 'No program data'}
                    </div>
                  </div>
                </div>
                {school.strengths && school.strengths.length > 0 && (
                  <div className="text-white/60 text-xs max-w-md truncate">
                    {school.strengths.slice(0, 3).join(', ')}
                    {school.strengths.length > 3 && '...'}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recommendation */}
        <div className="glass rounded-xl p-6 border-2 border-yellow-500/30 bg-yellow-500/10">
          <div className="flex items-start gap-4">
            <div className="text-5xl">💡</div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Recommendation</h2>
              <p className="text-white/80 mb-4">
                If a large percentage of schools are missing program data, we have two options:
              </p>
              <ul className="space-y-2 text-white/70 ml-4">
                <li className="flex items-start gap-2">
                  <span className="text-green-400 font-bold">1.</span>
                  <span>
                    <strong className="text-white">Populate the data:</strong> Use College Scorecard API or IPEDS to fetch program/major data for all schools
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400 font-bold">2.</span>
                  <span>
                    <strong className="text-white">Lower the threshold:</strong> Current filter requires 5/20 program fit - we could lower to 3/20 or remove filter if data is too sparse
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestSchoolData;
