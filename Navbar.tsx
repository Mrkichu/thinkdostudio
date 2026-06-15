'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, LogOut, LayoutDashboard, User } from 'lucide-react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  // Listen for scroll events to shrink the header
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Check user login status
  useEffect(() => {
    const checkUser = () => {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (e) {
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
      } else {
        setUser(null);
      }
    };
    checkUser();

    // Check again on route change
    window.addEventListener('storage', checkUser);
    return () => window.removeEventListener('storage', checkUser);
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/');
    router.refresh();
  };

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'About', href: '/about' },
    { name: 'Services', href: '/services' },
    { name: 'Portfolio', href: '/portfolio' },
    { name: 'Packages', href: '/packages' },
    { name: 'Booking', href: '/booking' },
    { name: 'Gallery Portal', href: '/gallery' },
    { name: 'Contact', href: '/contact' },
  ];

  const navbarStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    zIndex: 1000,
    transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
    padding: isScrolled ? '12px 24px' : '24px',
    background: isScrolled ? 'rgba(5, 5, 5, 0.85)' : 'transparent',
    backdropFilter: isScrolled ? 'blur(16px)' : 'none',
    borderBottom: isScrolled ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
    boxShadow: isScrolled ? '0 10px 30px rgba(0, 0, 0, 0.5)' : 'none',
  };

  return (
    <header style={navbarStyle}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        {/* Logo */}
        <Link href="/" style={{ textDecoration: 'none' }}>
          <span style={{
            fontSize: '20px',
            fontWeight: 800,
            letterSpacing: '3px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition: 'color 0.3s ease',
          }} className="text-gold-gradient">
            THINK DO
          </span>
        </Link>

        {/* Desktop Menu */}
        <nav style={{ display: 'none', alignItems: 'center', gap: '24px' }} className="desktop-menu">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link key={link.href} href={link.href} style={{
                color: isActive ? 'var(--accent-gold)' : 'var(--foreground)',
                textDecoration: 'none',
                fontWeight: isActive ? 600 : 400,
                fontSize: '14px',
                letterSpacing: '1px',
                transition: 'color 0.3s ease',
                position: 'relative',
              }} className="nav-link">
                {link.name}
                {isActive && (
                  <span style={{
                    position: 'absolute',
                    bottom: '-4px',
                    left: 0,
                    width: '100%',
                    height: '1px',
                    background: 'var(--accent-gold)',
                  }} />
                )}
              </Link>
            );
          })}

          {/* User Auth Buttons */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginLeft: '12px' }}>
              <Link href={user.role === 'admin' ? '/admin' : '/vault'} style={{
                color: 'var(--accent-gold)',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                border: '1px solid rgba(212, 175, 55, 0.3)',
                padding: '6px 12px',
                borderRadius: '4px',
                background: 'rgba(212, 175, 55, 0.05)',
              }}>
                <LayoutDashboard size={14} />
                {user.role === 'admin' ? 'Admin' : 'Vault'}
              </Link>
              <button onClick={handleLogout} style={{
                background: 'transparent',
                border: 'none',
                color: '#ff4d4d',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 500,
              }}>
                <LogOut size={14} />
                Logout
              </button>
            </div>
          ) : (
            <Link href="/login" className="btn-gold" style={{
              padding: '8px 16px',
              fontSize: '13px',
              textDecoration: 'none',
              borderRadius: '4px',
              marginLeft: '12px',
            }}>
              Login / Signup
            </Link>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button onClick={() => setIsOpen(!isOpen)} style={{
          background: 'transparent',
          border: 'none',
          color: '#fff',
          cursor: 'pointer',
          display: 'block',
        }} className="mobile-menu-btn">
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          top: '60px',
          left: 0,
          width: '100%',
          height: 'calc(100vh - 60px)',
          background: 'rgba(5, 5, 5, 0.98)',
          backdropFilter: 'blur(20px)',
          zIndex: 999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '24px',
          padding: '40px',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        }}>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsOpen(false)}
              style={{
                color: pathname === link.href ? 'var(--accent-gold)' : '#fff',
                fontSize: '20px',
                fontWeight: 500,
                textDecoration: 'none',
                letterSpacing: '1px',
              }}
            >
              {link.name}
            </Link>
          ))}

          {/* User Auth Buttons (Mobile) */}
          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', marginTop: '20px' }}>
              <Link
                href={user.role === 'admin' ? '/admin' : '/vault'}
                onClick={() => setIsOpen(false)}
                style={{
                  color: 'var(--accent-gold)',
                  textDecoration: 'none',
                  fontSize: '16px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid var(--accent-gold)',
                  padding: '8px 24px',
                  borderRadius: '6px',
                }}
              >
                <LayoutDashboard size={18} />
                {user.role === 'admin' ? 'Admin Dashboard' : 'Memory Vault™'}
              </Link>
              <button onClick={handleLogout} style={{
                background: 'transparent',
                border: 'none',
                color: '#ff4d4d',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '16px',
                fontWeight: 600,
              }}>
                <LogOut size={18} />
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setIsOpen(false)}
              className="btn-gold"
              style={{
                textDecoration: 'none',
                marginTop: '20px',
                padding: '10px 30px',
                borderRadius: '6px',
              }}
            >
              Login / Signup
            </Link>
          )}
        </div>
      )}

    </header>
  );
}
