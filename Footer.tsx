'use client';

import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{
      background: '#090909',
      borderTop: '1px solid rgba(255, 255, 255, 0.05)',
      padding: '60px 24px 30px',
      color: '#8e8e93',
      fontSize: '14px',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '40px',
        marginBottom: '40px',
      }}>
        {/* Brand Column */}
        <div>
          <span style={{
            fontSize: '22px',
            fontWeight: 800,
            letterSpacing: '3px',
            textTransform: 'uppercase',
            display: 'inline-block',
            marginBottom: '16px',
          }} className="text-gold-gradient">
            THINK DO
          </span>
          <p style={{ lineHeight: '1.6', marginBottom: '20px' }}>
            A premium creative media studio founded by Praveen. Capturing milestones, producing cinematic advertisements, and formulating stellar digital branding assets.
          </p>
          <div style={{ display: 'flex', gap: '16px' }}>
            <a href="https://instagram.com/_think_do" target="_blank" rel="noopener noreferrer" style={{
              color: 'var(--accent-gold)',
              transition: 'transform 0.3s ease',
            }} className="social-icon" aria-label="Instagram">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
            </a>
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" style={{
              color: 'var(--accent-gold)',
              transition: 'transform 0.3s ease',
            }} className="social-icon" aria-label="Facebook">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 style={{
            color: '#fff',
            fontSize: '16px',
            fontWeight: 600,
            marginBottom: '20px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}>
            Quick Links
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <li><Link href="/" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Home</Link></li>
            <li><Link href="/about" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">About</Link></li>
            <li><Link href="/services" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Services</Link></li>
            <li><Link href="/portfolio" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Portfolio</Link></li>
            <li><Link href="/packages" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Packages</Link></li>
            <li><Link href="/booking" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Booking System</Link></li>
            <li><Link href="/gallery" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Client Gallery Portal</Link></li>
            <li><Link href="/contact" style={{ color: '#8e8e93', textDecoration: 'none' }} className="footer-link">Contact</Link></li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h4 style={{
            color: '#fff',
            fontSize: '16px',
            fontWeight: 600,
            marginBottom: '20px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}>
            Studio Address
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <li style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <MapPin size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
              <span>Think Do Creative Studio, Pondicherry, India</span>
            </li>
            <li style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <Phone size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
              <span>+91 63832 82028 / 04133 552092</span>
            </li>
            <li style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <Mail size={18} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
              <span>thinkdocreativestudio.in@gmail.com</span>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h4 style={{
            color: '#fff',
            fontSize: '16px',
            fontWeight: 600,
            marginBottom: '20px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}>
            Newsletter
          </h4>
          <p style={{ lineHeight: '1.6', marginBottom: '16px' }}>
            Subscribe to receive photoshoot offers, updates, and styling guides.
          </p>
          <form style={{ display: 'flex', gap: '8px' }} onSubmit={(e) => e.preventDefault()}>
            <input
              type="email"
              placeholder="Your email"
              className="form-input"
              style={{ padding: '10px 14px' }}
            />
            <button className="btn-gold" style={{ padding: '10px 16px' }}>Join</button>
          </form>
        </div>
      </div>

      {/* Copyright */}
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        paddingTop: '20px',
        textAlign: 'center',
        fontSize: '12px',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '16px',
      }}>
        <p>© 2026 Think Do Creative Studio. All Rights Reserved.</p>
        <p style={{ fontSize: '11px', color: '#555' }}>Designed with luxury cinematic layout. Founded by Praveen.</p>
      </div>

    </footer>
  );
}
