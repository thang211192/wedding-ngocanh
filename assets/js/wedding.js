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

  function showSlide(index) {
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
    position.textContent = (active + 1) + ' / ' + slides.length;
  }

  showSlide(0);
  if (slides.length > 1) {
    controls.hidden = false;
    let swipeStart;
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.pointerType === 'mouse') return;

      swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointerup', event => {
      if (swipeStart?.id !== event.pointerId) return;

      const horizontal = event.clientX - swipeStart.x;
      const vertical = event.clientY - swipeStart.y;
      swipeStart = undefined;
      if (Math.abs(horizontal) >= 40 && Math.abs(horizontal) > Math.abs(vertical) * 1.5) {
        showSlide(active + (horizontal < 0 ? 1 : -1));
      }
    });
    stage.addEventListener('lostpointercapture', event => {
      if (swipeStart?.id === event.pointerId) swipeStart = undefined;
    });

    controls.addEventListener('click', event => {
      const button = event.target.closest('button[data-slide-step]');
      if (button) showSlide(active + Number(button.dataset.slideStep));
    });
    controls.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        showSlide(active + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
  }
}
