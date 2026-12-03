(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Включение хореографии первого экрана
  requestAnimationFrame(() => {
    document.body.classList.add('is-ready');
  });

  // 2. Шапка и полоса прогресса прокрутки
  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress');
  let ticking = false;

  const updateScrollUI = () => {
    const scrollY = window.scrollY || window.pageYOffset;
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 24);
    }
    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio})`;
    }
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  updateScrollUI();

  // 3. Мобильное меню
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerLinks = document.querySelectorAll('.mobile-drawer-link');

  const setDrawer = (open) => {
    if (!burgerBtn || !mobileDrawer) return;
    burgerBtn.setAttribute('aria-expanded', String(open));
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  };

  if (burgerBtn) {
    burgerBtn.addEventListener('click', () => {
      const isOpen = burgerBtn.getAttribute('aria-expanded') === 'true';
      setDrawer(!isOpen);
    });
  }

  drawerLinks.forEach((link) => {
    link.addEventListener('click', () => setDrawer(false));
  });

  // 4. Плавное появление элементов при прокрутке
  const revealNodes = document.querySelectorAll('.reveal, .reveal-media');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealIO = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });

    revealNodes.forEach((node) => revealIO.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }

  // 5. Мягкий пружинный параллакс коллажа на первом экране (только мышь, без reduced-motion)
  const heroStage = document.querySelector('.hero-stage');
  const parallaxItems = document.querySelectorAll('[data-parallax]');
  if (finePointer && !reducedMotion && heroStage && parallaxItems.length) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    const animateParallax = () => {
      currentX += (targetX - currentX) * 0.09;
      currentY += (targetY - currentY) * 0.09;

      parallaxItems.forEach((el) => {
        const depth = Number(el.dataset.parallax || 12);
        const baseRotate = el.dataset.rotate ? ` rotate(${el.dataset.rotate}deg)` : '';
        el.style.transform = `translate3d(${(currentX * depth).toFixed(2)}px, ${(currentY * depth).toFixed(2)}px, 0)${baseRotate}`;
      });

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = requestAnimationFrame(animateParallax);
      } else {
        rafId = null;
      }
    };

    heroStage.addEventListener('pointermove', (e) => {
      const rect = heroStage.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!rafId) rafId = requestAnimationFrame(animateParallax);
    });

    heroStage.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(animateParallax);
    });
  }

  // 6. Деликатное притяжение для главных кнопок (magnetic buttons)
  if (finePointer && !reducedMotion) {
    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.16;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // 7. Автовоспроизведение Reels только в зоне видимости + управление звуком и паузой
  const autoVideos = document.querySelectorAll('video[data-autoplay-view]');

  if ('IntersectionObserver' in window) {
    const videoIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (entry.isIntersecting && !video.dataset.userPaused) {
          if (!reducedMotion) {
            video.play().catch(() => {});
          }
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.35 });

    autoVideos.forEach((v) => videoIO.observe(v));
  }

  // Кнопки управления на карточках Reels
  document.querySelectorAll('.reel-frame').forEach((frame) => {
    const video = frame.querySelector('video');
    const playBtn = frame.querySelector('[data-action="toggle-play"]');
    const soundBtn = frame.querySelector('[data-action="toggle-sound"]');
    const expandBtn = frame.querySelector('[data-action="expand-video"]');

    if (!video) return;

    const syncPlayIcon = () => {
      if (!playBtn) return;
      const isPaused = video.paused;
      playBtn.setAttribute('aria-label', isPaused ? 'Воспроизвести видео' : 'Поставить на паузу');
      playBtn.innerHTML = isPaused
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13l11-6.5-11-6.5Z"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/></svg>';
    };

    video.addEventListener('play', syncPlayIcon);
    video.addEventListener('pause', syncPlayIcon);
    syncPlayIcon();

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (video.paused) {
          delete video.dataset.userPaused;
          video.play().catch(() => {});
        } else {
          video.dataset.userPaused = 'true';
          video.pause();
        }
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        const willUnmute = video.muted;
        // При включении звука на одном ролике — выключаем на остальных
        if (willUnmute) {
          document.querySelectorAll('.reel-frame video').forEach((other) => {
            if (other !== video) {
              other.muted = true;
              const otherBtn = other.closest('.reel-frame')?.querySelector('[data-action="toggle-sound"]');
              if (otherBtn) {
                otherBtn.classList.remove('is-unmuted');
                otherBtn.querySelector('.sound-label').textContent = 'Звук';
                otherBtn.setAttribute('aria-pressed', 'false');
              }
            }
          });
        }
        video.muted = !willUnmute;
        if (willUnmute && video.paused) {
          delete video.dataset.userPaused;
          video.play().catch(() => {});
        }
        soundBtn.classList.toggle('is-unmuted', willUnmute);
        soundBtn.querySelector('.sound-label').textContent = willUnmute ? 'Вкл.' : 'Звук';
        soundBtn.setAttribute('aria-pressed', String(willUnmute));
      });
    }

    if (expandBtn) {
      expandBtn.addEventListener('click', () => {
        openVideoModal(video.getAttribute('src') || video.querySelector('source')?.getAttribute('src'), expandBtn.dataset.title || 'Работа из портфолио');
      });
    }
  });

  // 8. Полноэкранная модалка видео (Cinema Lightbox)
  const modal = document.getElementById('videoModal');
  const modalVideo = document.getElementById('modalVideo');
  const modalTitle = document.getElementById('modalTitle');
  const modalClose = document.getElementById('modalClose');

  function openVideoModal(src, title) {
    if (!modal || !modalVideo || !src) return;
    // Паузим фоновые ролики
    autoVideos.forEach((v) => v.pause());
    modalVideo.src = src;
    modalVideo.muted = false;
    if (modalTitle) modalTitle.textContent = title;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalVideo.play().catch(() => {});
    if (modalClose) modalClose.focus();
  }

  function closeVideoModal() {
    if (!modal || !modalVideo) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.load();
    document.body.style.overflow = '';
  }

  if (modalClose) modalClose.addEventListener('click', closeVideoModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeVideoModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal?.classList.contains('is-open')) closeVideoModal();
      if (mobileDrawer?.classList.contains('is-open')) setDrawer(false);
    }
  });

  // Ссылка на шоурил-превью в Hero также открывает модалку
  const heroReelTrigger = document.getElementById('heroReelTrigger');
  if (heroReelTrigger) {
    heroReelTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      openVideoModal('assets/media/reel-evservice.mp4', 'Коммерческий Reels — EV Service KG');
    });
  }

  // 9. Интерактивный конструктор запроса + Toast
  const servicePills = document.querySelectorAll('[data-choice-service]');
  const projectPills = document.querySelectorAll('[data-choice-project]');
  const previewText = document.getElementById('briefPreviewText');
  const copyBriefBtn = document.getElementById('copyBriefBtn');
  const sendBriefTg = document.getElementById('sendBriefTg');
  const toastEl = document.getElementById('toast');

  const state = {
    services: new Set(['Мобилография']),
    project: 'бизнеса / бренда',
  };

  let toastTimer = null;
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-shown');
    }, 2600);
  };

  const buildMessage = () => {
    const selected = [...state.services];
    const tasks = selected.length ? selected.join(', ').toLowerCase() : 'визуал и ролики';
    return `Привет, Аманай! Мне нужен контент для ${state.project}: интересует ${tasks}. Подскажи, пожалуйста, свободные даты и ориентир по стоимости?`;
  };

  const updatePreview = () => {
    if (!previewText) return;
    const msg = buildMessage();
    previewText.classList.add('is-updating');
    setTimeout(() => {
      previewText.textContent = msg;
      previewText.classList.remove('is-updating');
    }, 120);
    if (sendBriefTg) {
      sendBriefTg.href = `https://t.me/amm_ka0?text=${encodeURIComponent(msg)}`;
    }
  };

  servicePills.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.choiceService;
      if (state.services.has(val) && state.services.size > 1) {
        state.services.delete(val);
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      } else {
        state.services.add(val);
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
      }
      updatePreview();
    });
  });

  projectPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      projectPills.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
      state.project = btn.dataset.choiceProject;
      updatePreview();
    });
  });

  if (copyBriefBtn) {
    copyBriefBtn.addEventListener('click', async () => {
      const msg = buildMessage();
      try {
        await navigator.clipboard.writeText(msg);
        showToast('Текст запроса скопирован — можно вставить в любой чат');
      } catch {
        showToast('Выделите и скопируйте текст из рамки выше');
      }
    });
  }

  updatePreview();
})();
