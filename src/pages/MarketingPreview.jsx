import React, { useState, useEffect } from 'react';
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
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Apply dark mode class to document
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleCTAClick = () => {
    console.log('CTA clicked!');
    alert('CTA button clicked! (This will trigger splash screen in final version)');
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors duration-300">
      <MarketingNavbar isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />
      <HeroSection onCTAClick={handleCTAClick} />
      <ValueCards />
      <MarketingFooter />
    </div>
  );
}
