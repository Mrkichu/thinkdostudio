'use client';

import { useState, useEffect } from 'react';
import { Phone, ArrowUp, MessageSquare } from 'lucide-react';

export default function FloatingControls() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const containerStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    zIndex: 999,
  };

  const buttonStyle = (color: string, shadow: string): React.CSSProperties => ({
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: '#fff',
    border: 'none',
    boxShadow: shadow,
    background: color,
    transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  });

  return (
    <div style={containerStyle}>
      {/* WhatsApp Button */}
      <a
        href="https://wa.me/916383282028?text=Hi%20Think%20Do%20Creative%20Studio!%20I'd%20like%20to%20inquire%20about%20a%20shoot."
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'none' }}
      >
        <button
          style={buttonStyle('#25D366', '0 4px 15px rgba(37, 211, 102, 0.4)')}
          className="float-btn"
          title="Chat on WhatsApp"
        >
          <MessageSquare size={20} />
        </button>
      </a>

      {/* Instagram Button */}
      <a
        href="https://instagram.com/_think_do"
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'none' }}
      >
        <button
          style={buttonStyle('linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)', '0 4px 15px rgba(220, 39, 67, 0.3)')}
          className="float-btn"
          title="Follow on Instagram"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
        </button>
      </a>

      {/* Call Button */}
      <a href="tel:+916383282028" style={{ textDecoration: 'none' }}>
        <button
          style={buttonStyle('var(--accent-gold)', '0 4px 15px rgba(212, 175, 55, 0.4)')}
          className="float-btn text-dark-btn"
          title="Call Now"
        >
          <Phone size={20} style={{ color: '#000' }} />
        </button>
      </a>

      {/* Scroll to Top */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          style={buttonStyle('rgba(20, 20, 20, 0.8)', '0 4px 15px rgba(0, 0, 0, 0.5)')}
          className="float-btn border-btn"
          title="Scroll to Top"
        >
          <ArrowUp size={20} />
        </button>
      )}

    </div>
  );
}
