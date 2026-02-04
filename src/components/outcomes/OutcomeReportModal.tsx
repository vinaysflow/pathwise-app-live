/**
 * Outcome Report Modal
 *
 * Modal for reporting admission decisions to improve predictions.
 */

import React, { useState } from 'react';
import type { AdmissionDecision } from '../../services/outcomes/types/Outcome.types';

interface OutcomeReportModalProps {
  schoolId: string;
  schoolName: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (decision: AdmissionDecision, notes?: string) => void;
}

const OutcomeReportModal: React.FC<OutcomeReportModalProps> = ({
  schoolId,
  schoolName,
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [decision, setDecision] = useState<AdmissionDecision | ''>('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (decision) {
      onSubmit(decision as AdmissionDecision, notes || undefined);
      setDecision('');
      setNotes('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-900 rounded-xl p-6 max-w-md w-full mx-4 border border-white/10">
        <h2 className="text-2xl font-bold text-white mb-4">Report Admission Decision</h2>
        <p className="text-white/70 mb-6">{schoolName}</p>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-white mb-2">Decision</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setDecision('accepted')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  decision === 'accepted'
                    ? 'bg-green-500 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                Accepted
              </button>
              <button
                onClick={() => setDecision('rejected')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  decision === 'rejected'
                    ? 'bg-red-500 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                Rejected
              </button>
              <button
                onClick={() => setDecision('waitlisted')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  decision === 'waitlisted'
                    ? 'bg-yellow-500 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                Waitlisted
              </button>
              <button
                onClick={() => setDecision('deferred')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  decision === 'deferred'
                    ? 'bg-orange-500 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                Deferred
              </button>
            </div>
          </div>

          <div>
            <label className="block text-white mb-2">Optional Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-purple-500"
              rows={3}
              placeholder="Any additional details..."
            />
          </div>
        </div>

        <div className="text-white/60 text-xs mb-4">
          Your data helps improve predictions for future students. All information is kept private.
        </div>

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!decision}
            className="flex-1 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutcomeReportModal;
