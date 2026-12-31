// Moves on every second, but asks each time whether the visitor wants less motion, as good carousels do.
const slides = document.querySelectorAll('.carousel p');
let at = 0;
slides[0].classList.add('active');
setInterval(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  slides[at].classList.remove('active');
  at = (at + 1) % slides.length;
  slides[at].classList.add('active');
}, 1000);
