import React from 'react';
import MarketingNavbar from '../components/marketing/MarketingNavbar';
import HeroSection from '../components/marketing/HeroSection';
import ValueCards from '../components/marketing/ValueCards';
import MarketingFooter from '../components/marketing/MarketingFooter';

/**
 * Preview page for testing marketing components
 * Accessible at /marketing-preview
 *
 * MINIMAL DESIGN: Only 2 screens (hero + value cards + footer)
 * Gen Z/Alpha optimized - minimal scrolling, maximum impact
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
      <MarketingFooter />
    </div>
  );
}
