/**
 * Modal Component - Reusable LEGO Brick
 *
 * Single Responsibility: Reusable modal dialog with animations
 * Features:
 * - Smooth animations with framer-motion
 * - Body scroll lock when open
 * - Backdrop blur effect
 * - Optional close on backdrop click
 * - Optional close button
 * - Glass morphism styling
 */

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const Modal = ({
  isOpen,
  onClose,
  children,
  closeOnBackdrop = false,
  showCloseButton = true
}) => {
  // Lock body scroll when modal open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={closeOnBackdrop ? onClose : undefined}
          />

          {/* Modal Container */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="glass p-6 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto relative"
            >
              {/* Close Button */}
              {showCloseButton && (
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 text-white/70 hover:text-white text-2xl transition-colors z-50"
                  aria-label="Close modal"
                >
                  ×
                </button>
              )}

              {/* Modal Content */}
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default Modal;
