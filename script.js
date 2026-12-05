const body = document.body;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const loader = document.querySelector('.loader');
body.classList.add('js');

loader?.classList.add('done');

const header = document.querySelector('.site-header');
const menu = header?.querySelector('.menu-button');
const nav = header?.querySelector('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}

menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

function updateHeader() {
  header?.classList.toggle('scrolled', scrollY > 25);
}
updateHeader();
addEventListener('scroll', updateHeader, { passive: true });

const reveals = document.querySelectorAll('.reveal,.reveal-left,.reveal-right,.stagger');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('visible');
      observer.unobserve(target);
    });
  });
  reveals.forEach(element => observer.observe(element));
} else {
  reveals.forEach(element => element.classList.add('visible'));
}

const whatsapp = 'https://wa.me/5491132466885';
document.querySelector('.contact-form')?.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  const message = [
    'Hola Detailers Garage, quiero solicitar un presupuesto.',
    ...[['Nombre', 'nombre'], ['Teléfono', 'telefono'], ['Vehículo', 'vehiculo'],
      ['Servicio', 'servicio'], ['Sede', 'sede'], ['Mensaje', 'mensaje']]
      .filter(([, key]) => fields.get(key)?.trim())
      .map(([label, key]) => label + ': ' + fields.get(key).trim())
  ].join('\n');
  window.location.assign(whatsapp + '?text=' + encodeURIComponent(message));
});

const items = Array.from(document.querySelectorAll('.gallery-item'));
const filters = document.querySelectorAll('.filter-btn');
const lightbox = document.querySelector('dialog.lightbox');

filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(filter => {
    filter.classList.toggle('active', filter === button);
    filter.setAttribute('aria-pressed', String(filter === button));
  });
  items.forEach(item => {
    item.hidden = button.dataset.filter !== 'all' && item.dataset.category !== button.dataset.filter;
  });
}));

if (lightbox) {
  const image = lightbox.querySelector('img');
  const caption = lightbox.querySelector('.lightbox-caption');
  let selected;

  function showPhoto(item) {
    selected = item;
    const thumbnail = item.querySelector('img');
    image.src = thumbnail.dataset.full;
    image.alt = thumbnail.alt;
    caption.textContent = item.dataset.title;
  }

  function stepPhoto(direction) {
    const visible = items.filter(item => !item.hidden);
    const next = (visible.indexOf(selected) + direction + visible.length) % visible.length;
    showPhoto(visible[next]);
  }

  items.forEach(item => item.addEventListener('click', () => {
    showPhoto(item);
    lightbox.showModal();
    body.classList.add('lightbox-active');
  }));
  lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.querySelector('.lightbox-prev').addEventListener('click', () => stepPhoto(-1));
  lightbox.querySelector('.lightbox-next').addEventListener('click', () => stepPhoto(1));
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    body.classList.remove('lightbox-active');
    selected?.focus({ preventScroll: true });
  });
  lightbox.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') stepPhoto(-1);
    if (event.key === 'ArrowRight') stepPhoto(1);
  });
}

document.querySelectorAll('.polish-stage').forEach(polish => {
  const canvas = polish.querySelector('canvas');
  const context = canvas.getContext('2d');
  const clean = new Image();
  const controls = polish.closest('.experience-demo').querySelector('.demo-controls');
  const range = controls.querySelector('input[type=range]');
  const mask = document.createElement('canvas');
  const brushSize = Number(polish.dataset.brushSize || 128);
  const dab = document.createElement('canvas');
  let previous;
  let pointer;
  let pending = 0;

  dab.width = dab.height = brushSize;
  const maskContext = mask.getContext('2d');
  const dabContext = dab.getContext('2d');
  const radius = brushSize / 2;
  const edge = dabContext.createRadialGradient(radius, radius, radius * .73, radius, radius, radius);
  edge.addColorStop(0, '#000');
  edge.addColorStop(1, 'transparent');
  dabContext.fillStyle = edge;
  dabContext.fillRect(0, 0, brushSize, brushSize);

  function paint() {
    pending = 0;
    if (!clean.naturalWidth) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(mask, 0, 0);
    context.fillRect(0, 0, canvas.width * Number(range.value) / 100, canvas.height);
    context.globalCompositeOperation = 'source-in';
    context.drawImage(clean, 0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = 'source-over';
  }

  function schedule() {
    if (!pending) pending = requestAnimationFrame(paint);
  }

  function brush(event) {
    if (!clean.naturalWidth) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      endStroke();
      return;
    }
    const [startX, startY] = previous || [x, y];
    const steps = Math.max(1, Math.ceil(Math.hypot((x - startX) * mask.width, (y - startY) * mask.height) / (radius * .23)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      maskContext.drawImage(dab,
        (startX + (x - startX) * t) * mask.width - radius,
        (startY + (y - startY) * t) * mask.height - radius);
    }
    polish.style.setProperty('--brush-x', (x * 100) + '%');
    polish.style.setProperty('--brush-y', (y * 100) + '%');
    polish.dataset.brushing = 'true';
    previous = [x, y];
    schedule();
  }

  function endStroke() {
    previous = null;
    polish.removeAttribute('data-brushing');
  }

  clean.addEventListener('load', () => {
    const scale = Math.min(1, 1440 / clean.naturalWidth);
    canvas.width = mask.width = Math.round(clean.naturalWidth * scale);
    canvas.height = mask.height = Math.round(clean.naturalHeight * scale);
    polish.style.setProperty('--polish-aspect', clean.naturalWidth + ' / ' + clean.naturalHeight);
    schedule();
  });
  const loadFinish = () => { clean.src = polish.dataset.finish; };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadFinish();
    }, { rootMargin: '500px 0px' });
    observer.observe(polish);
  } else {
    loadFinish();
  }

  polish.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    endStroke();
    if (event.pointerType !== 'mouse') {
      pointer = event.pointerId;
      polish.setPointerCapture(pointer);
    }
    brush(event);
  });
  polish.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || event.pointerId === pointer) brush(event);
  });
  polish.addEventListener('pointerleave', endStroke);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    polish.addEventListener(name, event => {
      if (event.pointerId === pointer) pointer = undefined;
      endStroke();
    });
  }
  range.addEventListener('input', schedule);
  controls.querySelector('[data-brush-reset]').addEventListener('click', () => {
    maskContext.clearRect(0, 0, mask.width, mask.height);
    range.value = '0';
    endStroke();
    schedule();
  });
});

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.parallax-image', { yPercent: -4 }, {
      yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: '.parallax-band', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
}
document.body.insertAdjacentHTML('beforeend','<a class="whatsapp-float" href="https://wa.me/5491132466885?text=Hola%20Detailers%20Garage%2C%20quiero%20hacer%20una%20consulta" target="_blank" rel="noopener noreferrer" aria-label="Consultar por WhatsApp"><span>¿Hablamos?</span><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.01 3C8.83 3 3 8.73 3 15.8c0 2.49.73 4.91 2.12 6.97L3 29l6.46-2.08a13.2 13.2 0 0 0 6.54 1.76h.01C23.18 28.68 29 22.94 29 15.87 29 8.8 23.18 3 16.01 3Zm7.65 18.28c-.32.89-1.88 1.7-2.62 1.81-.67.1-1.51.15-2.44-.15-.56-.18-1.29-.42-2.22-.82-3.9-1.66-6.44-5.53-6.64-5.79-.19-.26-1.58-2.07-1.58-3.95s1-2.8 1.35-3.18c.35-.38.77-.48 1.03-.48h.74c.24.01.55-.09.87.65.32.75 1.09 2.62 1.19 2.81.1.19.16.42.03.68-.13.26-.19.42-.39.65-.19.23-.41.5-.58.67-.19.19-.39.4-.17.78.23.39 1.01 1.64 2.16 2.66 1.49 1.3 2.74 1.7 3.13 1.9.39.19.61.16.84-.1.23-.26.97-1.12 1.23-1.51.26-.39.52-.32.87-.19.35.13 2.23 1.04 2.62 1.23.39.19.65.29.74.45.1.16.1.91-.22 1.8Z"/></svg></a>');


const mobilePortrait = "(max-width: 760px) and (orientation: portrait)";
const garageZoom = document.querySelector('.garage-hero');
if (garageZoom && window.gsap && window.ScrollTrigger) {
  const front = garageZoom.querySelector('.garage-front');
  const close = garageZoom.querySelector('.garage-close');
  const closeImage = close.querySelector('img');
  const title = close.querySelector('.garage-title');

  gsap.matchMedia().add({ all: 'all', mobile: mobilePortrait, reduced: '(prefers-reduced-motion: reduce)' }, ({ conditions }) => {
    if (conditions.reduced) return;
    garageZoom.classList.add('has-zoom');
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: garageZoom, start: 'top top', end: 'bottom bottom', scrub: .25 }
    });
    if (conditions.mobile) {
      timeline
        .to(front, { scale: 2.28, xPercent: 13, yPercent: -5, duration: .68, ease: 'power2.inOut' }, 0)
        .to(close, { opacity: 1, duration: .32, ease: 'sine.inOut' }, .32)
        .fromTo(closeImage, { scale: 1.03 }, { scale: 1.19, duration: .69, ease: 'power2.out' }, .32)
        .fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .23, ease: 'power3.out' }, .66);
    } else timeline
      .to(front, { scale: 1.86, duration: .72, ease: 'power1.inOut' }, 0)
      .to(close, { opacity: 1, duration: .3, ease: 'sine.inOut' }, .36)
      .fromTo(closeImage, { scale: 1.045 }, { scale: 1.14, duration: .64, ease: 'power1.out' }, .36)
      .fromTo(title, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: .2, ease: 'power2.out' }, .73);
    return () => garageZoom.classList.remove('has-zoom');
  });
}


const mustangSequence = document.querySelector('.mustang-sequence');
if (mustangSequence && window.gsap && window.ScrollTrigger) {
  const frame = mustangSequence.querySelector('.mustang-slides');
  const slides = [...frame.querySelectorAll('.mustang-slide')];

  gsap.matchMedia().add({ all: 'all', mobile: mobilePortrait, reduced: '(prefers-reduced-motion: reduce)' }, ({ conditions }) => {
    if (conditions.reduced) return;
    mustangSequence.classList.add('has-scroll');
    for (const image of frame.querySelectorAll('img')) image.loading = 'eager';
    gsap.set(slides.slice(1), { autoAlpha: 0 });
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: mustangSequence,
        start: 'top top',
        end: () => '+=' + (mustangSequence.offsetHeight - frame.offsetHeight),
        scrub: .3,
        invalidateOnRefresh: true
      }
    });

    slides.slice(1).forEach((slide, index) => {
      timeline.to(slide, { autoAlpha: 1, duration: .44, ease: 'sine.inOut' }, index + .52);
      if (conditions.mobile) {
        timeline.fromTo(slide.querySelector('img'), { scale: 1.11 }, {
          scale: 1, duration: .44, ease: 'power2.out'
        }, index + .52);
      }
    });
    timeline.to({}, { duration: .35 });

    return () => mustangSequence.classList.remove('has-scroll');
  });
}

const mustangCompare = document.querySelector('.mustang-compare');
if (mustangCompare) {
  const range = mustangCompare.querySelector('input');
  let pointer;

  function showSplit() {
    mustangCompare.style.setProperty('--split', range.value + '%');
    range.setAttribute('aria-valuetext', (100 - Number(range.value)) + '% limpio');
  }

  function moveSplit(event) {
    const rect = mustangCompare.getBoundingClientRect();
    const position = (event.clientX - rect.left) / rect.width;
    range.value = Math.round(Math.max(0, Math.min(1, position)) * 100);
    showSplit();
  }

  mustangCompare.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    mustangCompare.setPointerCapture(pointer);
    moveSplit(event);
  });
  mustangCompare.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || event.pointerId === pointer) moveSplit(event);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    mustangCompare.addEventListener(name, event => {
      if (event.pointerId === pointer) pointer = undefined;
    });
  }
  range.addEventListener('input', showSplit);
  showSplit();
}

const dealers = document.querySelector('.authorized');
if (dealers && window.gsap && window.ScrollTrigger) {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const heading = dealers.querySelector('.authorized-head');
    gsap.timeline({ scrollTrigger: { trigger: heading, start: 'top 88%', toggleActions: 'play none none reverse' } })
      .from(heading.querySelector('.eyebrow'), { autoAlpha: 0, y: 12, duration: .38 })
      .from(heading.querySelectorAll('h2 span'), {
        autoAlpha: 0, y: 40, clipPath: 'inset(0% 0% 100% 0%)', stagger: .09, duration: .65, ease: 'power3.out'
      }, .1)
      .from(heading.lastElementChild, { autoAlpha: 0, y: 15, duration: .48, ease: 'power2.out' }, .35);

    dealers.querySelectorAll('.dealer-card').forEach((card, index) => {
      gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 90%', toggleActions: 'play none none reverse' } })
        .from(card.querySelector('.dealer-logo img'), {
          autoAlpha: 0, x: index ? 32 : -32, scale: .95, duration: .72, ease: 'power3.out'
        })
        .from(card.querySelector('p'), { autoAlpha: 0, y: 14, duration: .5, ease: 'power2.out' }, .26);
    });
  });
}
