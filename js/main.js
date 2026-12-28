/**
 * MIRACLE WEDDINGS PHOTOGRAPHY — CORE SITE CONTROLLER (main.js)
 * High-performance Vanilla JavaScript interactions:
 * - Scroll-reactive navigation
 * - Mobile drawer & focus trap
 * - IntersectionObserver reveal animations
 * - Testimonials slider
 * - Video showreel playback
 * - FAQ accordions & back-to-top
 */

class MiracleApp {
  constructor() {
    this.initHeroSlideshow();
    this.initHeroVideoCarousel();
    this.initHeaderScroll();
    this.initPortfolioMegaMenu();
    this.initMobileNav();
    this.initScrollReveal();
    this.initTestimonialCarousel();
    this.initVideoShowreel();
    this.initAccordions();
    this.initBackToTop();
  }

  // --- 0. HERO CINEMATIC SLIDESHOW ---
  initHeroSlideshow() {
    const slideshow = document.getElementById('hero-slideshow');
    if (!slideshow) return;

    const slides = slideshow.querySelectorAll('.hero-slide');
    const prevBtn = document.getElementById('hero-prev');
    const nextBtn = document.getElementById('hero-next');
    const indicators = document.querySelectorAll('.hero-indicator-item');
    const captionNum = document.getElementById('hero-caption-num');
    const captionTitle = document.getElementById('hero-caption-title');

    if (!slides.length) return;

    let currentIndex = 0;
    let autoplayTimer = null;
    const duration = 3000; // Exact 3-second cinematic slideshow cadence
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const showSlide = (index) => {
      currentIndex = (index + slides.length) % slides.length;

      slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === currentIndex);
      });

      if (indicators && indicators.length > 0) {
        indicators.forEach((indicator, i) => {
          const isActive = i === currentIndex;
          indicator.classList.toggle('active', isActive);
          indicator.setAttribute('aria-current', isActive ? 'true' : 'false');

          const bar = indicator.querySelector('.indicator-progress');
          if (bar) {
            bar.style.transition = 'none';
            bar.style.width = '0%';
            if (isActive) {
              void bar.offsetWidth; // Force reflow
              bar.style.transition = `width ${duration}ms linear`;
              bar.style.width = '100%';
            }
          }
        });
      }

      const currentSlide = slides[currentIndex];
      if (currentSlide && captionNum && captionTitle) {
        captionNum.textContent = `0${currentIndex + 1} / 0${slides.length}`;
        captionTitle.textContent = currentSlide.getAttribute('data-title') || '';
      }
    };

    const nextSlide = () => {
      showSlide(currentIndex + 1);
    };

    const prevSlide = () => {
      showSlide(currentIndex - 1);
    };

    const startAutoplay = () => {
      stopAutoplay();
      showSlide(currentIndex);
      if (prefersReducedMotion) return;
      autoplayTimer = setInterval(nextSlide, duration);
    };

    const stopAutoplay = () => {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    };

    const resetAutoplay = () => {
      stopAutoplay();
      startAutoplay();
    };

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        nextSlide();
        resetAutoplay();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        prevSlide();
        resetAutoplay();
      });
    }

    if (indicators && indicators.length > 0) {
      indicators.forEach((indicator, idx) => {
        indicator.addEventListener('click', () => {
          showSlide(idx);
          resetAutoplay();
        });
      });
    }

    const heroSection = document.getElementById('hero');
    if (heroSection) {
      heroSection.addEventListener('mouseenter', stopAutoplay);
      heroSection.addEventListener('mouseleave', startAutoplay);
    }

    // Touch swipe support
    let touchStartX = 0;
    slideshow.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      stopAutoplay();
    }, { passive: true });

    slideshow.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 45) {
        nextSlide();
      } else if (touchEndX - touchStartX > 45) {
        prevSlide();
      }
      startAutoplay();
    }, { passive: true });

    // Keyboard navigation when near top of page
    document.addEventListener('keydown', (e) => {
      if (window.scrollY < 600) {
        if (e.key === 'ArrowRight') {
          nextSlide();
          resetAutoplay();
        } else if (e.key === 'ArrowLeft') {
          prevSlide();
          resetAutoplay();
        }
      }
    });

    // Start slideshow
    startAutoplay();
  }

  // --- 0.5. HOMEPAGE HERO VIDEO CAROUSEL (3000ms interval / 600ms crossfade) ---
  initHeroVideoCarousel() {
    const videoLayer = document.getElementById('hero-video-layer');
    if (!videoLayer) return;

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return; // Respect reduced-motion: static fallback poster image remains visible

    const loadConfig = () => {
      const fallback = window.HERO_VIDEOS || null;
      if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
        return Promise.resolve(fallback);
      }
      return window.fetch('js/hero-videos.json', { cache: 'no-cache' })
        .then(res => (res.ok ? res.json() : fallback))
        .catch(() => fallback);
    };

    loadConfig().then(cfg => {
      if (!cfg || !Array.isArray(cfg.videos) || !cfg.videos.length) return;

      const intervalMs = Math.max(1500, Number(cfg.intervalMs) || 3000);
      const validVideos = cfg.videos.filter(v => v && v.src);
      if (!validVideos.length) return;

      videoLayer.innerHTML = '';
      const slides = [];
      let currentIdx = 0;
      let timer = null;

      validVideos.forEach((entry, idx) => {
        const wrap = document.createElement('div');
        wrap.className = 'hero-video-slide' + (idx === 0 ? ' is-active' : '');
        wrap.dataset.index = String(idx);

        const video = document.createElement('video');
        video.className = 'hero-video-el';
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.setAttribute('muted', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.loop = true;
        video.autoplay = idx === 0;
        // Preload active video and the next video intelligently; keep others deferred
        video.preload = (idx === 0 || (validVideos.length > 1 && idx === 1)) ? 'auto' : 'none';
        if (entry.poster) video.poster = entry.poster;
        video.setAttribute('aria-hidden', 'true');

        const source = document.createElement('source');
        source.src = entry.src;
        source.type = entry.type || 'video/mp4';
        video.appendChild(source);

        // Graceful fallback: hide failing video so poster image beneath remains crisp
        video.addEventListener('error', () => {
          wrap.classList.remove('is-active');
          wrap.style.display = 'none';
        });
        source.addEventListener('error', () => {
          wrap.classList.remove('is-active');
          wrap.style.display = 'none';
        });

        wrap.appendChild(video);
        videoLayer.appendChild(wrap);
        slides.push({ wrap, video });
      });

      const playSafe = (video) => {
        if (!video || typeof video.play !== 'function') return;
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => { /* Autoplay blocked on low-power mode — poster stays visible */ });
        }
      };

      const activateSlide = (nextIdx) => {
        const total = slides.length;
        if (!total) return;
        currentIdx = (nextIdx + total) % total;
        const preloadIdx = (currentIdx + 1) % total;

        slides.forEach((s, i) => {
          if (i === currentIdx) {
            s.video.preload = 'auto';
            s.wrap.classList.add('is-active');
            playSafe(s.video);
          } else {
            s.wrap.classList.remove('is-active');
            // Pause inactive videos after fade-out to reduce resource usage
            setTimeout(() => {
              if (!s.wrap.classList.contains('is-active')) {
                try { s.video.pause(); } catch (_) {}
              }
            }, 650);
            if (i === preloadIdx && total > 1) {
              s.video.preload = 'auto';
              if (s.video.readyState === 0) {
                try { s.video.load(); } catch (_) {}
              }
            }
          }
        });
      };

      activateSlide(0);

      // Pause/resume when tab visibility changes
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          slides.forEach(s => { try { s.video.pause(); } catch (_) {} });
          if (timer) { clearInterval(timer); timer = null; }
        } else {
          playSafe(slides[currentIdx].video);
          if (slides.length > 1 && !timer) {
            timer = setInterval(() => activateSlide(currentIdx + 1), intervalMs);
          }
        }
      });

      // Expose clean control hook for automated QA & future controls
      window.MiracleHeroCarousel = {
        count: () => slides.length,
        current: () => currentIdx,
        intervalMs,
        goTo: activateSlide,
      };

      if (slides.length > 1) {
        timer = setInterval(() => activateSlide(currentIdx + 1), intervalMs);
      }
    });
  }

  // --- 1. HEADER SCROLL INTERACTION ---
  initHeaderScroll() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    let lastScrollY = window.scrollY;
    let ticking = false;
    const progressBar = document.getElementById('scroll-progress');

    const updateHeader = () => {
      const currentScrollY = window.scrollY;

      // 1. Frosted glass elevated state
      if (currentScrollY > 30) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }

      // 2. Hide on scroll down, reveal on scroll up
      const scrollDiff = currentScrollY - lastScrollY;

      if (currentScrollY > 120) {
        if (scrollDiff > 6) {
          // Scrolling down - hide nav to let visual content shine
          header.classList.add('nav-hidden');
        } else if (scrollDiff < -4) {
          // Scrolling up - smoothly bring nav back
          header.classList.remove('nav-hidden');
        }
      } else {
        // At the top - always show
        header.classList.remove('nav-hidden');
      }

      // 3. Hairline scroll progress indicator
      if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight > 0) {
          const progress = Math.min(100, Math.max(0, (currentScrollY / docHeight) * 100));
          progressBar.style.width = `${progress}%`;
        }
      }

      lastScrollY = currentScrollY <= 0 ? 0 : currentScrollY;
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    }, { passive: true });

    updateHeader();
  }

  // --- 1.5. PORTFOLIO MEGA MENU INTERACTION ---
  initPortfolioMegaMenu() {
    const dropdown = document.getElementById('nav-portfolio-dropdown');
    const trigger = document.getElementById('nav-portfolio-trigger');
    const menu = document.getElementById('portfolio-mega-menu');

    if (!dropdown || !trigger || !menu) return;

    let closeTimer = null;
    const CLOSE_DELAY = 180; // 180ms debounce prevents accidental dismissals

    const openMenu = () => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      dropdown.classList.add('is-open');
      menu.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
    };

    const closeMenu = (immediate = false) => {
      if (immediate) {
        if (closeTimer) clearTimeout(closeTimer);
        dropdown.classList.remove('is-open');
        menu.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        return;
      }
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        dropdown.classList.remove('is-open');
        menu.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }, CLOSE_DELAY);
    };

    // Smooth hover handling with debounce
    dropdown.addEventListener('mouseenter', openMenu);
    dropdown.addEventListener('mouseleave', () => closeMenu(false));
    menu.addEventListener('mouseenter', openMenu);
    menu.addEventListener('mouseleave', () => closeMenu(false));

    // Keyboard accessibility
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        if (e.key === 'ArrowDown') e.preventDefault();
        openMenu();
        const firstCard = menu.querySelector('.mega-menu-card');
        if (firstCard && e.key === 'ArrowDown') {
          firstCard.focus();
        }
      } else if (e.key === 'Escape') {
        closeMenu(true);
      }
    });

    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMenu(true);
        trigger.focus();
      }
    });

    // Touch devices: tap to open menu
    trigger.addEventListener('click', (e) => {
      if (window.matchMedia('(hover: none)').matches || window.innerWidth <= 1024) {
        if (!dropdown.classList.contains('is-open')) {
          e.preventDefault();
          openMenu();
        }
      }
    });

    // Dismiss on click outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        closeMenu(true);
      }
    });

    // Auto-open if requested via URL param (e.g. testing / deep-link)
    if (new URLSearchParams(window.location.search).has('openMegaMenu')) {
      openMenu();
    }

    // Mobile drawer accordion for portfolio categories
    const mobileSubToggle = document.getElementById('mobile-portfolio-sub-toggle');
    const mobileSubLinks = document.getElementById('mobile-portfolio-sub-links');
    if (mobileSubToggle && mobileSubLinks) {
      mobileSubToggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = mobileSubToggle.classList.contains('open');
        if (isOpen) {
          mobileSubToggle.classList.remove('open');
          mobileSubToggle.setAttribute('aria-expanded', 'false');
          mobileSubLinks.classList.remove('open');
          mobileSubLinks.style.maxHeight = null;
        } else {
          mobileSubToggle.classList.add('open');
          mobileSubToggle.setAttribute('aria-expanded', 'true');
          mobileSubLinks.classList.add('open');
          mobileSubLinks.style.maxHeight = (mobileSubLinks.scrollHeight + 30) + 'px';
        }
      });
    }
  }

  // --- 2. MOBILE NAVIGATION DRAWER ---
  initMobileNav() {
    const toggleBtn = document.querySelector('.mobile-nav-toggle');
    const drawer = document.querySelector('.mobile-nav-drawer');
    const backdrop = document.querySelector('.mobile-nav-backdrop');
    const navLinks = document.querySelectorAll('.mobile-nav-link');
    const closeBtns = document.querySelectorAll('.mobile-nav-close, #mobile-drawer-close');

    if (!toggleBtn || !drawer) return;

    const openDrawer = () => {
      toggleBtn.classList.add('open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      drawer.classList.add('open');
      if (backdrop) backdrop.classList.add('open');
      document.body.style.overflow = 'hidden';
    };

    const closeDrawer = () => {
      toggleBtn.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('open');
      if (backdrop) backdrop.classList.remove('open');
      document.body.style.overflow = '';
    };

    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.contains('open');
      if (isOpen) closeDrawer();
      else openDrawer();
    });

    closeBtns.forEach(btn => {
      btn.addEventListener('click', closeDrawer);
    });

    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    navLinks.forEach(link => {
      link.addEventListener('click', closeDrawer);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        closeDrawer();
      }
    });

    // Auto-open mobile drawer if requested via URL param (testing / preview)
    if (new URLSearchParams(window.location.search).has('openMobileDrawer')) {
      openDrawer();
      const mobileSubToggle = document.getElementById('mobile-portfolio-sub-toggle');
      if (mobileSubToggle) {
        setTimeout(() => mobileSubToggle.click(), 100);
      }
    }
  }

  // --- 3. SCROLL REVEAL ANIMATIONS (IntersectionObserver) ---
  initScrollReveal() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal-fade-up').forEach(el => el.classList.add('revealed'));
      return;
    }

    this.observer = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -60px 0px',
      threshold: 0.12
    });

    this.refreshObserver();
  }

  refreshObserver() {
    if (!this.observer) return;
    const elements = document.querySelectorAll('.reveal-fade-up:not(.revealed)');
    elements.forEach(el => this.observer.observe(el));
  }

  // --- 4. TESTIMONIALS CAROUSEL ---
  initTestimonialCarousel() {
    const track = document.querySelector('.testimonials-track');
    const slides = document.querySelectorAll('.testimonial-slide');
    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');
    const trackContainer = document.querySelector('.testimonials-track-container');
    const indicatorsContainer = document.querySelector('.carousel-indicators');

    if (!track || slides.length === 0) return;

    let currentIndex = 0;
    let autoplayTimer = null;

    // Create dot indicators
    if (indicatorsContainer) {
      indicatorsContainer.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.className = `carousel-dot ${idx === 0 ? 'active' : ''}`;
        dot.setAttribute('aria-label', `Go to testimonial slide ${idx + 1}`);
        dot.addEventListener('click', () => goToSlide(idx));
        indicatorsContainer.appendChild(dot);
      });
    }

    const dots = document.querySelectorAll('.carousel-dot');

    const syncContainerHeight = () => {
      if (trackContainer && slides[currentIndex]) {
        trackContainer.style.height = slides[currentIndex].offsetHeight + 'px';
      }
    };

    const updateSlide = () => {
      track.style.transform = `translateX(-${currentIndex * 100}%)`;
      syncContainerHeight();
      dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentIndex);
      });
    };

    // Initialize height on load and resize
    window.addEventListener('resize', syncContainerHeight);
    setTimeout(syncContainerHeight, 80);

    const nextSlide = () => {
      currentIndex = (currentIndex + 1) % slides.length;
      updateSlide();
    };

    const prevSlide = () => {
      currentIndex = (currentIndex - 1 + slides.length) % slides.length;
      updateSlide();
    };

    const goToSlide = (index) => {
      currentIndex = index;
      updateSlide();
      resetAutoplay();
    };

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        nextSlide();
        resetAutoplay();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        prevSlide();
        resetAutoplay();
      });
    }

    // Autoplay
    const startAutoplay = () => {
      autoplayTimer = setInterval(nextSlide, 9000);
    };

    const stopAutoplay = () => {
      if (autoplayTimer) clearInterval(autoplayTimer);
    };

    const resetAutoplay = () => {
      stopAutoplay();
      startAutoplay();
    };

    const wrapper = document.querySelector('.testimonials-wrapper');
    if (wrapper) {
      wrapper.addEventListener('mouseenter', stopAutoplay);
      wrapper.addEventListener('mouseleave', startAutoplay);
    }

    // Touch swipe for testimonials
    let touchStartX = 0;
    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      stopAutoplay();
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 45) {
        nextSlide();
      } else if (touchEndX - touchStartX > 45) {
        prevSlide();
      }
      startAutoplay();
    }, { passive: true });

    // Expand/Collapse Toggle for Detailed Reviews (Keeps Google Reviews Neat & Short)
    const expandToggle = document.getElementById('testimonial-expand-toggle');
    const compactBody = document.getElementById('testimonial-body-2');
    if (expandToggle && compactBody) {
      expandToggle.addEventListener('click', () => {
        const isExpanded = compactBody.classList.toggle('expanded');
        expandToggle.classList.toggle('active', isExpanded);
        expandToggle.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
        const textSpan = expandToggle.querySelector('.expand-btn-text');
        if (textSpan) {
          textSpan.textContent = isExpanded ? 'Show Compact View' : 'Read Full Review & Team Note';
        }
        setTimeout(syncContainerHeight, 50);
        setTimeout(syncContainerHeight, 460);
      });
    }

    startAutoplay();
  }

  // --- 5. CINEMATIC VIDEO SHOWREEL (DIRECT YOUTUBE CONNECTION) ---
  initVideoShowreel() {
    const wrap = document.getElementById('film-video-wrap');
    if (wrap && wrap.tagName.toLowerCase() !== 'a') {
      wrap.addEventListener('click', () => {
        const url = wrap.getAttribute('data-video-url') || 'https://www.youtube.com/watch?v=9gNr45fqbZY';
        window.open(url, '_blank');
      });
    }
  }

  // --- 6. ACCORDIONS (FAQ) ---
  initAccordions() {
    const items = document.querySelectorAll('.accordion-item');
    items.forEach(item => {
      const content = item.querySelector('.accordion-content');
      const trigger = item.querySelector('.accordion-trigger');
      if (item.classList.contains('active')) {
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
        if (content) content.style.maxHeight = content.scrollHeight + 'px';
      } else {
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });

    const triggers = document.querySelectorAll('.accordion-trigger');
    triggers.forEach(trigger => {
      trigger.addEventListener('click', (e) => {
        // Prevent default if button inside form
        e.preventDefault();
        const item = trigger.closest('.accordion-item');
        if (!item) return;
        const content = item.querySelector('.accordion-content');
        if (!content) return;
        const isActive = item.classList.contains('active');

        // Close all other items in same accordion
        const parentAccordion = item.closest('.accordion');
        if (parentAccordion) {
          parentAccordion.querySelectorAll('.accordion-item').forEach(other => {
            if (other !== item) {
              other.classList.remove('active');
              const otherTrigger = other.querySelector('.accordion-trigger');
              if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
              const otherContent = other.querySelector('.accordion-content');
              if (otherContent) otherContent.style.maxHeight = null;
            }
          });
        }

        if (isActive) {
          item.classList.remove('active');
          trigger.setAttribute('aria-expanded', 'false');
          content.style.maxHeight = null;
        } else {
          item.classList.add('active');
          trigger.setAttribute('aria-expanded', 'true');
          content.style.maxHeight = content.scrollHeight + 'px';
        }
      });
    });
  }

  // --- 7. BACK TO TOP BUTTON ---
  initBackToTop() {
    const btn = document.querySelector('.back-to-top-btn');
    if (!btn) return;

    window.addEventListener('scroll', () => {
      if (window.scrollY > 450) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }
}

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
  window.miracleApp = new MiracleApp();
});
