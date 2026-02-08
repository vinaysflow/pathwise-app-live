/**
 * Empty State Component
 *
 * Reusable component for displaying empty states across the application
 * with contextual messaging and call-to-action buttons.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';

export interface EmptyStateProps {
  /** Type of empty state to determine icon, message, and actions */
  type: 'applications' | 'essays' | 'scholarships' | 'goals' | 'financial-aid' | 'results' | 'schools';

  /** Custom title override */
  title?: string;

  /** Custom description override */
  description?: string;

  /** Custom icon override */
  icon?: string;

  /** Custom action button text */
  actionText?: string;

  /** Custom action handler */
  onAction?: () => void;

  /** Additional tips or helpful information */
  tips?: string[];
}

const EmptyState: React.FC<EmptyStateProps> = ({
  type,
  title,
  description,
  icon,
  actionText,
  onAction,
  tips = []
}) => {
  const navigate = useNavigate();

  // Default configurations for each type
  const getConfig = () => {
    switch (type) {
      case 'applications':
        return {
          icon: '📚',
          title: 'No Applications Yet',
          description: 'Start adding schools to track your college applications',
          actionText: 'Browse Schools',
          tips: [
            'Add schools from the Results page',
            'Set deadlines to stay organized',
            'Track your application progress'
          ]
        };

      case 'essays':
        return {
          icon: '✍️',
          title: 'No Essays Yet',
          description: 'Start writing your college essays with AI-powered assistance',
          actionText: 'Create First Essay',
          tips: [
            'Use AI to analyze your writing',
            'Reuse content across applications',
            'Get feedback on tone and structure'
          ]
        };

      case 'scholarships':
        return {
          icon: '💰',
          title: 'No Scholarships Found',
          description: 'We\'re matching you with relevant scholarships based on your profile',
          actionText: 'Update Profile',
          tips: [
            'Complete your profile for better matching',
            'Check back regularly for new opportunities',
            'Apply early for better chances'
          ]
        };

      case 'goals':
        return {
          icon: '🎯',
          title: 'No Goals Set Yet',
          description: 'Set academic and career goals to get personalized guidance',
          actionText: 'Set Your First Goal',
          tips: [
            'Define your target schools',
            'Set GPA and test score goals',
            'Track your progress over time'
          ]
        };

      case 'financial-aid':
        return {
          icon: '💵',
          title: 'No Financial Aid Data',
          description: 'Calculate your expected family contribution and explore aid options',
          actionText: 'Start Financial Aid Calculator',
          tips: [
            'Complete the FAFSA when ready',
            'Explore scholarship opportunities',
            'Understand your aid eligibility'
          ]
        };

      case 'results':
        return {
          icon: '🎯',
          title: 'No Schools Matched Yet',
          description: 'Complete your profile to see personalized school recommendations',
          actionText: 'Complete Profile',
          tips: [
            'Add your GPA and test scores',
            'Specify your major interests',
            'Set your budget preferences'
          ]
        };

      case 'schools':
        return {
          icon: '🏫',
          title: 'No Schools Found',
          description: 'Try adjusting your search criteria or browse all schools',
          actionText: 'Browse All Schools',
          tips: [
            'Use broader search terms',
            'Check different locations',
            'Adjust your preferences'
          ]
        };

      default:
        return {
          icon: '📄',
          title: 'Nothing Here Yet',
          description: 'Get started by adding some content',
          actionText: 'Get Started',
          tips: []
        };
    }
  };

  const config = getConfig();

  return (
    <div className="text-center py-12 px-4" data-testid="empty-state">
      <div data-testid={`empty-state-${type}`}>
        {/* Icon */}
        <div className="text-6xl mb-6">
          {icon || config.icon}
        </div>

      {/* Title */}
      <h3 className="text-2xl font-bold text-white mb-3">
        {title || config.title}
      </h3>

      {/* Description */}
      <p className="text-white/70 text-base mb-8 max-w-md mx-auto">
        {description || config.description}
      </p>

      {/* Action Button */}
      <div className="mb-8">
        <button
          onClick={onAction || (() => {
            // Default navigation based on type
            switch (type) {
              case 'applications':
              case 'results':
                navigate('/results');
                break;
              case 'essays':
                navigate('/essays');
                break;
              case 'scholarships':
                navigate('/scholarships');
                break;
              case 'goals':
                navigate('/goals/new');
                break;
              case 'financial-aid':
                navigate('/financial-aid');
                break;
              case 'schools':
                navigate('/schools');
                break;
              default:
                break;
            }
          })}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors font-medium"
        >
          {actionText || config.actionText}
        </button>
      </div>

        {/* Tips */}
        {tips.length > 0 || config.tips.length > 0 && (
          <div className="max-w-lg mx-auto">
            <h4 className="text-white/90 font-medium mb-3">💡 Tips to get started:</h4>
            <ul className="text-left space-y-2">
              {(tips.length > 0 ? tips : config.tips).map((tip, index) => (
                <li key={index} className="flex items-start gap-2 text-white/60 text-sm">
                  <span className="text-blue-400 mt-1">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmptyState;