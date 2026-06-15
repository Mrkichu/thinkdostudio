'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Camera, Video, Palette, Megaphone, Star, Award, Shield, Check, Heart, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const heroRef = useRef<HTMLDivElement>(null);
  const servicesRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  // GSAP scroll trigger animations
  useEffect(() => {
    // Parallax hero effect
    if (heroRef.current) {
      gsap.to(heroRef.current.querySelector('.hero-bg'), {
        yPercent: 30,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // Scroll reveal sections
    const revealSections = document.querySelectorAll('.scroll-reveal');
    revealSections.forEach((section) => {
      gsap.fromTo(
        section,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            toggleActions: 'play none none none',
          },
        }
      );
    });

    // Stat counts animation
    const stats = document.querySelectorAll('.stat-number');
    stats.forEach((stat) => {
      const target = parseInt(stat.getAttribute('data-target') || '0', 10);
      gsap.fromTo(
        stat,
        { textContent: '0' },
        {
          textContent: target,
          duration: 2,
          ease: 'power1.out',
          scrollTrigger: {
            trigger: statsRef.current,
            start: 'top 85%',
          },
          snap: { textContent: 1 },
          onUpdate: function () {
            if (stat.id === 'stat-rating') {
              stat.textContent = (parseFloat(stat.textContent || '0') / 10).toFixed(1) + '/5';
            } else {
              stat.textContent = stat.textContent + '+';
            }
          },
        }
      );
    });
  }, []);

  const services = [
    {
      title: 'Photography',
      desc: 'Wedding, Pre-Wedding, Candid, Portrait, Product, and Corporate events.',
      icon: <Camera size={28} className="text-gold-gradient" />,
    },
    {
      title: 'Cinematic Videography',
      desc: 'Wedding cinematics, promotional clips, Reels, and high-impact corporate reels.',
      icon: <Video size={28} className="text-gold-gradient" />,
    },
    {
      title: 'Creative Design',
      desc: 'Bespoke brand identities, poster designs, and custom social media collaterals.',
      icon: <Palette size={28} className="text-gold-gradient" />,
    },
    {
      title: 'Social Media Management',
      desc: 'Strategy formulation, dynamic content creation, and active profile optimizations.',
      icon: <Megaphone size={28} className="text-gold-gradient" />,
    },
  ];

  const portfolioItems = [
    { name: 'Bridal Elegance', category: 'Weddings', img: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=600' },
    { name: 'Farewell Gala', category: 'Farewell Events', img: 'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?q=80&w=600' },
    { name: 'Summer Vows', category: 'Weddings', img: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=600' },
    { name: 'Studio Portraiture', category: 'Portraits', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=600' },
    { name: 'Luxury Cosmetics', category: 'Product Shoots', img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600' },
    { name: 'Corporate Product', category: 'Commercial Projects', img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=600' },
  ];

  return (
    <div style={{ background: '#050505', color: '#fff' }}>
      {/* 1. Hero Section */}
      <section ref={heroRef} style={{
        position: 'relative',
        height: 'calc(100vh - 80px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '0 24px',
        overflow: 'hidden',
      }}>
        {/* Background Video */}
        <div className="hero-bg" style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 1,
        }}>
          <video
            autoPlay
            loop
            muted
            playsInline
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.25,
            }}
          >
            <source src="https://assets.mixkit.co/videos/preview/mixkit-photographer-taking-photos-of-a-model-40910-large.mp4" type="video/mp4" />
          </video>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'linear-gradient(to bottom, rgba(5,5,5,0.4) 0%, rgba(5,5,5,0.9) 100%)',
          }} />
        </div>

        {/* Floating Particles / Graphics */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 2,
          pointerEvents: 'none',
        }}>
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              style={{
                position: 'absolute',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: 'rgba(212, 175, 55, 0.4)',
                top: `${Math.random() * 80 + 10}%`,
                left: `${Math.random() * 80 + 10}%`,
              }}
              animate={{
                y: [0, -30, 0],
                opacity: [0.2, 0.8, 0.2],
              }}
              transition={{
                duration: 5 + Math.random() * 5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>

        {/* Hero Content */}
        <div style={{ position: 'relative', zIndex: 3, maxWidth: '800px' }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <span style={{
              display: 'inline-block',
              color: 'var(--accent-gold)',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '5px',
              textTransform: 'uppercase',
              marginBottom: '20px',
            }}>
              Think Do Creative Studio
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            style={{
              fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
              fontWeight: 800,
              lineHeight: 1.1,
              marginBottom: '24px',
              letterSpacing: '-0.03em',
            }}
          >
            Capturing Moments.<br />
            Creating Memories.<br />
            <span className="text-gold-gradient">Telling Stories.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            style={{
              fontSize: 'clamp(1rem, 2vw, 1.25rem)',
              color: 'var(--text-muted)',
              marginBottom: '40px',
              letterSpacing: '1px',
              fontWeight: 300,
            }}
          >
            Professional Photography • Videography • Creative Design • Digital Branding
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.6 }}
            style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}
          >
            <Link href="/booking" className="btn-gold" style={{ textDecoration: 'none' }}>
              Book Now
            </Link>
            <Link href="/portfolio" className="btn-outline-gold" style={{ textDecoration: 'none' }}>
              View Portfolio
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 2. Services Overview Section */}
      <section ref={servicesRef} className="scroll-reveal" style={{ padding: '100px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h2 style={{ fontSize: '36px', marginBottom: '16px' }}>What We Do Best</h2>
          <div style={{ width: '60px', height: '2px', background: 'var(--accent-gold)', margin: '0 auto 20px' }} />
          <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>
            We formulate premium aesthetics that enhance value. From intimate family weddings to robust corporate design campaigns.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '30px',
        }}>
          {services.map((srv, idx) => (
            <div key={idx} className="glass-card" style={{ padding: '40px 30px' }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '8px',
                background: 'rgba(212, 175, 55, 0.05)',
                border: '1px solid rgba(212, 175, 55, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
              }}>
                {srv.icon}
              </div>
              <h3 style={{ fontSize: '20px', marginBottom: '12px', color: '#fff' }}>{srv.title}</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '14px' }}>{srv.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Featured Portfolio Grid */}
      <section className="scroll-reveal" style={{ padding: '80px 24px', background: '#0a0a0a' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '50px',
            flexWrap: 'wrap',
            gap: '20px',
          }}>
            <div>
              <h2 style={{ fontSize: '36px', marginBottom: '12px' }}>Featured Works</h2>
              <p style={{ color: 'var(--text-muted)' }}>A glimpse of visual tales we have immortalized.</p>
            </div>
            <Link href="/portfolio" style={{
              color: 'var(--accent-gold)',
              textDecoration: 'none',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              Browse Full Portfolio <ArrowRight size={16} />
            </Link>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '24px',
          }}>
            {portfolioItems.map((item, idx) => (
              <div key={idx} style={{
                position: 'relative',
                height: '350px',
                borderRadius: '8px',
                overflow: 'hidden',
                cursor: 'pointer',
              }} className="portfolio-item-wrap">
                <Image
                  src={item.img}
                  alt={item.name}
                  fill
                  style={{ objectFit: 'cover', transition: 'transform 0.6s ease' }}
                  className="port-img"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(to top, rgba(5,5,5,0.95) 0%, rgba(5,5,5,0) 60%)',
                  zIndex: 2,
                }} />
                <div style={{
                  position: 'absolute',
                  bottom: '24px',
                  left: '24px',
                  zIndex: 3,
                }}>
                  <span style={{
                    color: 'var(--accent-gold)',
                    fontSize: '11px',
                    fontWeight: 600,
                    letterSpacing: '1.5px',
                    textTransform: 'uppercase',
                  }}>
                    {item.category}
                  </span>
                  <h4 style={{ fontSize: '18px', color: '#fff', marginTop: '4px' }}>{item.name}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose Us Section */}
      <section className="scroll-reveal" style={{ padding: '100px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '50px',
          alignItems: 'center',
        }}>
          <div>
            <span style={{ color: 'var(--accent-gold)', fontWeight: 600, fontSize: '12px', letterSpacing: '2px', textTransform: 'uppercase' }}>
              Why Choose Think Do
            </span>
            <h2 style={{ fontSize: '38px', margin: '12px 0 24px', lineHeight: '1.2' }}>
              We Redefine the Visual Standard.
            </h2>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '30px' }}>
              Founded by Praveen, our studio has spent years pushing the boundaries of creative presentation. We leverage ultra-high-definition lenses, precision drone captures, and customized color grades to ensure your event feels like a theatrical cinema.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[
                'Luxurious Cinematic Output Colors',
                'Watermark-free High Resolution Deliveries',
                'Interactive Digital Client Portals & AI Search',
                'Verified Razorpay Advance Booking Checkouts',
              ].map((text, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    background: 'rgba(212, 175, 55, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Check size={12} style={{ color: 'var(--accent-gold)' }} />
                  </div>
                  <span style={{ fontSize: '15px', fontWeight: 500 }}>{text}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ position: 'relative', height: '480px', borderRadius: '12px', overflow: 'hidden' }}>
            <Image
              src="https://images.unsplash.com/photo-1452587925148-ce544e77e70d?q=80&w=800"
              alt="Premium Gear Setup"
              fill
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      {/* 5. Awards & Achievements Count Section */}
      <section ref={statsRef} style={{ background: '#0a0a0a', padding: '80px 24px', borderTop: '1px solid rgba(255, 255, 255, 0.03)' }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '30px',
          textAlign: 'center',
        }}>
          <div>
            <Award size={36} style={{ color: 'var(--accent-gold)', marginBottom: '16px' }} />
            <h3 className="stat-number" data-target="500" style={{ fontSize: '42px', fontWeight: 800 }}>0</h3>
            <p style={{ color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '2px', marginTop: '6px' }}>
              Events Captured
            </p>
          </div>
          <div>
            <Star size={36} style={{ color: 'var(--accent-gold)', marginBottom: '16px' }} />
            <h3 id="stat-rating" className="stat-number" data-target="49" style={{ fontSize: '42px', fontWeight: 800 }}>0</h3>
            <p style={{ color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '2px', marginTop: '6px' }}>
              Average Google Rating
            </p>
          </div>
          <div>
            <Shield size={36} style={{ color: 'var(--accent-gold)', marginBottom: '16px' }} />
            <h3 className="stat-number" data-target="15" style={{ fontSize: '42px', fontWeight: 800 }}>0</h3>
            <p style={{ color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '2px', marginTop: '6px' }}>
              Creative Awards
            </p>
          </div>
          <div>
            <Heart size={36} style={{ color: 'var(--accent-gold)', marginBottom: '16px' }} />
            <h3 className="stat-number" data-target="120" style={{ fontSize: '42px', fontWeight: 800 }}>0</h3>
            <p style={{ color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '2px', marginTop: '6px' }}>
              Loyal Members
            </p>
          </div>
        </div>
      </section>

      {/* 6. Client Reviews Slider Section */}
      <section className="scroll-reveal" style={{ padding: '100px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h2 style={{ fontSize: '36px', marginBottom: '16px' }}>Hear From Our Clients</h2>
          <p style={{ color: 'var(--text-muted)' }}>Verified stories from couples, brand owners, and organizers.</p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '30px',
        }}>
          {[
            {
              name: 'Arun & Meera',
              type: 'Wedding Photography',
              comment: 'Praveen and his team made our wedding look like a cinematic masterpiece. The details in candidate shots are incredible!',
            },
            {
              name: 'Dr. Vivek Nair',
              type: 'Farewell Gala & Portraits',
              comment: 'Exceptional professionalism. They delivered the photos inside the portal within 5 days, and the QR access made download so simple.',
            },
            {
              name: 'Preethi Rao (PR Studio)',
              type: 'Branding & Social Management',
              comment: 'Our brand identity got a complete overhaul. The poster designs and social media creatives helped us increase our client bookings!',
            },
          ].map((rev, idx) => (
            <div key={idx} className="glass-card" style={{ padding: '30px' }}>
              <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} fill="var(--accent-gold)" style={{ color: 'var(--accent-gold)' }} />
                ))}
              </div>
              <p style={{ fontStyle: 'italic', lineHeight: '1.6', marginBottom: '24px', fontSize: '15px', color: '#e5e5e5' }}>
                "{rev.comment}"
              </p>
              <div>
                <h4 style={{ color: '#fff', fontSize: '16px' }}>{rev.name}</h4>
                <span style={{ color: 'var(--accent-gold)', fontSize: '12px' }}>{rev.type}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. CTA Banner */}
      <section className="scroll-reveal" style={{
        padding: '100px 24px',
        background: 'linear-gradient(135deg, #0d0d0d 0%, #17120a 100%)',
        borderTop: '1px solid rgba(212, 175, 55, 0.1)',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', marginBottom: '20px' }}>Ready to Tell Your Story?</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '16px', lineHeight: '1.6', marginBottom: '40px' }}>
            Book your slot now. Our automated booking calendar ensures instant validation and reserves your photoshoot date.
          </p>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/booking" className="btn-gold" style={{ textDecoration: 'none' }}>
              Book Your Session Now
            </Link>
            <Link href="/contact" className="btn-outline-gold" style={{ textDecoration: 'none' }}>
              Connect via WhatsApp
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
