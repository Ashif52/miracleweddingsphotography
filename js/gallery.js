/**
 * MIRACLE WEDDINGS PHOTOGRAPHY — PORTFOLIO & CATEGORY GALLERY CONTROLLER
 * High-performance luxury gallery engine with continuous column-based grid,
 * warm off-white aesthetics, sequential photo-set rendering, and accessible full-screen lightbox.
 */

(function () {
  'use strict';

  // Wait for DOM
  document.addEventListener('DOMContentLoaded', initGalleryApp);

  function initGalleryApp() {
    const M = window.PORTFOLIO_MANIFEST;
    if (!M) {
      console.warn('PORTFOLIO_MANIFEST not loaded.');
      return;
    }

    const body = document.body;
    const categoryAttr = body.getAttribute('data-category');
    const isCategoryPage = Boolean(categoryAttr && categoryAttr !== 'all');

    if (isCategoryPage) {
      loadHeroConfig('../../js/hero-config.json').then(heroConfig => {
        initPortfolioHero(categoryAttr, heroConfig);
      });
      loadProductionOrder('../../js/collection-order.json').then(orderMap => {
        initCategoryPage(categoryAttr, M, orderMap);
      });
    }
  }

  // Load centralized portfolio hero config on HTTP/GitHub Pages; fall back to
  // window.PORTFOLIO_HERO_CONFIG (js/hero-config.js) on file:/// or network error.
  function loadHeroConfig(jsonUrl) {
    const fallbackCfg = window.PORTFOLIO_HERO_CONFIG || null;
    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
      return Promise.resolve(fallbackCfg);
    }
    return window.fetch(jsonUrl, { cache: 'no-cache' })
      .then(res => (res.ok ? res.json() : fallbackCfg))
      .then(data => (data && data.heroes ? data : fallbackCfg))
      .catch(() => fallbackCfg);
  }

  // Phase 3: Static Hero (Mode A) or Dynamic 3s Crossfade Hero Slideshow (Mode B)
  function initPortfolioHero(categoryKey, heroConfig) {
    if (!heroConfig || !heroConfig.heroes) return;
    const key = String(categoryKey).split(',').map(s => s.trim()).filter(Boolean).join(',');
    const cfg = heroConfig.heroes[key];
    if (!cfg || !Array.isArray(cfg.images) || !cfg.images.length) return;

    const mediaWrap = document.querySelector('.category-cover-media');
    if (!mediaWrap) return;

    const prefix = '../../';
    const validImages = cfg.images.filter(img => img && img.src);
    if (!validImages.length) return;

    const scrim = mediaWrap.querySelector('.category-cover-scrim');
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDynamic = cfg.mode === 'dynamic' && validImages.length > 1 && !prefersReducedMotion;

    if (!isDynamic) {
      // Mode A — Static Hero (single selected image)
      const first = validImages[0];
      const existingImg = mediaWrap.querySelector('.category-cover-img');
      if (existingImg) {
        existingImg.src = prefix + first.src;
        if (first.alt) existingImg.alt = first.alt;
        existingImg.style.objectPosition = first.objectPosition || 'center 28%';
      }
      return;
    }

    // Mode B — Dynamic Hero Slideshow (3000ms interval, 600ms crossfade, next-image preload)
    const intervalMs = Math.max(1500, Number(cfg.intervalMs) || Number(heroConfig.intervalMs) || 3000);
    mediaWrap.querySelectorAll('.category-cover-img, .category-cover-slide').forEach(el => el.remove());

    const slides = validImages.map((entry, idx) => {
      const slide = document.createElement('div');
      slide.className = 'category-cover-slide' + (idx === 0 ? ' is-active' : '');
      slide.dataset.index = String(idx);

      const img = document.createElement('img');
      img.className = 'category-cover-img';
      img.src = prefix + entry.src;
      img.alt = entry.alt || 'Miracle Weddings Photography';
      img.style.objectPosition = entry.objectPosition || 'center 28%';
      img.loading = idx <= 1 ? 'eager' : 'lazy';
      if (idx === 0) img.setAttribute('fetchpriority', 'high');
      slide.appendChild(img);

      if (scrim) {
        mediaWrap.insertBefore(slide, scrim);
      } else {
        mediaWrap.appendChild(slide);
      }
      return slide;
    });

    let currentIdx = 0;
    const preloadAt = (idx) => {
      const target = validImages[(idx + validImages.length) % validImages.length];
      if (!target) return;
      const pre = new Image();
      pre.src = prefix + target.src;
    };
    preloadAt(1);

    const showSlide = (nextIdx) => {
      currentIdx = (nextIdx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === currentIdx));
      preloadAt(currentIdx + 1);
    };

    let timer = setInterval(() => showSlide(currentIdx + 1), intervalMs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearInterval(timer);
        timer = null;
      } else if (!timer) {
        timer = setInterval(() => showSlide(currentIdx + 1), intervalMs);
      }
    });

    window.MiraclePortfolioHero = {
      mode: 'dynamic',
      count: () => slides.length,
      current: () => currentIdx,
      intervalMs,
      goTo: showSlide,
    };
  }

  // Load centralized static JSON config on HTTP/GitHub Pages; fall back to
  // window.COLLECTION_ORDER (js/collection-order.js) on file:/// or network error.
  function loadProductionOrder(jsonUrl) {
    const fallbackOrder = (window.COLLECTION_ORDER && window.COLLECTION_ORDER.order)
      ? window.COLLECTION_ORDER.order
      : null;

    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') {
      return Promise.resolve(fallbackOrder);
    }

    return window.fetch(jsonUrl, { cache: 'no-cache' })
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(data => {
        if (data && data.order && typeof data.order === 'object') {
          return data.order;
        }
        return fallbackOrder;
      })
      .catch(() => fallbackOrder);
  }

  function applyCollectionOrder(photoSets, categoryKey, orderMap) {
    if (!orderMap || !Array.isArray(orderMap[categoryKey]) || !orderMap[categoryKey].length) {
      return photoSets;
    }
    const desired = orderMap[categoryKey];
    const byKey = new Map();
    photoSets.forEach(s => byKey.set(s.key, s));

    const ordered = [];
    const seen = new Set();
    desired.forEach(key => {
      const normalized = String(key);
      if (byKey.has(normalized) && !seen.has(normalized)) {
        ordered.push(byKey.get(normalized));
        seen.add(normalized);
      }
    });
    // Always append any omitted or newly added collections so zero photos are lost
    photoSets.forEach(s => {
      if (!seen.has(s.key)) {
        ordered.push(s);
        seen.add(s.key);
      }
    });
    return ordered;
  }

  // -------------------------------------------------------------
  // 1. DEDICATED CATEGORY PAGE ENGINE (SEQUENTIAL PHOTO SETS)
  // -------------------------------------------------------------
  function initCategoryPage(slug, M, orderMap) {
    const wrapper = document.getElementById('category-gallery-grid');
    if (!wrapper) return;

    const slugs = String(slug).split(',').map(s => s.trim()).filter(Boolean);
    const categoryKey = slugs.join(',');
    let rawSets = [];

    slugs.forEach(sSlug => {
      const sPhotosList = (M.photos && M.photos[sSlug]) ? M.photos[sSlug] : [];
      if (!sPhotosList.length) return;

      // Group photos into sequential sets based on M.sets or p.setIndex
      const setsMeta = (M.sets && M.sets[sSlug]) ? M.sets[sSlug] : null;
      if (setsMeta && setsMeta.length) {
        setsMeta.forEach(s => {
          const sIdx = Number(s.setIndex);
          const sPhotos = sPhotosList.filter(p => Number(p.setIndex) === sIdx);
          if (sPhotos.length) {
            rawSets.push({
              key: `${sSlug}:${sIdx}`,
              originSlug: sSlug,
              originSetIndex: sIdx,
              photos: sPhotos
            });
          }
        });
      } else {
        // Fallback grouping by setIndex if setsMeta is absent
        const setMap = new Map();
        sPhotosList.forEach(p => {
          const sIdx = Number(p.setIndex || 1);
          if (!setMap.has(sIdx)) setMap.set(sIdx, []);
          setMap.get(sIdx).push(p);
        });
        setMap.forEach((sPhotos, sIdx) => {
          rawSets.push({
            key: `${sSlug}:${sIdx}`,
            originSlug: sSlug,
            originSetIndex: sIdx,
            photos: sPhotos
          });
        });
      }
    });

    if (!rawSets.length) {
      wrapper.innerHTML = '<p class="lead-text" style="color: var(--color-text-muted); text-align:center; padding: 3rem 0;">No photographs found in this collection.</p>';
      return;
    }

    // Apply centralized collection-level display order while keeping each set's internal photo order intact
    const orderedSets = applyCollectionOrder(rawSets, categoryKey, orderMap);

    // Rebuild flattened photos list STRICTLY AFTER sorting sets so lightbox Next/Prev matches display order
    let photos = [];
    const photoSets = orderedSets.map((setObj, idx) => {
      const startGlobalIdx = photos.length;
      setObj.photos.forEach(p => photos.push(p));
      return {
        setIndex: idx + 1,
        key: setObj.key,
        originSlug: setObj.originSlug,
        originSetIndex: setObj.originSetIndex,
        startGlobalIdx: startGlobalIdx,
        photos: setObj.photos
      };
    });

    const prefix = '../../';
    const lightbox = new MiracleLightbox(photos, prefix);

    // Set-based rendering:
    // Categories with <= 8 sets (like portraits, baby-shower, etc.) render completely.
    // Massive collections (like pre-wedding with 25 sets) render in chunks of 4 sets.
    const SETS_PER_CHUNK = photoSets.length <= 8 ? photoSets.length : 4;
    let displayedSetsCount = 0;

    wrapper.className = 'photo-sets-wrapper';
    wrapper.innerHTML = '';

    function renderNextSets() {
      const nextSets = photoSets.slice(displayedSetsCount, displayedSetsCount + SETS_PER_CHUNK);
      const frag = document.createDocumentFragment();

      nextSets.forEach((setObj, setOffset) => {
        const isFirstInTotal = (displayedSetsCount + setOffset) === 0;

        // Subtle visual separation between sets (no text, no headings)
        if (!isFirstInTotal) {
          const divider = document.createElement('div');
          divider.className = 'photo-set-divider reveal-fade-up';
          divider.setAttribute('aria-hidden', 'true');
          divider.innerHTML = '<div class="photo-set-divider-line"></div>';
          frag.appendChild(divider);
        }

        // Photo set container
        const setContainer = document.createElement('div');
        setContainer.className = 'photo-set-container';
        setContainer.setAttribute('data-set-index', setObj.setIndex);
        setContainer.setAttribute('data-origin-set', setObj.key);

        // Continuous column-based grid for this set (zero blank row spaces)
        const setGrid = document.createElement('div');
        setGrid.className = 'photo-set-grid';

        // Render every photo in this set sequentially
        setObj.photos.forEach((item, idxInSet) => {
          // Exact global index in the reordered photos array for seamless lightbox navigation
          const globalIdx = setObj.startGlobalIdx + idxInSet;

          const card = document.createElement('div');
          card.className = 'category-gallery-item reveal-fade-up';
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', '0');
          card.setAttribute('aria-label', `View photograph in full screen`);

          const img = document.createElement('img');
          img.className = 'category-gallery-img';
          img.src = prefix + item.thumb;
          img.alt = item.alt || `${slug} photograph by Miracle Weddings Photography`;
          img.loading = globalIdx < 6 ? 'eager' : 'lazy';
          if (item.width) img.width = item.width;
          if (item.height) img.height = item.height;
          if (item.objectPosition) {
            img.style.objectPosition = item.objectPosition;
          }

          const overlay = document.createElement('div');
          overlay.className = 'category-gallery-overlay';
          overlay.setAttribute('aria-hidden', 'true');
          overlay.innerHTML = `
            <div class="category-zoom-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 3 21 3 21 9"></polyline>
                <polyline points="9 21 3 21 3 15"></polyline>
                <line x1="21" y1="3" x2="14" y2="10"></line>
                <line x1="3" y1="21" x2="10" y2="14"></line>
              </svg>
            </div>
          `;

          card.appendChild(img);
          card.appendChild(overlay);

          // Lightbox trigger
          const targetIndex = globalIdx >= 0 ? globalIdx : 0;
          card.addEventListener('click', () => lightbox.open(targetIndex));
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              lightbox.open(targetIndex);
            }
          });

          setGrid.appendChild(card);
        });

        setContainer.appendChild(setGrid);
        frag.appendChild(setContainer);
      });

      wrapper.appendChild(frag);
      displayedSetsCount += nextSets.length;

      // Manage Load More button if sets remain
      let loadMoreBtn = document.getElementById('category-load-more');
      let loadMoreWrap = document.getElementById('category-load-more-wrap');

      if (displayedSetsCount < photoSets.length) {
        const remainingSets = photoSets.length - displayedSetsCount;
        if (!loadMoreWrap) {
          loadMoreWrap = document.createElement('div');
          loadMoreWrap.id = 'category-load-more-wrap';
          loadMoreWrap.style.cssText = 'text-align: center; margin-top: 3.5rem; width: 100%;';
          loadMoreBtn = document.createElement('button');
          loadMoreBtn.id = 'category-load-more';
          loadMoreBtn.type = 'button';
          loadMoreBtn.className = 'btn btn-outline-gold';
          loadMoreBtn.style.cssText = 'padding: 0.85rem 2.5rem; letter-spacing: 0.15em; text-transform: uppercase; font-size: 0.78rem;';
          loadMoreBtn.textContent = `Load Next Collections (${remainingSets} sets remaining)`;
          loadMoreBtn.addEventListener('click', renderNextSets);
          loadMoreWrap.appendChild(loadMoreBtn);
          wrapper.parentNode.appendChild(loadMoreWrap);
        } else {
          loadMoreBtn.textContent = `Load Next Collections (${remainingSets} sets remaining)`;
          loadMoreWrap.style.display = 'block';
        }
      } else if (loadMoreWrap) {
        loadMoreWrap.style.display = 'none';
      }

      // Scroll reveal trigger
      if (window.miracleApp && typeof window.miracleApp.refreshObserver === 'function') {
        window.miracleApp.refreshObserver();
      } else {
        document.querySelectorAll('.reveal-fade-up:not(.revealed)').forEach(el => el.classList.add('revealed'));
      }
    }

    renderNextSets();
  }

  // -------------------------------------------------------------
  // 2. ACCESSIBLE LUXURY LIGHTBOX COMPONENT
  // -------------------------------------------------------------
  class MiracleLightbox {
    constructor(photos, prefix) {
      this.photos = photos || [];
      this.prefix = prefix || '';
      this.currentIndex = 0;

      this.modal = document.getElementById('lightbox-modal');
      this.img = document.getElementById('lightbox-img');
      this.counter = document.getElementById('lightbox-counter');
      this.captionTitle = document.getElementById('lightbox-caption-title');
      this.captionDesc = document.getElementById('lightbox-caption-desc');
      this.closeBtn = document.getElementById('lightbox-close-btn');
      this.prevBtn = document.getElementById('lightbox-prev-btn');
      this.nextBtn = document.getElementById('lightbox-next-btn');

      this.bindEvents();
    }

    updatePhotos(newPhotos) {
      this.photos = newPhotos || [];
    }

    bindEvents() {
      if (!this.modal) return;

      if (this.closeBtn) {
        this.closeBtn.addEventListener('click', () => this.close());
      }

      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.prev();
        });
      }

      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.next();
        });
      }

      // Close on backdrop click
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal || e.target.classList.contains('lightbox-body') || e.target.classList.contains('lightbox-img-wrapper')) {
          this.close();
        }
      });

      // Keyboard support
      document.addEventListener('keydown', (e) => {
        if (!this.modal.classList.contains('active')) return;
        if (e.key === 'Escape') this.close();
        if (e.key === 'ArrowRight') this.next();
        if (e.key === 'ArrowLeft') this.prev();
      });

      // Touch swipe support
      let touchStartX = 0;
      this.modal.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });

      this.modal.addEventListener('touchend', (e) => {
        const touchEndX = e.changedTouches[0].screenX;
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 45) {
          if (diff > 0) this.next();
          else this.prev();
        }
      }, { passive: true });
    }

    open(index) {
      if (!this.modal || !this.photos.length) return;
      this.currentIndex = Math.max(0, Math.min(index, this.photos.length - 1));
      this.updateView();
      this.modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    close() {
      if (!this.modal) return;
      this.modal.classList.remove('active');
      document.body.style.overflow = '';
    }

    next() {
      if (this.photos.length <= 1) return;
      this.currentIndex = (this.currentIndex + 1) % this.photos.length;
      this.updateView();
    }

    prev() {
      if (this.photos.length <= 1) return;
      this.currentIndex = (this.currentIndex - 1 + this.photos.length) % this.photos.length;
      this.updateView();
    }

    updateView() {
      const item = this.photos[this.currentIndex];
      if (!item) return;

      if (this.img) {
        this.img.style.opacity = '0';
        this.img.onload = () => {
          this.img.style.opacity = '1';
        };
        const fullSrc = item.full ? (this.prefix + item.full) : (this.prefix + item.thumb);
        this.img.src = fullSrc;
        this.img.alt = item.alt || 'Photography by Miracle Weddings';
        if (this.img.complete) {
          this.img.style.opacity = '1';
        }
      }

      if (this.counter) {
        this.counter.textContent = `${this.currentIndex + 1} / ${this.photos.length}`;
      }

      if (this.captionTitle) {
        const labelMap = {
          'pre-wedding': 'Pre & Post Wedding',
          'hindu-wedding': 'Hindu Wedding',
          'brahmin-wedding': 'Brahmin Wedding',
          'christian-wedding': 'Christian Wedding',
          'engagement': 'Engagement',
          'muslim-wedding': 'Muslim Wedding',
          'portraits': 'Portraits',
          'reception': 'Reception',
          'baby-shower': 'Baby Shower',
          'outdoor-maternity': 'Outdoor Maternity'
        };
        this.captionTitle.textContent = item.categoryName || labelMap[item.category] || (item.category ? item.category.toUpperCase().replace(/-/g, ' ') : 'Miracle Weddings');
      }

      if (this.captionDesc) {
        this.captionDesc.textContent = 'Miracle Weddings Photography & Films Chennai';
      }

      // Preload next and prev full images
      [-1, 1].forEach(offset => {
        const targetIdx = (this.currentIndex + offset + this.photos.length) % this.photos.length;
        const targetItem = this.photos[targetIdx];
        if (targetItem && targetItem.full) {
          const pre = new Image();
          pre.src = this.prefix + targetItem.full;
        }
      });
    }
  }

  // Expose lightbox globally if needed
  window.MiracleLightbox = MiracleLightbox;
})();
