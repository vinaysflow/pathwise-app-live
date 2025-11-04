/**
 * Test Page for Modal Component
 * This page will be removed after testing
 */

import { useState } from 'react';
import { Modal } from '../components/UI/Modal';

const TestModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [backdropClose, setBackdropClose] = useState(false);
  const [showClose, setShowClose] = useState(true);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-white mb-6">Modal Component Test</h1>

      {/* Test Controls */}
      <div className="glass p-6 rounded-xl mb-6 space-y-4">
        <h2 className="text-xl font-bold text-white mb-4">Test Controls</h2>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-white">
            <input
              type="checkbox"
              checked={backdropClose}
              onChange={(e) => setBackdropClose(e.target.checked)}
              className="rounded"
            />
            Close on backdrop click
          </label>

          <label className="flex items-center gap-2 text-white">
            <input
              type="checkbox"
              checked={showClose}
              onChange={(e) => setShowClose(e.target.checked)}
              className="rounded"
            />
            Show close button
          </label>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-600 transition-all"
        >
          Open Modal
        </button>
      </div>

      {/* Test Checklist */}
      <div className="glass p-6 rounded-xl">
        <h2 className="text-xl font-bold text-white mb-4">Test Checklist</h2>
        <ul className="space-y-2 text-white/80">
          <li>✓ Modal opens smoothly with scale animation</li>
          <li>✓ Backdrop blur effect visible</li>
          <li>✓ Body scroll locked when modal open</li>
          <li>✓ Close button works (if enabled)</li>
          <li>✓ Backdrop click closes modal (if enabled)</li>
          <li>✓ Modal closes smoothly with exit animation</li>
          <li>✓ Glass morphism styling applied</li>
          <li>✓ Responsive (works on mobile sizes)</li>
        </ul>
      </div>

      {/* Modal Instance */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        closeOnBackdrop={backdropClose}
        showCloseButton={showClose}
      >
        <div className="text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-white mb-4">Modal Test</h2>
          <p className="text-white/80 mb-6">
            This is a test of the reusable Modal component.
            Check the animations, backdrop blur, and close functionality.
          </p>

          {/* Scrollable content test */}
          <div className="space-y-4 text-left text-white/70 text-sm mb-6">
            <p>Scroll test paragraph 1: Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
            <p>Scroll test paragraph 2: Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
            <p>Scroll test paragraph 3: Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.</p>
            <p>Scroll test paragraph 4: Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.</p>
            <p>Scroll test paragraph 5: Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.</p>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="w-full px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-all"
          >
            Close Modal
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default TestModal;
