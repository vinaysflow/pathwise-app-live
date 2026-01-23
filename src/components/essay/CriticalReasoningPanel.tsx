/**
 * Critical Reasoning Panel Component
 * 
 * Interactive Q&A interface for critical reasoning questions,
 * argument structure visualization, evidence evaluation, and reflection prompts.
 */

import React, { useState } from 'react';
import type { ReasoningQuestion, ArgumentAnalysis, EvidenceEvaluation, ReflectionPrompt } from '../../services/essays/reasoning/CriticalReasoningService';

interface CriticalReasoningPanelProps {
  questions: ReasoningQuestion[];
  argumentAnalysis: ArgumentAnalysis;
  evidenceEvaluation: EvidenceEvaluation;
  reflectionPrompts: ReflectionPrompt[];
  onAnswerChange?: (questionId: string, answer: string) => void;
  answers?: Record<string, string>;
}

export const CriticalReasoningPanel: React.FC<CriticalReasoningPanelProps> = ({
  questions,
  argumentAnalysis,
  evidenceEvaluation,
  reflectionPrompts,
  onAnswerChange,
  answers = {}
}) => {
  const [activeTab, setActiveTab] = useState<'questions' | 'argument' | 'evidence' | 'reflection'>('questions');
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(new Set());

  const toggleQuestion = (index: number) => {
    const newExpanded = new Set(expandedQuestions);
    const key = `q-${index}`;
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedQuestions(newExpanded);
  };

  const getFlowColor = (flow: 'strong' | 'moderate' | 'weak'): string => {
    if (flow === 'strong') return 'text-green-400 bg-green-500/20';
    if (flow === 'moderate') return 'text-yellow-400 bg-yellow-500/20';
    return 'text-red-400 bg-red-500/20';
  };

  const getEvidenceQualityColor = (quality: 'strong' | 'moderate' | 'weak'): string => {
    if (quality === 'strong') return 'text-green-400 bg-green-500/20';
    if (quality === 'moderate') return 'text-yellow-400 bg-yellow-500/20';
    return 'text-red-400 bg-red-500/20';
  };

  return (
    <div className="bg-indigo-500/10 rounded-lg p-6 border border-indigo-500/20">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <span>💭</span>
          <span>Think Deeper</span>
        </h3>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-white/10">
        <button
          onClick={() => setActiveTab('questions')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'questions'
              ? 'text-white border-b-2 border-indigo-400'
              : 'text-white/50 hover:text-white/70'
          }`}
        >
          Questions ({questions.length})
        </button>
        <button
          onClick={() => setActiveTab('argument')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'argument'
              ? 'text-white border-b-2 border-indigo-400'
              : 'text-white/50 hover:text-white/70'
          }`}
        >
          Argument Structure
        </button>
        <button
          onClick={() => setActiveTab('evidence')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'evidence'
              ? 'text-white border-b-2 border-indigo-400'
              : 'text-white/50 hover:text-white/70'
          }`}
        >
          Evidence Quality
        </button>
        <button
          onClick={() => setActiveTab('reflection')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'reflection'
              ? 'text-white border-b-2 border-indigo-400'
              : 'text-white/50 hover:text-white/70'
          }`}
        >
          Reflection ({reflectionPrompts.length})
        </button>
      </div>

      {/* Questions Tab */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          {questions.map((question, index) => {
            const key = `q-${index}`;
            const isExpanded = expandedQuestions.has(key);
            const answer = answers[key] || '';

            return (
              <div
                key={index}
                className="bg-white/5 rounded-lg p-4 border border-white/10"
              >
                <div
                  className="flex justify-between items-start cursor-pointer"
                  onClick={() => toggleQuestion(index)}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        question.type === 'clarity' ? 'bg-blue-500/20 text-blue-300' :
                        question.type === 'evidence' ? 'bg-green-500/20 text-green-300' :
                        question.type === 'depth' ? 'bg-purple-500/20 text-purple-300' :
                        question.type === 'connection' ? 'bg-yellow-500/20 text-yellow-300' :
                        'bg-pink-500/20 text-pink-300'
                      }`}>
                        {question.type}
                      </span>
                    </div>
                    <h4 className="font-semibold text-white mb-1">{question.question}</h4>
                    {question.context && (
                      <p className="text-sm text-white/60 mb-1">{question.context}</p>
                    )}
                    {question.hint && (
                      <p className="text-xs text-white/50 italic">💡 {question.hint}</p>
                    )}
                  </div>
                  <span className="text-white/50 ml-4">
                    {isExpanded ? '▼' : '▶'}
                  </span>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <label className="block text-sm text-white/70 mb-2">
                      Your Answer:
                    </label>
                    <textarea
                      value={answer}
                      onChange={(e) => onAnswerChange?.(key, e.target.value)}
                      placeholder="Type your thoughts here..."
                      className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder-white/30 focus:outline-none focus:border-indigo-400 min-h-[100px]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Argument Structure Tab */}
      {activeTab === 'argument' && (
        <div className="space-y-4">
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <h4 className="font-semibold text-white mb-4">Argument Flow</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  argumentAnalysis.hasThesis ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {argumentAnalysis.hasThesis ? '✓' : '✕'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">Thesis Statement</p>
                  {argumentAnalysis.thesisStatement && (
                    <p className="text-sm text-white/60 mt-1">{argumentAnalysis.thesisStatement}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  argumentAnalysis.hasEvidence ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {argumentAnalysis.hasEvidence ? '✓' : '✕'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">
                    Evidence ({argumentAnalysis.evidenceCount} examples)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  argumentAnalysis.hasReasoning ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {argumentAnalysis.hasReasoning ? '✓' : '✕'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">Reasoning</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  argumentAnalysis.hasConclusion ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {argumentAnalysis.hasConclusion ? '✓' : '✕'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">Conclusion</p>
                  {argumentAnalysis.conclusionStatement && (
                    <p className="text-sm text-white/60 mt-1">{argumentAnalysis.conclusionStatement}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <p className="text-white font-medium">Logical Flow</p>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getFlowColor(argumentAnalysis.logicalFlow)}`}>
                  {argumentAnalysis.logicalFlow.toUpperCase()}
                </span>
              </div>
            </div>

            {argumentAnalysis.gaps.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-white font-medium mb-2">Gaps to Address:</p>
                <ul className="space-y-1">
                  {argumentAnalysis.gaps.map((gap, i) => (
                    <li key={i} className="text-sm text-white/70 flex items-start gap-2">
                      <span className="text-yellow-400">⚠</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Evidence Quality Tab */}
      {activeTab === 'evidence' && (
        <div className="space-y-4">
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <h4 className="font-semibold text-white mb-4">Evidence Evaluation</h4>
            
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-white font-medium">Evidence Quality</p>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getEvidenceQualityColor(evidenceEvaluation.evidenceQuality)}`}>
                  {evidenceEvaluation.evidenceQuality.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  evidenceEvaluation.hasSpecificExamples ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {evidenceEvaluation.hasSpecificExamples ? '✓' : '✕'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">
                    Specific Examples ({evidenceEvaluation.exampleCount})
                  </p>
                </div>
              </div>
            </div>

            {evidenceEvaluation.vagueStatements.length > 0 && (
              <div className="mb-4">
                <p className="text-white font-medium mb-2">Vague Statements:</p>
                <ul className="space-y-2">
                  {evidenceEvaluation.vagueStatements.map((statement, i) => (
                    <li key={i} className="text-sm text-white/70 bg-yellow-500/10 rounded p-2 border border-yellow-500/20">
                      "{statement}"
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {evidenceEvaluation.unsupportedClaims.length > 0 && (
              <div>
                <p className="text-white font-medium mb-2">Unsupported Claims:</p>
                <ul className="space-y-2">
                  {evidenceEvaluation.unsupportedClaims.map((claim, i) => (
                    <li key={i} className="text-sm text-white/70 bg-red-500/10 rounded p-2 border border-red-500/20">
                      "{claim}"
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reflection Tab */}
      {activeTab === 'reflection' && (
        <div className="space-y-4">
          {reflectionPrompts.map((prompt, index) => {
            const key = `reflection-${index}`;
            const answer = answers[key] || '';

            return (
              <div
                key={index}
                className="bg-white/5 rounded-lg p-4 border border-white/10"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    prompt.category === 'learning' ? 'bg-blue-500/20 text-blue-300' :
                    prompt.category === 'growth' ? 'bg-green-500/20 text-green-300' :
                    prompt.category === 'impact' ? 'bg-purple-500/20 text-purple-300' :
                    'bg-pink-500/20 text-pink-300'
                  }`}>
                    {prompt.category}
                  </span>
                  <span className="text-xs text-white/50">
                    ~{prompt.suggestedLength} words
                  </span>
                </div>
                <h4 className="font-semibold text-white mb-3">{prompt.question}</h4>
                <textarea
                  value={answer}
                  onChange={(e) => onAnswerChange?.(key, e.target.value)}
                  placeholder="Reflect on this question..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder-white/30 focus:outline-none focus:border-indigo-400 min-h-[120px]"
                />
                <p className="text-xs text-white/50 mt-2">
                  {answer.split(/\s+/).filter(w => w.length > 0).length} / {prompt.suggestedLength} words
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
