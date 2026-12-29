/**
 * Photo Gallery - Vanilla JS without FolderFrame dependency
 * Works with photos.json manifest
 */

class PhotoGallery {
  constructor() {
    this.photos = [];
    this.allPhotos = [];
    this.currentIndex = 0;
    this.isViewerOpen = false;
    this.clickTimeout = null;
    this.interfaceHidden = false;
    this.likes = this.loadLikes();
    this.favoritesOnly = false;
    this.zoomScale = 1;
    this.zoomX = 0;
    this.zoomY = 0;
    this._pinch = null;
  }

  loadLikes() {
    try {
      const raw = localStorage.getItem('seu4natalie_likes');
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  saveLikes() {
    try {
      localStorage.setItem('seu4natalie_likes', JSON.stringify([...this.likes]));
    } catch {}
  }

  isLiked(photo) {
    return this.likes.has(photo);
  }

  toggleLike(photo) {
    if (!photo) return;
    if (this.likes.has(photo)) this.likes.delete(photo);
    else this.likes.add(photo);
    this.saveLikes();
    if (this.favoritesOnly) {
      // keep position sensible
      const idx = this.photos.indexOf(photo);
      this.applyFilter(true);
      if (this.isViewerOpen && this.photos.length > 0) {
        this.currentIndex = Math.min(idx, this.photos.length - 1);
        this.loadPhoto();
        this.highlightFilmstrip(this.currentIndex);
      }
    } else {
      this.updateLikeUI();
    }
  }

  getLikedPhotos() {
    return this.photos.filter(p => this.likes.has(p));
  }

  resetLikes() {
    if (!confirm('Clear all likes?')) return;
    this.likes.clear();
    this.saveLikes();
    if (this.favoritesOnly) {
      this.favoritesOnly = false;
      this.currentIndex = 0;
      this.applyFilter(true);
    } else {
      this.updateLikeUI();
    }
  }

  updateLikeUI() {
    const photo = this.photos[this.currentIndex];
    const liked = photo ? this.isLiked(photo) : false;
    const btn = document.getElementById('btn-like');
    if (btn) btn.classList.toggle('liked', liked);
    const count = this.likes.size;
    const countEl = document.getElementById('like-count');
    const countGridEl = document.getElementById('like-count-grid');
    if (countEl) {
      countEl.textContent = count > 0 ? String(count) : '';
      countEl.style.display = count > 0 ? '' : 'none';
    }
    if (countGridEl) {
      countGridEl.textContent = count > 0 ? String(count) : '';
      countGridEl.style.display = count > 0 ? '' : 'none';
    }
    const saveLikedGridBtn = document.getElementById('btn-save-liked-grid');
    if (saveLikedGridBtn) {
      saveLikedGridBtn.classList.toggle('has-likes', count > 0);
      saveLikedGridBtn.classList.toggle('has-clear', count > 0);
    }
    const gridHeart = document.querySelector('#btn-save-liked-grid .heart-shape');
    if (gridHeart) gridHeart.setAttribute('fill', count > 0 ? 'url(#heartGradGrid)' : 'rgba(255,255,255,0.8)');
    const resetBtn = document.getElementById('btn-reset-likes');
    if (resetBtn) resetBtn.style.display = count > 0 ? '' : 'none';
    this.syncGridLikeBadges();
  }

  spawnLikeParticles() {
    const container = document.getElementById('like-particles');
    if (!container) return;
    container.innerHTML = '';
    const colors = ['#ffd54a', '#ff8a3d', '#ff3d6e', '#c44dff', '#ffb347'];
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('span');
      p.className = 'like-particle';
      const angle = (Math.PI * 2 * i) / 12;
      const dist = 18 + Math.random() * 14;
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${Math.random() * 40}ms`;
      container.appendChild(p);
    }
    setTimeout(() => { container.innerHTML = ''; }, 800);
  }

  async saveLiked() {
    const liked = this.getLikedPhotos();
    if (!liked.length) {
      alert('No liked photos');
      return;
    }
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isTouchMobile = isIOS || (navigator.maxTouchPoints > 0 && /Android/i.test(navigator.userAgent));

    // iOS/mobile browsers often block multiple programmatic downloads.
    // Use sequential downloads there; on desktop keep batches of 10.
    if (isTouchMobile) {
      for (const photo of liked) {
        const a = document.createElement('a');
        a.href = `photos/${photo}`;
        a.download = photo;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        await new Promise(r => setTimeout(r, 350));
      }
      return;
    }

    // Desktop: start downloads in batches of 10 at once
    for (let i = 0; i < liked.length; i += 10) {
      const batch = liked.slice(i, i + 10);
      batch.forEach((photo) => {
        const a = document.createElement('a');
        a.href = `photos/${photo}`;
        a.download = photo;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
      if (i + 10 < liked.length) {
        await new Promise(r => setTimeout(r, 800));
      }
    }
  }

  async init() {
    await this.loadPhotos();
    if (this.photos.length === 0) {
      console.error('No photos loaded!');
      return;
    }
    this.renderGrid();
    this.renderFilmstrip();
    this.setupEvents();
    this.updateCount();
    this.updateLikeUI();
    this.handleRouteFromHash(true);
    window.addEventListener('popstate', () => this.handleRouteFromHash(false));
  }

  handleRouteFromHash(initial = false) {
    const m = location.hash.match(/^#photo=(.+)$/);
    if (m) {
      const name = decodeURIComponent(m[1]);
      let idx = this.photos.indexOf(name);
      if (idx === -1 && this.favoritesOnly) {
        // photo might be outside favorites filter; switch to all
        this.favoritesOnly = false;
        this.applyFilter(true);
        idx = this.photos.indexOf(name);
      }
      if (idx >= 0) {
        if (this.isViewerOpen && this.currentIndex === idx) return;
        if (initial) {
          // Ensure back button returns to gallery, not previous site
          history.replaceState({ gallery: true }, '', location.pathname + location.search + '#gallery');
          this.openViewer(idx, true); // pushes photo state
        } else {
          this.openViewer(idx, false);
        }
      }
      return;
    }
    // gallery route
    if (this.isViewerOpen) {
      this.closeViewer(true);
    } else if (initial) {
      // ensure canonical gallery state
      history.replaceState({ gallery: true }, '', location.pathname + location.search + '#gallery');
    }
  }

  async loadPhotos() {
    try {
      const response = await fetch('photos.json?t=' + Date.now());
      const data = await response.json();
      this.allPhotos = data.media_files ? data.media_files.map(f => f.name) : [];
      this.applyFilter(false);
      if (this.allPhotos.length === 0) {
        console.log('No photos in manifest, will need to add them');
      }
    } catch (e) {
      console.error('Failed to load photos.json:', e);
      this.allPhotos = [];
      this.photos = [];
    }
  }

  applyFilter(render = true) {
    this.photos = this.favoritesOnly ? this.allPhotos.filter(p => this.likes.has(p)) : [...this.allPhotos];
    if (render) {
      this.renderGrid();
      this.renderFilmstrip();
      this.updateCount();
      this.updateLikeUI();
      const favBtn = document.getElementById('btn-like-count-grid');
      if (favBtn) {
        favBtn.classList.toggle('active', this.favoritesOnly);
        favBtn.title = this.favoritesOnly ? 'Show all photos' : 'Show liked photos';
      }
      if (this.isViewerOpen) {
        if (this.photos.length === 0) {
          this.closeViewer();
        } else {
          if (this.currentIndex >= this.photos.length) this.currentIndex = this.photos.length - 1;
          this.loadPhoto();
          this.highlightFilmstrip(this.currentIndex);
        }
      }
    }
  }

  toggleFavoritesView() {
    if (!this.favoritesOnly && this.getLikedPhotos().length === 0) {
      // nothing to show, but still allow entering? better show message
      alert('No liked photos');
      return;
    }
    this.favoritesOnly = !this.favoritesOnly;
    this.currentIndex = 0;
    this.applyFilter(true);
  }

  renderGrid() {
    const container = document.getElementById('thumbnail-grid');
    if (!container) return;
    
    container.innerHTML = '';
    this.photos.forEach((photo, index) => {
      const item = document.createElement('div');
      item.className = 'grid-item';
      item.dataset.index = index;
      item.innerHTML = `
        <img src="thumbnails/${photo}.webp" 
             alt="${photo}" 
             loading="lazy"
             onerror="this.src='thumbnails/${photo}.jpg'">
        <span class="grid-like-badge ${this.isLiked(photo) ? 'visible' : ''}" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path fill="url(#heartGradGrid)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        </span>
      `;
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openViewer(index);
      });
      container.appendChild(item);
    });
  }

  syncGridLikeBadges() {
    document.querySelectorAll('.grid-item').forEach((item) => {
      const idx = Number(item.dataset.index);
      const photo = this.photos[idx];
      const badge = item.querySelector('.grid-like-badge');
      if (badge) badge.classList.toggle('visible', !!photo && this.isLiked(photo));
    });
  }

  renderFilmstrip() {
    const picker = document.getElementById('ios-picker');
    if (!picker) return;
    
    picker.innerHTML = '';
    this.photos.forEach((photo, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ios-picker-item';
      btn.dataset.index = index;
      const img = document.createElement('img');
      img.src = `thumbnails/${photo}.webp`;
      img.alt = photo;
      img.draggable = false;
      btn.appendChild(img);
      picker.appendChild(btn);
    });

    // Allow first/last item to center
    requestAnimationFrame(() => {
      const itemW = picker.querySelector('.ios-picker-item')?.getBoundingClientRect().width || 36;
      const pad = Math.max(0, (picker.clientWidth / 2) - (itemW / 2));
      picker.style.paddingLeft = pad + 'px';
      picker.style.paddingRight = pad + 'px';
    });
  }

  updateCount() {
    const countEl = document.getElementById('grid-count');
    if (countEl) countEl.textContent = `${this.photos.length} photos`;
  }

  openViewer(index, pushState = true) {
    if (index < 0 || index >= this.photos.length) return;
    
    this.currentIndex = index;
    this.isViewerOpen = true;
    
    // Show viewer over gallery (keep grid visible behind for swipe-down reveal)
    const viewport = document.getElementById('media-viewport');
    const picker = document.getElementById('ios-picker');
    
    // keep grid visible behind viewer
    if (viewport) {
      viewport.classList.remove('hidden');
      viewport.classList.add('active');
      viewport.style.background = 'rgba(0, 0, 0, 0.95)';
    }
    document.body.style.overflow = 'hidden';
    if (picker) {
      picker.classList.add('visible');
      picker.classList.remove('hidden');
    }
    
    this.loadPhoto();
    this.highlightFilmstrip(index);

    if (pushState) {
      const photo = this.photos[this.currentIndex];
      history.pushState({ photo }, '', '#photo=' + encodeURIComponent(photo));
    }
  }

  photoSrc(index) {
    if (index < 0 || index >= this.photos.length) return '';
    return `photos/${this.photos[index]}`;
  }

  thumbSrc(index) {
    if (index < 0 || index >= this.photos.length) return '';
    return `thumbnails/${this.photos[index]}.webp`;
  }

  setSlideImage(imgEl, index) {
    if (!imgEl) return;
    if (index < 0 || index >= this.photos.length) {
      imgEl.removeAttribute('src');
      imgEl.style.display = 'none';
      return;
    }
    const src = this.photoSrc(index);
    imgEl.style.display = 'block';
    imgEl.style.opacity = '';
    imgEl.style.transform = '';
    imgEl.style.transition = '';
    // show thumb first if not already this src
    if (imgEl.dataset.index !== String(index)) {
      imgEl.src = this.thumbSrc(index);
      imgEl.dataset.index = String(index);
      const full = new Image();
      full.onload = () => {
        if (imgEl.dataset.index === String(index)) imgEl.src = src;
      };
      full.src = src;
    }
  }

  resetZoom() {
    this.zoomScale = 1;
    this.zoomX = 0;
    this.zoomY = 0;
    this._pinch = null;
    const img = document.getElementById('gallery-image');
    if (img) {
      img.style.transform = '';
      img.style.transition = '';
      img.style.transformOrigin = 'center center';
    }
  }

  applyZoom() {
    const img = document.getElementById('gallery-image');
    if (!img) return;
    img.style.transition = 'none';
    img.style.transformOrigin = 'center center';
    img.style.transform = `translate(${this.zoomX}px, ${this.zoomY}px) scale(${this.zoomScale})`;
  }

  loadPhoto() {
    const photo = this.photos[this.currentIndex];
    if (!photo) return;
    this.resetZoom();

    const img = document.getElementById('gallery-image');
    const prev = document.getElementById('img-prev');
    const next = document.getElementById('img-next');
    const mediaTitle = document.getElementById('media-title');
    const track = document.getElementById('media-track');

    if (track) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(-33.3333%)';
    }

    this.setSlideImage(img, this.currentIndex);
    this.setSlideImage(prev, this.currentIndex - 1);
    this.setSlideImage(next, this.currentIndex + 1);

    if (mediaTitle) mediaTitle.textContent = photo;
    this.updateLikeUI();

    // Preload further neighbors
    this.preload(this.currentIndex - 2);
    this.preload(this.currentIndex + 2);


  }

  preload(index) {
    if (index < 0 || index >= this.photos.length) return;
    const img = new Image();
    img.src = this.photoSrc(index);
  }

  navigate(dir) {
    const newIndex = this.currentIndex + dir;
    if (newIndex >= 0 && newIndex < this.photos.length) {
      this.currentIndex = newIndex;
      const track = document.getElementById('media-track');
      if (track) {
        track.style.transition = 'none';
        track.style.transform = 'translateX(-33.3333%)';
      }
      this.loadPhoto();
      this.highlightFilmstrip(newIndex);
      if (this.isViewerOpen) {
        const photo = this.photos[this.currentIndex];
        if (photo) history.replaceState({ photo }, '', '#photo=' + encodeURIComponent(photo));
      }
    }
  }

  highlightFilmstrip(index, smooth = true) {
    const items = document.querySelectorAll('.ios-picker-item');
    items.forEach((item, i) => {
      const dist = Math.abs(i - index);
      item.classList.toggle('active', dist === 0);
      item.classList.toggle('near', dist === 1);
      item.classList.toggle('far-near', dist === 2);
    });
    
    // Center active item in filmstrip (first/last also centered with side padding)
    const picker = document.getElementById('ios-picker');
    const activeItem = picker.querySelector('.ios-picker-item.active');
    if (activeItem && picker) {
      const itemW = activeItem.offsetWidth || 36;
      const pad = Math.max(0, (picker.clientWidth / 2) - (itemW / 2));
      picker.style.paddingLeft = pad + 'px';
      picker.style.paddingRight = pad + 'px';
      const target = activeItem.offsetLeft - (picker.clientWidth / 2) + (itemW / 2);
      const maxLeft = Math.max(0, picker.scrollWidth - picker.clientWidth);
      const left = Math.min(maxLeft, Math.max(0, target));
      if (smooth) {
        try { picker.scrollTo({ left, behavior: 'smooth' }); }
        catch { picker.scrollLeft = left; }
      } else {
        picker.scrollLeft = left;
      }
    }
  }

  closeViewer(fromPopstate = false) {
    if (!this.isViewerOpen) return;
    this.isViewerOpen = false;
    
    const viewport = document.getElementById('media-viewport');
    const picker = document.getElementById('ios-picker');
    
    if (viewport) {
      // Fade viewport out to reveal gallery behind
      viewport.style.transition = 'background 0.2s ease';
      viewport.style.background = 'rgba(0, 0, 0, 0)';
      viewport.classList.add('closing');
      viewport.classList.remove('active');
      
      setTimeout(() => {
        viewport.classList.add('hidden');
        viewport.classList.remove('closing');
        viewport.style.transition = '';
        viewport.style.background = 'rgba(0, 0, 0, 0.95)';
      }, 200);
    }
    if (picker) picker.classList.remove('visible');
    
    const img = document.getElementById('gallery-image');
    if (img) { img.style.display = 'none'; img.style.transform = ''; img.style.opacity = ''; img.style.transition = ''; }
    const prev = document.getElementById('photo-preview-under');
    if (prev) prev.style.display = 'none';
    document.body.style.overflow = '';

    // If closed by UI (not browser back), go back so Android back stack stays natural
    if (!fromPopstate && location.hash.startsWith('#photo=')) {
      history.back();
    }
  }

  setupEvents() {
    const viewport = document.getElementById('media-viewport');
    const galleryImage = document.getElementById('gallery-image');
    const track = document.getElementById('media-track');
    if (!viewport) return;

    // Touch events for swipe navigation with animation
    let startX = 0, startY = 0, startTime = 0;
    let isSwiping = false;
    let isAnimating = false;
    let lockedAxis = null; // 'x' | 'y' | null

    const baseTransform = () => 'translateX(-33.3333%)';

    const resetTrack = () => {
      if (!track) return;
      track.style.transition = 'none';
      track.style.transform = baseTransform();
    };

    const getTouchDist = (t) => {
      const dx = t[0].clientX - t[1].clientX;
      const dy = t[0].clientY - t[1].clientY;
      return Math.hypot(dx, dy);
    };
    const getTouchMid = (t) => ({
      x: (t[0].clientX + t[1].clientX) / 2,
      y: (t[0].clientY + t[1].clientY) / 2,
    });

    // Trackpad pinch (wheel with ctrlKey) + mouse wheel zoom
    viewport.addEventListener('wheel', (e) => {
      if (!this.isViewerOpen) return;
      if (!e.ctrlKey) return; // pinch gesture on trackpad
      e.preventDefault();
      const delta = -e.deltaY;
      const factor = Math.exp(delta * 0.01);
      const newScale = Math.min(6, Math.max(1, this.zoomScale * factor));
      // zoom toward pointer
      const rect = (document.getElementById('gallery-image') || viewport).getBoundingClientRect();
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);
      const ratio = newScale / this.zoomScale;
      this.zoomX = this.zoomX * ratio + cx * (1 - ratio);
      this.zoomY = this.zoomY * ratio + cy * (1 - ratio);
      this.zoomScale = newScale;
      if (this.zoomScale <= 1.01) { this.zoomScale = 1; this.zoomX = 0; this.zoomY = 0; }
      this.applyZoom();
    }, { passive: false });

    viewport.addEventListener('touchstart', (e) => {
      if (!e.touches.length || isAnimating) return;
      if (e.target.closest('#ios-picker, #overlay-header, .nav-arrow, button, a')) return;
      if (e.touches.length === 2) {
        this._pinch = {
          dist: getTouchDist(e.touches),
          scale: this.zoomScale,
          x: this.zoomX,
          y: this.zoomY,
          mid: getTouchMid(e.touches)
        };
        isSwiping = false;
        lockedAxis = null;
        return;
      }
      if (this.zoomScale > 1) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startTime = Date.now();
        isSwiping = true;
        lockedAxis = 'pan';
        this._panStartX = this.zoomX;
        this._panStartY = this.zoomY;
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = Date.now();
      isSwiping = true;
      lockedAxis = null;
    });

    viewport.addEventListener('touchmove', (e) => {
      if (!e.touches.length || isAnimating) return;
      // Pinch zoom
      if (e.touches.length === 2 && this._pinch) {
        e.preventDefault();
        const dist = getTouchDist(e.touches);
        const mid = getTouchMid(e.touches);
        const ratio = dist / (this._pinch.dist || dist);
        this.zoomScale = Math.min(6, Math.max(1, this._pinch.scale * ratio));
        this.zoomX = this._pinch.x + (mid.x - this._pinch.mid.x);
        this.zoomY = this._pinch.y + (mid.y - this._pinch.mid.y);
        if (this.zoomScale <= 1.01) { this.zoomScale = 1; this.zoomX = 0; this.zoomY = 0; }
        this.applyZoom();
        return;
      }

      // When zoomed in, pan image with one finger
      if (this.zoomScale > 1 && isSwiping) {
        e.preventDefault();
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;
        this.zoomX = (this._panStartX || 0) + dx;
        this.zoomY = (this._panStartY || 0) + dy;
        this.applyZoom();
        return;
      }

      if (!isSwiping) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (!lockedAxis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }

      if (lockedAxis === 'x') {
        e.preventDefault();
        if (!track) return;
        // resistance at edges
        let offset = dx;
        const atStart = this.currentIndex === 0 && dx > 0;
        const atEnd = this.currentIndex === this.photos.length - 1 && dx < 0;
        if (atStart || atEnd) offset = dx * 0.35;
        track.style.transition = 'none';
        track.style.transform = `translateX(calc(-33.3333% + ${offset}px))`;
      } else if (lockedAxis === 'y' && dy > 0) {
        e.preventDefault();
        const p = Math.min(1, dy / 300);
        if (galleryImage) {
          galleryImage.style.transition = 'none';
          galleryImage.style.transform = `translateY(${dy}px)`;
          galleryImage.style.opacity = String(Math.max(0, 1 - p));
        }
        viewport.style.background = `rgba(0, 0, 0, ${Math.max(0, 0.95 * (1 - p))})`;
      }
    }, { passive: false });

    viewport.addEventListener('touchend', (e) => {
      if (this._pinch && e.touches.length < 2) {
        this._pinch = null;
        if (this.zoomScale <= 1.01) { this.zoomScale = 1; this.zoomX = 0; this.zoomY = 0; this.applyZoom(); }
      }
      if (!isSwiping || isAnimating) return;
      isSwiping = false;

      const dx = e.changedTouches ? e.changedTouches[0].clientX - startX : 0;
      const dy = e.changedTouches ? e.changedTouches[0].clientY - startY : 0;
      const duration = Date.now() - startTime;
      const axis = lockedAxis;
      lockedAxis = null;
      if (axis === 'pan') return;

      // Vertical swipe down to close
      if (axis === 'y' && dy > 80 && galleryImage) {
        isAnimating = true;
        galleryImage.style.transition = 'transform 0.25s ease, opacity 0.25s ease';
        galleryImage.style.transform = `translateY(${window.innerHeight}px)`;
        galleryImage.style.opacity = '0';
        viewport.style.transition = 'background 0.25s ease';
        viewport.style.background = 'rgba(0, 0, 0, 0)';
        setTimeout(() => {
          this.closeViewer();
          galleryImage.style.transition = '';
          galleryImage.style.transform = '';
          galleryImage.style.opacity = '';
          viewport.style.transition = '';
          viewport.style.background = '';
          resetTrack();
          isAnimating = false;
        }, 250);
        return;
      }

      // Horizontal swipe to navigate
      if (axis === 'x' && track) {
        const threshold = Math.max(50, window.innerWidth * 0.18);
        const fast = duration < 280 && Math.abs(dx) > 30;
        const goNext = dx < 0 && (Math.abs(dx) > threshold || fast) && this.currentIndex < this.photos.length - 1;
        const goPrev = dx > 0 && (Math.abs(dx) > threshold || fast) && this.currentIndex > 0;

        if (goNext || goPrev) {
          isAnimating = true;
          const dir = goNext ? 1 : -1;
          track.style.transition = 'transform 0.28s ease';
          track.style.transform = `translateX(${dir === 1 ? '-66.6666%' : '0%'})`;
          setTimeout(() => {
            this.currentIndex += dir;
            this.loadPhoto();
            this.highlightFilmstrip(this.currentIndex);
            const photo = this.photos[this.currentIndex];
            if (photo) history.replaceState({ photo }, '', '#photo=' + encodeURIComponent(photo));
            resetTrack();
            isAnimating = false;
          }, 280);
          return;
        }

        // snap back
        isAnimating = true;
        track.style.transition = 'transform 0.2s ease';
        track.style.transform = baseTransform();
        setTimeout(() => { isAnimating = false; }, 200);
      }

      // snap back vertical
      if (axis === 'y' && galleryImage) {
        isAnimating = true;
        galleryImage.style.transition = 'transform 0.2s ease, opacity 0.2s ease';
        galleryImage.style.transform = '';
        galleryImage.style.opacity = '';
        viewport.style.background = 'rgba(0, 0, 0, 0.95)';
        setTimeout(() => { isAnimating = false; galleryImage.style.transition = ''; }, 200);
      }
    });

    // Navigation buttons
    const navLeft = document.getElementById('nav-left');
    const navRight = document.getElementById('nav-right');
    if (navLeft) navLeft.addEventListener('click', () => this.navigate(-1));
    if (navRight) navRight.addEventListener('click', () => this.navigate(1));

    // Fullscreen button
    const fullscreenBtn = document.getElementById('btn-fullscreen');
    if (fullscreenBtn) {
      const canFullscreen = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
      if (!canFullscreen) {
        fullscreenBtn.style.display = 'none';
      }
      fullscreenBtn.addEventListener('click', async () => {
        try {
          const doc = document;
          const el = document.documentElement;
          const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
          if (fsEl) {
            if (doc.exitFullscreen) await doc.exitFullscreen();
            else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
            return;
          }
          const req = el.requestFullscreen || el.webkitRequestFullscreen;
          if (req) await req.call(el);
        } catch (e) {
          // iOS Safari may not support fullscreen for non-video elements
          console.warn('Fullscreen not available:', e);
        }
      });
    }

    // Close handlers
    const closeBtn = document.getElementById('btn-close-viewer');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeViewer());

    // Double click on image toggles UI
    if (galleryImage) {
      galleryImage.addEventListener('click', (e) => {
        e.stopPropagation();
        const header = document.getElementById('overlay-header');
        const navLeft = document.getElementById('nav-left');
        const navRight = document.getElementById('nav-right');
        
        if (this.interfaceHidden) {
          // Show UI
          if (header) header.style.display = 'flex';
          if (navLeft) navLeft.style.display = 'block';
          if (navRight) navRight.style.display = 'block';
          this.interfaceHidden = false;
        } else {
          // Hide UI
          if (header) header.style.display = 'none';
          if (navLeft) navLeft.style.display = 'none';
          if (navRight) navRight.style.display = 'none';
          this.interfaceHidden = true;
        }
      });
    }


    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (!this.isViewerOpen) return;
      if (e.key === 'Backspace' || e.key === 'Escape') {
        e.preventDefault();
        this.closeViewer();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.navigate(-1);
        this.highlightFilmstrip(this.currentIndex);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.navigate(1);
        this.highlightFilmstrip(this.currentIndex);
      }
    });

    // Like button
    const likeBtn = document.getElementById('btn-like');
    if (likeBtn) {
      likeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const photo = this.photos[this.currentIndex];
        const wasLiked = this.isLiked(photo);
        this.toggleLike(photo);
        if (!wasLiked) {
          likeBtn.classList.add('just-liked');
          this.spawnLikeParticles();
          setTimeout(() => likeBtn.classList.remove('just-liked'), 350);
        }
      });
    }

    // Save liked photos
    const saveLikedBtn = document.getElementById('btn-save-liked');
    if (saveLikedBtn) {
      saveLikedBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.saveLiked();
      });
    }
    const saveLikedGridBtn = document.getElementById('btn-save-liked-grid');
    if (saveLikedGridBtn) {
      saveLikedGridBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.saveLiked();
      });
    }
    const resetLikesBtn = document.getElementById('btn-reset-likes');
    if (resetLikesBtn) {
      resetLikesBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.resetLikes();
      });
      resetLikesBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          this.resetLikes();
        }
      });
    }
    // (viewer count is shown inside heart button now)

    // Download button
    const downloadBtn = document.getElementById('btn-download');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const photo = this.photos[this.currentIndex];
        if (photo) {
          const url = `photos/${photo}`;
          const a = document.createElement('a');
          a.href = url;
          a.download = photo;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      });
    }

    // Click on backdrop closes
    viewport.addEventListener('click', (e) => {
      if (e.target.id === 'media-viewport') this.closeViewer();
    });

    // Prevent native image drag on desktop
    document.addEventListener('dragstart', (e) => {
      if (e.target && e.target.closest && e.target.closest('#gallery-wrapper')) e.preventDefault();
    });

    // Filmstrip scrub (iOS-style)
    this.setupFilmstripScrub();
    this.setupGlassScrollbar();
  }

  setupGlassScrollbar() {
    const container = document.getElementById('grid-view-container');
    const bar = document.getElementById('glass-scrollbar');
    const thumb = document.getElementById('glass-scrollbar-thumb');
    if (!container || !bar || !thumb) return;

    // Custom scrollbar only for desktop/mouse environments; Android/iOS keep native behavior hidden
    const isTouchMobile = (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent))
      || window.matchMedia('(pointer: coarse)').matches;
    if (isTouchMobile) {
      bar.style.display = 'none';
      return;
    }

    let hideTimer = null;

    const update = () => {
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;
      if (scrollHeight <= clientHeight + 1) {
        bar.classList.remove('visible');
        return;
      }
      const barHeight = bar.clientHeight;
      const thumbHeight = Math.max(36, (clientHeight / scrollHeight) * barHeight);
      const maxThumbTop = barHeight - thumbHeight;
      const maxScroll = scrollHeight - clientHeight;
      const top = maxScroll > 0 ? (container.scrollTop / maxScroll) * maxThumbTop : 0;
      thumb.style.height = thumbHeight + 'px';
      thumb.style.transform = `translateY(${top}px)`;
    };

    const show = () => {
      update();
      bar.classList.add('visible');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => bar.classList.remove('visible'), 900);
    };

    const onMouseMove = (e) => {
      const nearRightEdge = window.innerWidth - e.clientX < 70;
      if (nearRightEdge) {
        show();
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    container.addEventListener('scroll', () => { show(); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  setupFilmstripScrub() {
    const picker = document.getElementById('ios-picker');
    if (!picker) return;

    let scrubbing = false;
    let startX = 0;
    let startIndex = 0;
    let itemWidth = 36;

    const clampIndex = (idx) => Math.max(0, Math.min(this.photos.length - 1, idx));

    const applyIndex = (idx, smooth) => {
      idx = clampIndex(idx);
      if (idx === this.currentIndex) {
        this.highlightFilmstrip(idx, smooth);
        return;
      }
      this.currentIndex = idx;
      this.loadPhoto();
      this.highlightFilmstrip(idx, smooth);
    };

    const beginScrub = (clientX) => {
      scrubbing = true;
      startX = clientX;
      startIndex = this.currentIndex;
      const items = picker.querySelectorAll('.ios-picker-item');
      itemWidth = items[0] ? items[0].getBoundingClientRect().width : 36;
      picker.style.scrollBehavior = 'auto';
    };

    const moveScrub = (clientX) => {
      if (!scrubbing) return;
      const dx = clientX - startX;
      const idx = clampIndex(startIndex - Math.round(dx / itemWidth));
      applyIndex(idx, false);
    };

    const end = () => {
      if (!scrubbing) return;
      scrubbing = false;
      picker.style.scrollBehavior = '';
      this.highlightFilmstrip(this.currentIndex, true);
    };

    // Touch
    picker.addEventListener('touchstart', (e) => {
      if (!e.touches.length) return;
      beginScrub(e.touches[0].clientX);
    }, { passive: true });

    picker.addEventListener('touchmove', (e) => {
      if (!e.touches.length) return;
      moveScrub(e.touches[0].clientX);
    }, { passive: true });

    picker.addEventListener('touchend', end, { passive: true });
    picker.addEventListener('touchcancel', end, { passive: true });

    // Trackpad horizontal two-finger scroll over filmstrip
    let wheelAccum = 0;
    picker.addEventListener('wheel', (e) => {
      if (!this.isViewerOpen) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const items = picker.querySelectorAll('.ios-picker-item');
      const iw = items[0] ? items[0].getBoundingClientRect().width : 36;
      wheelAccum += delta;
      const step = Math.max(8, iw * 0.5);
      while (Math.abs(wheelAccum) >= step) {
        const dir = wheelAccum > 0 ? 1 : -1;
        wheelAccum -= dir * step;
        applyIndex(this.currentIndex + dir, false);
      }
    }, { passive: false });

    // Mouse (desktop)
    picker.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      beginScrub(e.clientX);
    });

    window.addEventListener('mousemove', (e) => {
      if (!scrubbing) return;
      moveScrub(e.clientX);
    });

    window.addEventListener('mouseup', () => {
      end();
    });
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  const gallery = new PhotoGallery();
  gallery.init();
  window.gallery = gallery;
});
