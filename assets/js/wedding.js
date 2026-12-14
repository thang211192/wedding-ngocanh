const cover = document.querySelector('#bia-thiep');
const invitation = document.querySelector('#loi-moi');
const footer = document.querySelector('footer');
const openInvitation = document.querySelector('#open-invitation');

function updateInvitation() {
  const isOpen = ['#loi-moi', '#thong-tin-buoi-tiec'].includes(location.hash);
  cover.hidden = isOpen;
  invitation.hidden = !isOpen;
  footer.hidden = !isOpen;
}

openInvitation.addEventListener('click', event => {
  event.preventDefault();
  if (location.hash !== '#loi-moi') history.pushState(null, '', '#loi-moi');
  updateInvitation();
  window.scrollTo({ top: 0, behavior: 'instant' });
  invitation.querySelector('h2').focus({ preventScroll: true });
});

window.addEventListener('hashchange', updateInvitation);
updateInvitation();

const photos = document.querySelector('.photos');
const stage = photos.querySelector('.slides');
const slides = [...stage.children];
const controls = photos.querySelector('.slide-controls');
const position = controls.querySelector('output');

if (slides.length) {
  photos.hidden = false;
  let active = 0;

  function showSlide(index, announce = true) {
    active = (index + slides.length) % slides.length;
    const previous = (active - 1 + slides.length) % slides.length;
    const next = (active + 1) % slides.length;
    slides.forEach((slide, offset) => {
      const placement = offset === active ? 'active'
        : offset === next ? 'next'
        : offset === previous ? 'previous'
        : '';
      slide.hidden = !placement;
      slide.dataset.position = placement;
      slide.setAttribute('aria-hidden', String(offset !== active));
    });
    position.setAttribute('aria-live', announce ? 'polite' : 'off');
    position.textContent = (active + 1) + ' / ' + slides.length;
  }

  showSlide(0);
  if (slides.length > 1) {
    controls.hidden = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let albumVisible = false;
    let autoplayTimer;
    let swipeStart;

    function scheduleAutoplay() {
      clearTimeout(autoplayTimer);
      if (!albumVisible || invitation.hidden || document.hidden || reducedMotion.matches || swipeStart) return;

      autoplayTimer = setTimeout(() => {
        if (invitation.hidden || document.hidden) return;
        showSlide(active + 1, false);
        scheduleAutoplay();
      }, 3000);
    }

    function moveSlide(step) {
      showSlide(active + step);
      scheduleAutoplay();
    }

    const observer = new IntersectionObserver(([entry]) => {
      albumVisible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      scheduleAutoplay();
    }, { threshold: 0.25 });
    observer.observe(stage);
    document.addEventListener('visibilitychange', scheduleAutoplay);
    reducedMotion.addEventListener('change', scheduleAutoplay);

    stage.addEventListener('touchstart', event => {
      swipeStart = event.touches.length === 1 ? event.touches[0] : undefined;
      scheduleAutoplay();
    }, { passive: true });
    stage.addEventListener('touchend', event => {
      if (!swipeStart) return;
      const touch = Array.from(event.changedTouches).find(item => item.identifier === swipeStart.identifier);
      if (!touch) return;

      const horizontal = touch.clientX - swipeStart.clientX;
      const vertical = touch.clientY - swipeStart.clientY;
      swipeStart = undefined;
      if (Math.abs(horizontal) >= 40 && Math.abs(horizontal) > Math.abs(vertical) * 1.5) {
        moveSlide(horizontal < 0 ? 1 : -1);
      } else {
        scheduleAutoplay();
      }
    }, { passive: true });
    stage.addEventListener('touchcancel', () => {
      swipeStart = undefined;
      scheduleAutoplay();
    }, { passive: true });

    controls.addEventListener('click', event => {
      const button = event.target.closest('button[data-slide-step]');
      if (button) moveSlide(Number(button.dataset.slideStep));
    });
    controls.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        moveSlide(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
  }
}
