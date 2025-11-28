import React from 'react';
import MarketingNavbar from '../components/marketing/MarketingNavbar';
import HeroSection from '../components/marketing/HeroSection';
import ValueCards from '../components/marketing/ValueCards';
import HowItWorks from '../components/marketing/HowItWorks';

/**
 * Preview page for testing marketing components
 * Accessible at /marketing-preview
 */
export default function MarketingPreview() {
  const handleCTAClick = () => {
    console.log('CTA clicked!');
    alert('CTA button clicked! (This will trigger splash screen in final version)');
  };

  return (
    <div className="min-h-screen bg-white">
      <MarketingNavbar />
      <HeroSection onCTAClick={handleCTAClick} />
      <ValueCards />
      <HowItWorks />

      {/* Spacer for easier scrolling */}
      <div className="h-96 bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">More components coming soon...</p>
      </div>
    </div>
  );
}
