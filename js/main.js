/* =========================================================
   MAAT Jurídica — Landing Insolvencia Persona Natural
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- CONFIGURACIÓN ---------------- */
  var CONFIG = {
    // Número de WhatsApp (formato internacional, sin "+" ni espacios)
    whatsapp: '573012449573',

    // VSL: pegue aquí el enlace NORMAL del video, tal como lo copia
    // del navegador o del botón "Compartir". Se convierte solo al reproductor.
    // Formatos aceptados:
    //   https://vimeo.com/123456789
    //   https://vimeo.com/123456789/abcdef1234        (Vimeo "no listado")
    //   https://www.youtube.com/watch?v=XXXXXXXXXXX
    //   https://youtu.be/XXXXXXXXXXX
    //   https://drive.google.com/file/d/ID/view        (respaldo, carga lento)
    vslUrl: 'https://youtu.be/MXmXxILvKJI',

    // Proporción del video: '16 / 9' (horizontal) o '9 / 16' (vertical)
    vslRatio: '16 / 9',

    // Portada del video (opcional). Para máxima nitidez, guarde la miniatura
    // original (1280x720 o mayor) en img/ y ponga aquí su ruta, p. ej.:
    //   vslPoster: 'img/miniatura-vsl.jpg',
    // Vacío = se toma automáticamente la miniatura de YouTube en la mejor calidad disponible.
    vslPoster: 'img/miniatura-vsl.jpg',

    // Testimonios: cambio automático cada X ms (0 = desactivado)
    carouselAutoplay: 6000
  };

  var doc = document;
  doc.documentElement.classList.remove('no-js');

  /* ---------------- WHATSAPP + TRACKING ---------------- */
  function waLink(msg) {
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg || '');
  }

  // Lleva los parámetros UTM al mensaje para identificar la fuente del lead
  function utmSuffix() {
    try {
      var p = new URLSearchParams(window.location.search);
      var src = p.get('utm_source');
      var cmp = p.get('utm_campaign');
      if (!src && !cmp) return '';
      return ' [' + [src, cmp].filter(Boolean).join(' / ') + ']';
    } catch (e) { return ''; }
  }

  function track(place) {
    try {
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'Contact', { content_name: 'whatsapp_' + place });
      }
      if (typeof window.gtag === 'function') {
        // Si tiene una conversión de Google Ads, agregue send_to: 'AW-XXXXXXX/XXXXXX'
        window.gtag('event', 'generate_lead', { method: 'whatsapp', cta_location: place });
      }
      if (window.ttq && typeof window.ttq.track === 'function') {
        window.ttq.track('Contact', { content_name: 'whatsapp_' + place });
      }
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push({ event: 'whatsapp_click', cta_location: place });
      }
    } catch (e) { /* el tracking nunca debe bloquear el clic */ }
  }

  var suffix = utmSuffix();
  doc.querySelectorAll('.js-wa').forEach(function (el) {
    var msg = (el.getAttribute('data-msg') || 'Hola, quiero mi diagnóstico gratuito.') + suffix;
    el.setAttribute('href', waLink(msg));
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
    el.addEventListener('click', function () {
      track(el.getAttribute('data-place') || 'cta');
    });
  });

  /* ---------------- VSL (carga al hacer clic) ---------------- */
  // Convierte un enlace normal de Vimeo / YouTube / Drive al reproductor embebido
  function toEmbed(url) {
    var m;
    url = (url || '').trim();
    if (/player\.vimeo\.com|youtube(-nocookie)?\.com\/embed|\/preview$/.test(url)) return url;

    // Vimeo: vimeo.com/ID  o  vimeo.com/ID/HASH (no listado)
    if ((m = url.match(/vimeo\.com\/(?:.*\/)?(\d+)(?:\/([a-zA-Z0-9]+))?/))) {
      var h = m[2] || (url.match(/[?&]h=([a-zA-Z0-9]+)/) || [])[1];
      return 'https://player.vimeo.com/video/' + m[1] + '?' +
        (h ? 'h=' + h + '&' : '') +
        'autoplay=1&title=0&byline=0&portrait=0&dnt=1&playsinline=1';
    }
    // YouTube: watch?v=ID, youtu.be/ID, shorts/ID
    if ((m = url.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/)|youtu\.be\/)([\w-]{11})/))) {
      return 'https://www.youtube-nocookie.com/embed/' + m[1] +
        '?autoplay=1&rel=0&modestbranding=1&playsinline=1&controls=0&disablekb=1&cc_load_policy=0';
    }
    // Google Drive: /file/d/ID/...
    if ((m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) {
      return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    }
    return url;
  }

  var vsl = doc.getElementById('vsl');
  if (vsl) {
    vsl.style.setProperty('--vsl-ratio', CONFIG.vslRatio);
    var facade = vsl.querySelector('.vsl__facade');
    var embedUrl = toEmbed(CONFIG.vslUrl);

    // Portada: imagen propia (CONFIG.vslPoster) o la miniatura de YouTube
    var ytId = (embedUrl.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/) || [])[1];
    var poster = vsl.querySelector('.vsl__poster');
    if (poster && (CONFIG.vslPoster || ytId)) {
      vsl.classList.add('vsl--yt');
      if (CONFIG.vslPoster) {
        poster.src = CONFIG.vslPoster;
      } else {
        // De mayor a menor calidad. YouTube devuelve una imagen gris de 120px
        // cuando una versión no existe, así que se pasa a la siguiente.
        var base = 'https://i.ytimg.com/vi/' + ytId + '/';
        var chain = ['maxresdefault.jpg', 'sddefault.jpg', 'hqdefault.jpg'].map(function (f) { return base + f; });
        var i = Math.max(0, chain.indexOf(poster.src));
        var next = function () {
          if (i < chain.length - 1) { i++; poster.src = chain[i]; }
        };
        poster.addEventListener('load', function () { if (poster.naturalWidth <= 120) next(); });
        poster.addEventListener('error', next);
        if (poster.src !== chain[i]) poster.src = chain[i];
        else if (poster.complete && poster.naturalWidth <= 120) next();
      }
    }

    // Pre-conecta con el servidor del video cuando el usuario se acerca al botón
    var warmed = false;
    function warm() {
      if (warmed) return; warmed = true;
      try {
        var origin = new URL(embedUrl).origin;
        var l = doc.createElement('link'); l.rel = 'preconnect'; l.href = origin;
        doc.head.appendChild(l);
      } catch (e) {}
    }
    facade.addEventListener('pointerenter', warm, { once: true });
    facade.addEventListener('touchstart', warm, { once: true, passive: true });

    facade.addEventListener('click', function () {
      var iframe = doc.createElement('iframe');
      // El video siempre se reproduce dentro de la landing.
      // YouTube exige saber desde qué sitio se reproduce: en el hosting (https)
      // o con un servidor local (http://localhost) funciona; abriendo el archivo
      // con doble clic (file://) YouTube muestra "Error 153".
      if (ytId && /^https?:$/.test(location.protocol)) {
        embedUrl += '&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      }
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.src = embedUrl;
      iframe.title = 'Video MAAT Jurídica';
      iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      iframe.allowFullscreen = true;
      vsl.appendChild(iframe);
      facade.remove();
      try {
        if (typeof window.fbq === 'function') window.fbq('trackCustom', 'VSL_Play');
        if (typeof window.gtag === 'function') window.gtag('event', 'video_start', { video_title: 'VSL' });
      } catch (e) {}
    }, { once: true });
  }

  /* ---------------- BARRA SUPERIOR + BOTÓN FLOTANTE ---------------- */
  var topbar = doc.getElementById('topbar');
  var waFloat = doc.querySelector('.wa-float');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (topbar) topbar.classList.toggle('is-scrolled', y > 20);
    if (waFloat) waFloat.classList.toggle('is-visible', y > window.innerHeight * 0.6);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------------- ANIMACIONES DE ENTRADA ---------------- */
  var reveals = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------------- CONTADORES (AUTORIDAD) ---------------- */
  var nf = new Intl.NumberFormat('es-CO');
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var prefix = el.getAttribute('data-prefix') || '';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = prefix + nf.format(target); return; }
    var dur = 1600, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + nf.format(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  var counters = doc.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animateCount(entry.target); co.unobserve(entry.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------------- AUTOEVALUACIÓN (BLOQUE 10) ---------------- */
  var checklist = doc.getElementById('checklist');
  var result = doc.getElementById('qualifyResult');
  if (checklist && result) {
    var baseHTML = result.innerHTML;
    var checks = checklist.querySelectorAll('.check');
    function updateResult() {
      var n = checklist.querySelectorAll('.check[aria-pressed="true"]').length;
      if (n === 0) {
        result.classList.remove('is-match');
        result.innerHTML = baseHTML;
        return;
      }
      var count = '<span class="qualify__count">Marcó ' + n + ' de ' + checks.length + '</span>';
      if (n >= 2) {
        result.classList.add('is-match');
        result.innerHTML = count + '<p><strong>Probablemente califica.</strong> Lo confirmamos en el diagnóstico gratuito — antes de que un embargo decida por usted.</p>';
      } else {
        result.classList.remove('is-match');
        result.innerHTML = count + '<p><strong>Si marcó 2 o más, probablemente califica.</strong> Aun así, un abogado puede revisar su caso sin costo.</p>';
      }
    }
    checks.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var on = btn.getAttribute('aria-pressed') === 'true';
        btn.setAttribute('aria-pressed', on ? 'false' : 'true');
        updateResult();
      });
    });
  }

  /* ---------------- CARRUSEL DE TESTIMONIOS ---------------- */
  var carousel = doc.getElementById('carousel');
  if (carousel) {
    var track_ = carousel.querySelector('.carousel__track');
    var slides = carousel.querySelectorAll('.tcard');
    var dotsWrap = carousel.querySelector('.carousel__dots');
    var index = 0, timer = null;

    slides.forEach(function (_, i) {
      var d = doc.createElement('button');
      d.type = 'button';
      d.className = 'carousel__dot';
      d.setAttribute('role', 'tab');
      d.setAttribute('aria-label', 'Testimonio ' + (i + 1));
      d.addEventListener('click', function () { go(i); restart(); });
      dotsWrap.appendChild(d);
    });
    var dots = dotsWrap.querySelectorAll('.carousel__dot');

    function go(i) {
      index = (i + slides.length) % slides.length;
      track_.style.transform = 'translateX(' + (-100 * index) + '%)';
      dots.forEach(function (d, k) {
        d.classList.toggle('is-active', k === index);
        d.setAttribute('aria-selected', k === index ? 'true' : 'false');
      });
      slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k === index ? 'false' : 'true'); });
    }
    function restart() {
      if (!CONFIG.carouselAutoplay) return;
      clearInterval(timer);
      timer = setInterval(function () { go(index + 1); }, CONFIG.carouselAutoplay);
    }

    carousel.querySelectorAll('.carousel__btn').forEach(function (b) {
      b.addEventListener('click', function () {
        go(index + parseInt(b.getAttribute('data-dir'), 10));
        restart();
      });
    });

    // Deslizar con el dedo en celular
    var x0 = null;
    track_.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    track_.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); restart(); }
      x0 = null;
    });

    carousel.addEventListener('mouseenter', function () { clearInterval(timer); });
    carousel.addEventListener('mouseleave', restart);

    go(0);
    restart();
  }

  /* ---------------- AÑO EN EL FOOTER ---------------- */
  var y = doc.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
