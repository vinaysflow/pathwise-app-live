import React, { useState, useEffect } from 'react';
import { ScholarshipService } from '../services/scholarships/ScholarshipService';

/**
 * Scholarships Page - Find and track scholarship opportunities
 *
 * NOW CONNECTED: Displays all 142 scholarships from database
 */

const ScholarshipsPage = () => {
  const [scholarships, setScholarships] = useState([]);
  const [filteredScholarships, setFilteredScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch scholarships on mount
  useEffect(() => {
    const fetchScholarships = async () => {
      try {
        console.log('📚 ScholarshipsPage: Fetching scholarships...');
        setLoading(true);
        const data = await ScholarshipService.getAll();
        console.log('✅ ScholarshipsPage: Received', data.length, 'scholarships');
        setScholarships(data);
        setFilteredScholarships(data);
        setError(null);
      } catch (err) {
        console.error('❌ ScholarshipsPage: Error:', err);
        setError('Failed to load scholarships. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchScholarships();
  }, []);

  // Filter scholarships when search query changes
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredScholarships(scholarships);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = scholarships.filter(s =>
      s.name?.toLowerCase().includes(query) ||
      s.description?.toLowerCase().includes(query) ||
      s.organization?.toLowerCase().includes(query)
    );
    setFilteredScholarships(filtered);
  }, [searchQuery, scholarships]);

  // Format amount for display
  const formatAmount = (scholarship) => {
    if (scholarship.amount_min && scholarship.amount_max) {
      if (scholarship.amount_min === scholarship.amount_max) {
        return `$${(scholarship.amount_min / 1000).toFixed(0)}k`;
      }
      return `$${(scholarship.amount_min / 1000).toFixed(0)}k - $${(scholarship.amount_max / 1000).toFixed(0)}k`;
    }
    if (scholarship.amount_min) {
      return `Up to $${(scholarship.amount_min / 1000).toFixed(0)}k`;
    }
    return 'Amount varies';
  };

  // Format deadline for display
  const formatDeadline = (deadline) => {
    if (!deadline) return 'Rolling';
    try {
      const date = new Date(deadline);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return deadline;
    }
  };

  if (loading) {
    return (
      <div className="fade-in flex items-center justify-center min-h-[60vh]">
        <div className="glass rounded-xl p-8 text-center">
          <div className="animate-spin text-6xl mb-4">⏳</div>
          <p className="text-white text-lg">Loading scholarships...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fade-in">
        <div className="glass rounded-xl p-8 text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <p className="text-white text-lg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-white text-purple-600 rounded-lg font-medium hover:bg-white/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Scholarships</h1>
        <p className="text-white/70">
          Browse {scholarships.length} scholarships • Find funding for your education
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">🎓</div>
          <div className="text-3xl font-bold text-white mb-1">{scholarships.length}</div>
          <div className="text-white/70 text-sm">Available</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">💰</div>
          <div className="text-3xl font-bold text-white mb-1">
            {scholarships.filter(s => s.amount_max && s.amount_max >= 10000).length}
          </div>
          <div className="text-white/70 text-sm">$10k+ Awards</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl mb-2">📝</div>
          <div className="text-3xl font-bold text-white mb-1">
            {scholarships.filter(s => s.effort_level === 'low' || s.effort_level === 'medium').length}
          </div>
          <div className="text-white/70 text-sm">Easy Apply</div>
        </div>
      </div>

      <div className="glass rounded-xl p-4 mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search scholarships by name, organization, or description..."
          className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
        />
      </div>

      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-6">
          All Scholarships ({filteredScholarships.length})
        </h2>

        {filteredScholarships.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-white text-lg mb-2">No scholarships found</p>
            <p className="text-white/60">Try adjusting your search</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredScholarships.slice(0, 50).map((scholarship, idx) => (
              <div key={scholarship.id || idx} className="bg-white/5 rounded-lg p-4 hover:bg-white/10 transition-colors">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-white font-semibold mb-1">{scholarship.name}</h3>
                    {scholarship.organization && (
                      <p className="text-white/50 text-sm mb-2">{scholarship.organization}</p>
                    )}
                    {scholarship.description && (
                      <p className="text-white/70 text-sm mb-3 line-clamp-2">{scholarship.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 text-white/60 text-sm">
                      <span>💰 {formatAmount(scholarship)}</span>
                      {scholarship.deadline && (
                        <span>📅 Deadline: {formatDeadline(scholarship.deadline)}</span>
                      )}
                      {scholarship.effort_level && (
                        <span className="px-2 py-1 bg-blue-500/20 text-blue-200 rounded text-xs">
                          {scholarship.effort_level} effort
                        </span>
                      )}
                      {scholarship.renewable && (
                        <span className="px-2 py-1 bg-green-500/20 text-green-200 rounded text-xs">
                          Renewable
                        </span>
                      )}
                    </div>
                  </div>
                  {scholarship.application_url && (
                    <a
                      href={scholarship.application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm whitespace-nowrap"
                    >
                      Apply
                    </a>
                  )}
                </div>
              </div>
            ))}
            {filteredScholarships.length > 50 && (
              <div className="bg-white/5 rounded-lg p-4 text-center">
                <p className="text-white/70">
                  Showing first 50 of {filteredScholarships.length} results. Use search to narrow down.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScholarshipsPage;
