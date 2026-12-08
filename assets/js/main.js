// ---------- Preloader (визитка) ----------
(function(){
  var pre = document.getElementById('preloader');
  if(!pre) return;
  // блокируем прокрутку, пока прелоадер открыт
  document.body.classList.add('preloader-open');
  var cards = pre.querySelectorAll('[data-pre-to]');
  var done = false;
  function close(targetId){
    if(done) return;
    done = true;
    pre.classList.add('done');
    document.body.classList.remove('preloader-open');
    if(targetId){
      setTimeout(function(){
        var node = document.getElementById(targetId);
        if(node){
          var target = Math.max(0, node.getBoundingClientRect().top + window.scrollY - 40);
          // своя плавная прокрутка (не зависит от CSS scroll-behavior)
          document.documentElement.style.scrollBehavior = 'auto';
          document.body.style.scrollBehavior = 'auto';
          var start = window.scrollY;
          var dist = target - start;
          var dur = 800;
          var t0 = null;
          function ease(t){ return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2; }
          function step(ts){
            if(t0 === null) t0 = ts;
            var p = Math.min(1, (ts - t0) / dur);
            window.scrollTo(0, start + dist * ease(p));
            if(p < 1) requestAnimationFrame(step);
            else {
              document.documentElement.style.scrollBehavior = '';
              document.body.style.scrollBehavior = '';
            }
          }
          requestAnimationFrame(step);
        }
      }, 200);
    }
  }
  cards.forEach(function(c){
    c.addEventListener('click', function(e){
      e.preventDefault();
      close(c.getAttribute('data-pre-to'));
    });
  });
  // если юзер заскроллил — тоже закрываем
  window.addEventListener('wheel', function(){ close(null); }, {passive:true, once:true});
  window.addEventListener('touchmove', function(){ close(null); }, {passive:true, once:true});
  window.__closePreloader = close;
})();

// ---------- Page load reveal (каскадное появление) ----------
(function(){
  var els = document.querySelectorAll('[data-load]');
  Array.prototype.forEach.call(els, function(el, i){
    // задержка запуска анимации по очереди
    el.style.animationDelay = (i * 0.18) + 's';
  });
})();

// ---------- Topbar: live "открыто / закрыто" по времени ----------
var OPEN_FROM = 9, OPEN_TO = 22; // 9:00–22:00
var tbNow = document.getElementById('topbarNow');
var tbStatus = document.getElementById('topbarStatus');

var pad2 = function(n){ return (n < 10 ? '0' : '') + n; };
var updateOpen = function(){
  var d = new Date();
  var open = d.getHours() >= OPEN_FROM && d.getHours() < OPEN_TO;
  tbNow.textContent = 'Пн–Вс ' + pad2(OPEN_FROM) + ':00–' + pad2(OPEN_TO) + ':00';
  tbStatus.textContent = open ? 'Сейчас открыто' : 'Сейчас закрыто';
  tbStatus.classList.toggle('closed', !open);
};
if(tbStatus) { updateOpen(); setInterval(updateOpen, 60 * 1000); }

var burger = document.getElementById('burger');
var menu = document.getElementById('menu');
var header = document.querySelector('.header');
var menuLinks = menu.querySelectorAll('a');
burger.addEventListener('click', function(){
  var open = menu.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
menuLinks.forEach(function(link){
  link.addEventListener('click', function(){ menu.classList.remove('open'); burger.setAttribute('aria-expanded','false'); });
});

// ---------- Header: compact on scroll ----------
function onScrollHeader(){
  header.classList.toggle('scrolled', window.scrollY > 40);
}
window.addEventListener('scroll', onScrollHeader, {passive:true});
onScrollHeader();

// ---------- Scrollspy: highlight active menu item ----------
var sections = Array.prototype.filter.call(menuLinks, function(a){
  return a.getAttribute('href').charAt(0) === '#';
}).map(function(a){
  var sec = document.getElementById(a.getAttribute('href').slice(1));
  return sec ? {link:a, sec:sec} : null;
}).filter(Boolean);

if(sections.length){
  var spyItems = sections.map(function(s){ return s.sec; });
  var spyTick = function(){
    var pos = window.scrollY;
    var current = null;
    sections.forEach(function(s){
      var top = s.sec.offsetTop - 120;
      if(pos >= top){ current = s; }
    });
    // в нижней части страницы подсвечиваем последний пункт
    if(window.innerHeight + pos >= document.body.scrollHeight - 40 && current){
      current = sections[sections.length - 1];
    }
    sections.forEach(function(s){
      s.link.classList.toggle('is-active', s === current);
    });
  };
  window.addEventListener('scroll', spyTick, {passive:true});
  spyTick();
}

// ---------- About: "Больше / Меньше о клубе" ----------
var aboutBtn = document.getElementById('aboutMore');
var aboutExtras = document.getElementById('aboutExtras');
var aboutTextLbl = aboutBtn ? aboutBtn.querySelector('.am-text') : null;
if(aboutBtn && aboutExtras){
  aboutBtn.addEventListener('click', function(){
    var open = aboutExtras.classList.toggle('open');
    aboutBtn.setAttribute('aria-expanded', open);
    aboutTextLbl.textContent = open ? 'Меньше о клубе' : 'Больше о клубе';
    // короткая задержка, чтобы началась анимация раскрытия
    setTimeout(function(){
      aboutExtras.scrollIntoView({behavior:'smooth', block:'nearest', inline:'nearest'});
    }, 80);
  });
}

// ---------- Hero slider ----------
var slider = document.querySelector('[data-slider]');
if(slider){
  var slides = slider.querySelectorAll('.slide');
  var dotsBox = document.querySelector('[data-slider-dots]');
  var prevBtn = document.querySelector('[data-slider-prev]');
  var nextBtn = document.querySelector('[data-slider-next]');
  var idx = 0;
  var timer = null;

  // создать точки под каждый слайд
  for(var i=0;i<slides.length;i++){
    var d = document.createElement('button');
    d.setAttribute('aria-label','Слайд ' + (i+1) + ' из ' + slides.length);
    if(i===0) d.classList.add('is-active');
    (function(n){ d.addEventListener('click', function(){ go(n); restartTimer(); }); })(i);
    dotsBox.appendChild(d);
  }
  var dots = dotsBox.querySelectorAll('button');

  function go(n){
    slides[idx].classList.remove('is-active');
    dots[idx].classList.remove('is-active');
    idx = (n + slides.length) % slides.length;
    slides[idx].classList.add('is-active');
    dots[idx].classList.add('is-active');
  }
  function restartTimer(){
    if(timer) clearInterval(timer);
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      timer = setInterval(function(){ go(idx + 1); }, 6000);
    }
  }
  if(prevBtn) prevBtn.addEventListener('click', function(){ go(idx - 1); restartTimer(); });
  if(nextBtn) nextBtn.addEventListener('click', function(){ go(idx + 1); restartTimer(); });
  restartTimer();
}

// ---------- Carousel (novelties / trainers / news) ----------
document.querySelectorAll('[data-carousel]').forEach(function(carousel){
  var track = carousel.querySelector('.carousel-track');
  var prev = carousel.querySelector('[data-carousel-prev]');
  var next = carousel.querySelector('[data-carousel-next]');
  if(!track || !prev || !next) return;
  var isAuto = carousel.getAttribute('data-carousel') === 'novel' || carousel.getAttribute('data-carousel') === 'trainer' || carousel.getAttribute('data-carousel') === 'price' || carousel.getAttribute('data-carousel') === 'news';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){ track.style.scrollBehavior = 'auto'; }

  var step = function(){
    // шаг = ширина одной карточки + отступ
    var first = track.children[0];
    var cardW = first ? first.getBoundingClientRect().width : 0;
    return cardW ? cardW + 24 : 0;
  };
  var maxScroll = function(){ return track.scrollWidth - track.clientWidth; };
  var scrollByStep = function(dir){
    var target = track.scrollLeft + dir * step();
    target = Math.max(0, Math.min(target, maxScroll()));
    track.scrollTo({left: target, behavior:'smooth'});
  };
  next.addEventListener('click', function(){ scrollByStep(1); resetAuto(); });
  prev.addEventListener('click', function(){ scrollByStep(-1); resetAuto(); });
  // по краям — бесшовный перескок в начало/конец
  track.addEventListener('scroll', function(){
    if(track.scrollLeft >= maxScroll() - 4){
      setTimeout(function(){ track.scrollTo({left:0, behavior:'smooth'}); }, 1200);
    }
  });

  // авто-прокрутка ("Новинки", "Тренеры", "Абонементы")
  var autoDelay = carousel.getAttribute('data-carousel') === 'price' ? 6500 : 3800;
  var autoTimer = null;
  function resetAuto(){
    if(!isAuto || reduced) return;
    if(autoTimer) clearInterval(autoTimer);
    autoTimer = setInterval(function(){ scrollByStep(1); }, autoDelay);
  }
  resetAuto();
});

// ---------- Modal: "Узнать больше" (novelties) ----------
var modal = document.getElementById('novelModal');
var modalBody = document.getElementById('novelModalBody');
var modalClose = document.getElementById('novelModalClose');
var modalOverlay = document.getElementById('novelModalOverlay');

function openNovelModal(card){
  var img = card.querySelector('.card-img img'),
      tag = card.querySelector('.tag'),
      title = card.querySelector('h3'),
      brief = card.querySelector('p'),
      desc = card.getAttribute('data-desc') || '';
  modalBody.innerHTML =
    '<div class="modal-media"><img src="' + img.getAttribute('src') + '" alt="' + (img.getAttribute('alt')||'') + '">' +
    '<span class="modal-tag">' + tag.textContent + '</span></div>' +
    '<div class="modal-info">' +
      '<h3 class="modal-title">' + title.textContent + '</h3>' +
      '<p class="modal-brief">' + brief.textContent + '</p>' +
      '<p class="modal-desc">' + desc + '</p>' +
      '<a href="#pricing" class="btn btn-lime modal-btn" data-modal-close>Записаться</a>' +
    '</div>';
  modal.classList.add('open');
  document.body.classList.add('no-scroll');
  setTimeout(function(){ modal.classList.add('show'); }, 20);
}
function closeNovelModal(){
  modal.classList.remove('show');
  document.body.classList.remove('no-scroll');
  setTimeout(function(){ modal.classList.remove('open'); }, 300);
}
function wireModalClose(el){
  if(el) el.addEventListener('click', closeNovelModal);
}
document.addEventListener('click', function(e){
  if(e.target.closest('[data-modal-close]')) closeNovelModal();
});
document.querySelectorAll('[data-novel]').forEach(function(btn){
  btn.addEventListener('click', function(){
    var card = btn.closest('.card');
    if(card) openNovelModal(card);
  });
});
wireModalClose(modalClose);
wireModalClose(modalOverlay);
if(modal) modal.addEventListener('click', function(e){
  if(e.target === modal) closeNovelModal();
});
window.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && modal && modal.classList.contains('open')) closeNovelModal();
});

// ---------- Modal: "Записаться к тренеру" (trainers) ----------
var tModal = document.getElementById('trainerModal');
var tModalBody = document.getElementById('trainerModalBody');
var tModalClose = document.getElementById('trainerModalClose');
var tModalOverlay = document.getElementById('trainerModalOverlay');

function openTrainerModal(trainer){
  var img = trainer.querySelector('.trainer-img img'),
      name = trainer.querySelector('h3'),
      role = trainer.querySelector('.trainer-role'),
      desc = trainer.getAttribute('data-desc') || '';
  tModalBody.innerHTML =
    '<div class="modal-media"><img src="' + img.getAttribute('src') + '" alt="' + (img.getAttribute('alt')||'') + '">' +
    '<span class="modal-tag">' + role.textContent + '</span></div>' +
    '<div class="modal-info">' +
      '<h3 class="modal-title">' + name.textContent + '</h3>' +
      '<p class="modal-brief">' + role.textContent + '</p>' +
      '<p class="modal-desc">' + desc + '</p>' +
      '<a href="#pricing" class="btn btn-lime modal-btn" data-modal-close>Записаться на тренировку</a>' +
    '</div>';
  tModal.classList.add('open');
  document.body.classList.add('no-scroll');
  setTimeout(function(){ tModal.classList.add('show'); }, 20);
}
function closeTrainerModal(){
  tModal.classList.remove('show');
  document.body.classList.remove('no-scroll');
  setTimeout(function(){ tModal.classList.remove('open'); }, 300);
}
document.querySelectorAll('[data-trainer]').forEach(function(btn){
  btn.addEventListener('click', function(){
    var trainer = btn.closest('.trainer');
    if(trainer) openTrainerModal(trainer);
  });
});
if(tModalClose) tModalClose.addEventListener('click', closeTrainerModal);
if(tModalOverlay) tModalOverlay.addEventListener('click', closeTrainerModal);

// ---------- Modal: "Узнать больше" (pricing) ----------
var pModal = document.getElementById('priceModal');
var pModalBody = document.getElementById('priceModalBody');
var pModalClose = document.getElementById('priceModalClose');
var pModalOverlay = document.getElementById('priceModalOverlay');

function openPriceModal(price){
  var name = price.querySelector('.price-name'),
      dur = price.querySelector('.price-dur'),
      rows = price.querySelectorAll('.price-row'),
      list = price.querySelectorAll('.price-list li'),
      desc = price.getAttribute('data-desc') || '',
      badge = price.getAttribute('data-badge') || '',
      imgSrc = price.getAttribute('data-img') || '';
  var listHtml = Array.prototype.map.call(list, function(li){
    return '<li>' + li.textContent + '</li>';
  }).join('');
  var rowsHtml = Array.prototype.map.call(rows, function(r){
    var span = r.querySelector('span'), b = r.querySelector('b');
    return '<div class="price-row"><span>' + span.textContent + '</span><b>' + b.textContent + '</b></div>';
  }).join('');
  pModalBody.innerHTML =
    '<div class="modal-media"><img src="' + imgSrc + '" alt="' + name.textContent + '">' +
    (badge ? '<span class="modal-tag">' + badge + '</span>' : '') + '</div>' +
    '<div class="modal-info">' +
      '<h3 class="modal-title">' + name.textContent + '</h3>' +
      '<p class="modal-brief">' + dur.textContent + '</p>' +
      (rowsHtml ? '<div class="modal-prices">' + rowsHtml + '</div>' : '') +
      '<p class="modal-desc">' + desc + '</p>' +
      '<ul class="modal-list">' + listHtml + '</ul>' +
      '<a href="#top" class="btn btn-lime modal-btn" data-modal-close>Записаться в клуб</a>' +
    '</div>';
  pModal.classList.add('open');
  document.body.classList.add('no-scroll');
  setTimeout(function(){ pModal.classList.add('show'); }, 20);
}
function closePriceModal(){
  pModal.classList.remove('show');
  document.body.classList.remove('no-scroll');
  setTimeout(function(){ pModal.classList.remove('open'); }, 300);
}
document.querySelectorAll('[data-price]').forEach(function(btn){
  btn.addEventListener('click', function(){
    var price = btn.closest('.price');
    if(price) openPriceModal(price);
  });
});
if(pModalClose) pModalClose.addEventListener('click', closePriceModal);
if(pModalOverlay) pModalOverlay.addEventListener('click', closePriceModal);
window.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && pModal && pModal.classList.contains('open')) closePriceModal();
});

// ---------- News: детальная новость + каталог "Все новости" ----------
var newsCards = Array.prototype.slice.call(document.querySelectorAll('.news-card'));
var nModal = document.getElementById('newsModal');
var nBody = document.getElementById('newsModalBody');
var nClose = document.getElementById('newsClose');
var nOverlay = document.getElementById('newsOverlay');
var allModal = document.getElementById('newsAllModal');
var allList = document.getElementById('newsAllList');
var allClose = document.getElementById('newsAllClose');
var allOverlay = document.getElementById('newsAllOverlay');
var allBtn = document.getElementById('newsAllBtn');

function newsData(card){
  return {
    img: card.getAttribute('data-img') || (card.querySelector('.card-img img') || {src:''}).src,
    cat: card.getAttribute('data-cat') || '',
    title: card.querySelector('h3').textContent,
    desc: card.getAttribute('data-desc') || ''
  };
}
function openNews(n){
  nBody.innerHTML =
    '<div class="modal-media"><img src="' + n.img + '" alt="' + n.title + '">' +
    '<span class="modal-tag">' + n.cat + '</span></div>' +
    '<div class="modal-info">' +
      '<div class="news-cat modal-cat">' + n.cat + '</div>' +
      '<h3 class="modal-title">' + n.title + '</h3>' +
      '<p class="modal-desc">' + n.desc + '</p>' +
      '<a href="#pricing" class="btn btn-lime modal-btn" data-modal-close>Записаться в клуб</a>' +
    '</div>';
  nModal.classList.add('open');
  document.body.classList.add('no-scroll');
  setTimeout(function(){ nModal.classList.add('show'); }, 20);
}
function closeNews(){
  nModal.classList.remove('show');
  document.body.classList.remove('no-scroll');
  setTimeout(function(){ nModal.classList.remove('open'); }, 300);
}
// каталог "Все новости"
function openNewsAll(){
  allList.innerHTML = newsCards.map(function(c, i){
    var d = newsData(c);
    return '<button class="catalog-item" data-catalog-open data-n="' + i + '" style="animation-delay:' + (i * 70) + 'ms">' +
      '<img src="' + d.img + '" alt="">' +
      '<span class="catalog-item-body"><span class="catalog-item-cat">' + d.cat + '</span>' +
      '<span class="catalog-item-title">' + d.title + '</span></span>' +
    '</button>';
  }).join('');
  allModal.classList.add('open');
  document.body.classList.add('no-scroll');
  setTimeout(function(){ allModal.classList.add('show'); }, 20);
}
function closeNewsAll(){
  allModal.classList.remove('show');
  document.body.classList.remove('no-scroll');
  setTimeout(function(){ allModal.classList.remove('open'); }, 300);
}
newsCards.forEach(function(c){
  c.addEventListener('click', function(){ openNews(newsData(c)); });
});
if(allBtn) allBtn.addEventListener('click', openNewsAll);
if(nClose) nClose.addEventListener('click', closeNews);
if(nOverlay) nOverlay.addEventListener('click', closeNews);
if(allClose) allClose.addEventListener('click', closeNewsAll);
if(allOverlay) allOverlay.addEventListener('click', closeNewsAll);
// выбор новости из каталога
if(allList) allList.addEventListener('click', function(e){
  var item = e.target.closest('[data-catalog-open]');
  if(!item) return;
  var idx = parseInt(item.getAttribute('data-n'), 10);
  var card = newsCards[idx];
  if(card){ closeNewsAll(); setTimeout(function(){ openNews(newsData(card)); }, 250); }
});
window.addEventListener('keydown', function(e){
  if(e.key !== 'Escape') return;
  if(nModal && nModal.classList.contains('open')) closeNews();
  if(allModal && allModal.classList.contains('open')) closeNewsAll();
});

// ---------- CTA: reveal при скролле + подсветка за курсором ----------
var cta = document.getElementById('cta');
var ctaGlow = cta ? cta.querySelector('.cta-glow') : null;
if(cta){
  var ctaOn = function(){
    var r = cta.getBoundingClientRect();
    if(r.top < window.innerHeight * 0.85 && r.bottom > 0){
      cta.classList.add('is-visible');
      window.removeEventListener('scroll', ctaOn);
    }
  };
  window.addEventListener('scroll', ctaOn, {passive:true});
  ctaOn();
}
if(ctaGlow){
  cta.addEventListener('mousemove', function(e){
    var r = cta.getBoundingClientRect();
    var x = ((e.clientX - r.left) / r.width) * 100;
    var y = ((e.clientY - r.top) / r.height) * 100;
    ctaGlow.style.background = 'radial-gradient(circle at ' + x + '% ' + y + '%, rgba(255,255,255,.6), transparent 55%)';
    ctaGlow.classList.add('on');
  });
  cta.addEventListener('mouseleave', function(){ ctaGlow.classList.remove('on'); });
}
// плавное усиление подсветки при движении
if(ctaGlow){ ctaGlow.style.transition = 'background .25s ease,opacity .4s'; }

// ---------- Footer: год, часы, подписка ----------
var footYear = document.getElementById('footYear');
if(footYear) footYear.textContent = new Date().getFullYear();

var footClock = document.getElementById('footerClock');
if(footClock){
  var pad2 = function(n){ return (n < 10 ? '0' : '') + n; };
  var tickClock = function(){
    var d = new Date();
    footClock.innerHTML = '<span class="clock-dot"></span><span>' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + '</span><span>Печора</span>';
  };
  tickClock();
  setInterval(tickClock, 30000);
}

// ---------- Scroll to top ----------
var toTop = document.getElementById('toTop');
if(toTop){
  var onScrollToTop = function(){
    toTop.classList.toggle('is-visible', window.scrollY > 500);
  };
  window.addEventListener('scroll', onScrollToTop, {passive:true});
  onScrollToTop();
  toTop.addEventListener('click', function(){
    window.scrollTo({top:0, behavior:'smooth'});
  });
}

// ---------- Scroll reveal (нижние секции по мере появления) ----------
(function(){
  var groups = document.querySelectorAll('[data-reveal-group]');
  if(!groups.length) return;
  function activate(group){
    var items = group.querySelectorAll('[data-reveal]');
    Array.prototype.forEach.call(items, function(el, i){
      el.style.transitionDelay = (i * 0.1) + 's';
      setTimeout(function(){ el.classList.add('in'); }, i * 100);
    });
  }
  if('IntersectionObserver' in window){
    var obs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          activate(en.target);
          obs.unobserve(en.target);
        }
      });
    }, {threshold:0.12});
    groups.forEach(function(g){ obs.observe(g); });
  } else {
    groups.forEach(function(g){ activate(g); });
  }
})();
