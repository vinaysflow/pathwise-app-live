/**
 * VidBubble — Floating action button for the Vid AI Counselor chat.
 *
 * Fixed bottom-right, 56px circle (48px+ mobile touch target).
 * Pulse animation when proactive prompt is available.
 * Unread count badge.
 */

import React from 'react';
import { MessageCircle } from 'lucide-react';

interface VidBubbleProps {
  onClick: () => void;
  unreadCount?: number;
  hasProactivePrompt?: boolean;
}

const VidBubble: React.FC<VidBubbleProps> = ({
  onClick,
  unreadCount = 0,
  hasProactivePrompt = false,
}) => {
  return (
    <button
      onClick={onClick}
      aria-label="Open Vid AI Counselor"
      data-testid="vid-bubble"
      className={`
        fixed bottom-6 right-6 z-50
        w-14 h-14 min-w-[48px] min-h-[48px]
        rounded-full
        bg-purple-600/90 backdrop-blur-sm
        shadow-lg shadow-purple-900/30
        hover:bg-purple-500 hover:scale-105
        active:scale-95
        transition-all duration-200
        flex items-center justify-center
        pb-[env(safe-area-inset-bottom,0px)]
        ${hasProactivePrompt ? 'animate-pulse' : ''}
      `}
    >
      <MessageCircle className="text-white" size={24} />

      {/* Unread count badge */}
      {unreadCount > 0 && (
        <span
          className="
            absolute -top-1 -right-1
            min-w-[20px] h-5
            flex items-center justify-center
            rounded-full
            bg-red-500 text-white text-xs font-bold
            px-1
          "
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};

export default VidBubble;
