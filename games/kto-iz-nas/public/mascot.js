// шуми живёт в любом месте страницы с data-mascot, значение атрибута задаёт его любимое действие
const Shumi = (() => {
  let drawn = 0;
  const art = id => `
<svg class="mascot" viewBox="-50 -60 320 270" aria-hidden="true">
  <path class="prop prop-heart" d="M231 44c-14-9-22-17-22-26 0-6 5-10 10-10 5 0 9 3 12 8 3-5 7-8 12-8 5 0 10 4 10 10 0 9-8 17-22 26Z" pathLength="1" fill="none" stroke="#e78362" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="prop-zzz" fill="none" stroke="#8e769d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    <path class="prop" d="M150 40h11l-11 13h11"/>
    <path class="prop" d="M168 14h14l-14 16h14"/>
    <path class="prop" d="M190-16h18l-18 20h18"/>
  </g>
  <g class="prop prop-bubble">
    <path d="M160-48h40a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-26l-12 12 2-12h-4a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" fill="white" stroke="#30342f" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M171-35c0-5 3-8 8-8s8 3 8 7c0 5-8 6-8 11" fill="none" stroke="#30342f" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M197-42v13" stroke="#e78362" stroke-width="4" stroke-linecap="round"/>
    <circle cx="179" cy="-17" r="2.3" fill="#30342f"/><circle cx="197" cy="-17" r="2.3" fill="#e78362"/>
  </g>
  <g class="prop prop-banana" fill="#f3be63" stroke="#30342f" stroke-width="3" stroke-linejoin="round">
    <path d="M150 189c-6-4-9-10-8-16 5 4 8 9 10 15Z"/>
    <path d="M163 188c1-7 4-12 10-15 0 7-3 12-8 16Z"/>
    <path d="M138 194c12-10 28-11 38-1-12-3-26-2-38 1Z"/>
  </g>
  <g class="prop prop-paper">
    <g transform="rotate(6 224 35)">
      <rect x="198" y="4" width="52" height="62" rx="3" fill="white" stroke="#30342f" stroke-width="3"/>
      <g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <path class="paint-line paint-ground" d="M203 57h42" pathLength="1" stroke="#3f7b7e"/>
        <path class="paint-line paint-house" d="M207 56V41l11-9 11 9v15Zm8 0v-7h6v7" pathLength="1" stroke="#e78362"/>
        <path class="paint-line paint-sun" d="M233 18a6 6 0 1 0 12 0a6 6 0 1 0-12 0m6-11v-2m9 13h2m-4-8 2-2" pathLength="1" stroke="#e6a93a"/>
      </g>
    </g>
  </g>
  <g class="prop prop-garden">
    <path class="garden-stem" d="M250 176c0-12-4-22 1-38" pathLength="1" fill="none" stroke="#3f7b7e" stroke-width="3.5" stroke-linecap="round"/>
    <path class="garden-leaf" d="M250 162c-9-1-13-6-13-11 7 0 12 4 13 11Zm1-8c7-3 12-1 14 4-6 2-11 1-14-4Z" fill="#7fb59f" stroke="#30342f" stroke-width="2.2" stroke-linejoin="round"/>
    <g class="garden-bloom" fill="#f3be63" stroke="#30342f" stroke-width="2">
      <circle cx="251" cy="128" r="5.5"/><circle cx="260" cy="135" r="5.5"/><circle cx="256" cy="145" r="5.5"/><circle cx="246" cy="145" r="5.5"/><circle cx="242" cy="135" r="5.5"/>
      <circle cx="251" cy="138" r="5" fill="#e78362"/>
    </g>
    <path d="M236 176h29l-4 20h-21Z" fill="#e78362" stroke="#30342f" stroke-width="3" stroke-linejoin="round"/>
    <path d="M234 176h33" stroke="#30342f" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="prop-drops" fill="#6fb3d2">
    <ellipse class="prop" cx="249" cy="96" rx="2.6" ry="3.8"/>
    <ellipse class="prop" cx="252" cy="96" rx="2.6" ry="3.8"/>
    <ellipse class="prop" cx="246" cy="96" rx="2.6" ry="3.8"/>
  </g>
  <g class="prop-hearts" fill="#e78362" stroke="#30342f" stroke-width="2" stroke-linejoin="round">
    <path class="prop" d="M40 22c-7-5-11-9-11-13 0-3 2-5 5-5 2 0 4 1 6 4 2-3 4-4 6-4 3 0 5 2 5 5 0 4-4 8-11 13Z"/>
    <path class="prop" d="M22 52c-5-4-8-7-8-10 0-2 2-4 4-4 2 0 3 1 4 3 1-2 2-3 4-3 2 0 4 2 4 4 0 3-3 6-8 10Z"/>
  </g>
  <g class="prop-notes" transform="translate(-40 -6)" fill="#8e769d" stroke="#8e769d" stroke-width="3" stroke-linecap="round">
    <g class="prop"><path d="M58 92V76c5 1 9 4 9 9" fill="none"/><circle cx="54" cy="92" r="4.5" stroke="none"/></g>
    <g class="prop"><path d="M36 66V50l12-3v16" fill="none"/><circle cx="32" cy="66" r="4.5" stroke="none"/><circle cx="44" cy="63" r="4.5" stroke="none"/></g>
    <g class="prop"><path d="M60 40V24c5 1 9 4 9 9" fill="none"/><circle cx="56" cy="40" r="4.5" stroke="none"/></g>
  </g>
  <g class="mascot-body">
    <g class="mascot-legs" fill="none" stroke="#30342f" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <path class="mascot-leg-left" d="M78 151 Q75 164 68 171 H59"/>
      <path class="mascot-leg-right" d="M132 151 Q137 164 145 171 H154"/>
    </g>
    <g class="mascot-top">
      <path class="mascot-arm-left" d="M54 112c-18 4-23 15-28 24" fill="none" stroke="#30342f" stroke-width="4.5" stroke-linecap="round"/>
      <g class="mascot-arm-right">
        <g class="prop prop-balloon" transform="translate(-12 0)">
          <path d="M193 66c10-18 4-34 40-62" fill="none" stroke="#30342f" stroke-width="2"/>
          <ellipse class="prop-balloon-skin" cx="238" cy="-16" rx="18" ry="22" fill="#e78362" stroke="#30342f" stroke-width="3"/>
          <path class="prop-balloon-skin" d="M232 5h12l-6 7Z" fill="#e78362" stroke="#30342f" stroke-width="2.5" stroke-linejoin="round"/>
          <path class="prop-balloon-skin" d="M229-25c2-5 5-8 9-9" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
          <path class="prop prop-pop" d="M259-16h4m-50 0h-4m42-18 4-4m-38 4-4-4m38 32 4 4m-38-4-4 4" fill="none" stroke="#f3be63" stroke-width="4" stroke-linecap="round"/>
        </g>
        <path d="M161 108c15-4 24-16 27-33m-9 2 9-2 5-9" fill="none" stroke="#30342f" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <g class="prop prop-can">
          <path d="M187 58c-6-9 6-15 11-6" fill="none" stroke="#30342f" stroke-width="3" stroke-linecap="round"/>
          <path d="M219 64l13-7" stroke="#30342f" stroke-width="4" stroke-linecap="round"/>
          <rect x="193" y="56" width="27" height="20" rx="5" fill="#3f7b7e" stroke="#30342f" stroke-width="3"/>
        </g>
        <g class="prop prop-phone">
          <rect x="182" y="38" width="22" height="34" rx="5" fill="#30342f"/>
          <rect class="phone-screen" x="185" y="42" width="16" height="24" rx="2.5" fill="#9fc8b6"/>
        </g>
        <g class="prop prop-pencil">
          <path d="M184 77l2-3" stroke="#e78362" stroke-width="8"/>
          <path d="M186 74l17-25" stroke="#f3be63" stroke-width="8"/>
          <path d="M206.3 51.2 208 41.5l-8.3 5.3Z" fill="#f2d6b0" stroke="#30342f" stroke-width="2" stroke-linejoin="round"/>
        </g>
      </g>
      <defs><clipPath id="${id}"><path d="M58 139c-20-10-27-29-22-47-7-19 2-34 19-39-2-24 14-38 33-30 9-21 33-21 42-1 23-5 40 11 35 31 21 7 28 24 18 42 8 22-5 42-25 47-20 18-77 18-100-3Z"/></clipPath></defs>
      <path d="M58 139c-20-10-27-29-22-47-7-19 2-34 19-39-2-24 14-38 33-30 9-21 33-21 42-1 23-5 40 11 35 31 21 7 28 24 18 42 8 22-5 42-25 47-20 18-77 18-100-3Z" fill="#ee9878"/>
      <g clip-path="url(#${id})">
        <path d="M196 60c-6 50-40 92-110 100 30 14 80 12 120-20Z" fill="#d9775b"/>
        <path d="M54 66c4-14 14-22 26-24m28-16c8-6 18-7 26-2" fill="none" stroke="#fbc3ab" stroke-width="5" stroke-linecap="round"/>
      </g>
      <g clip-path="url(#${id})">
        <path d="M10 94c50 40 150 40 210-6v11c-60 46-160 46-210 6Z" fill="#3f7b7e"/>
        <path d="M10 100c50 40 150 40 210-6v5c-60 46-160 46-210 6Z" fill="#2f6466"/>
        <path d="M10 94c50 40 150 40 210-6M10 105c50 40 150 40 210-6" fill="none" stroke="#30342f" stroke-width="3"/>
      </g>
      <path d="M58 139c-20-10-27-29-22-47-7-19 2-34 19-39-2-24 14-38 33-30 9-21 33-21 42-1 23-5 40 11 35 31 21 7 28 24 18 42 8 22-5 42-25 47-20 18-77 18-100-3Z" fill="none" stroke="#30342f" stroke-width="4.5" stroke-linejoin="round"/>
      <g class="mascot-scarf" transform="translate(6 -22)" fill="#3f7b7e" stroke="#30342f" stroke-width="3" stroke-linejoin="round">
        <path class="scarf-tail scarf-tail-back" d="M84 151c4 8 8 15 14 21l7-6c-5-5-9-11-12-18Z"/>
        <path class="scarf-tail scarf-tail-front" d="M75 151c-3 9-4 18-3 27l9 1c0-9 1-17 3-26Z"/>
        <path d="M80 179h-9" fill="none" stroke-width="2"/>
        <ellipse cx="80" cy="148" rx="8.5" ry="7"/>
      </g>
      <g class="mascot-eyes">
        <ellipse cx="85" cy="81" rx="18" ry="24" fill="#fffaf1" stroke="#30342f" stroke-width="3.5"/>
        <ellipse cx="129" cy="78" rx="18" ry="24" fill="#fffaf1" stroke="#30342f" stroke-width="3.5"/>
        <g class="mascot-gaze">
          <g class="mascot-pupils" fill="#30342f">
            <ellipse cx="90" cy="84" rx="6" ry="10"/>
            <ellipse cx="134" cy="81" rx="6" ry="10"/>
            <circle cx="92.5" cy="79" r="2.4" fill="white"/><circle cx="136.5" cy="76" r="2.4" fill="white"/>
          </g>
        </g>
      </g>
      <path class="prop mascot-closed" d="M70 84c10 7 20 7 30 0m14-3c10 7 20 7 30 0" fill="none" stroke="#30342f" stroke-width="4" stroke-linecap="round"/>
      <path class="prop mascot-happy" d="M72 87c6-9 20-9 26 0m16-3c6-9 20-9 26 0" fill="none" stroke="#30342f" stroke-width="4.5" stroke-linecap="round"/>
      <path class="prop mascot-dizzy" d="M78 74l14 14m0-14-14 14m44-17 14 14m0-14-14 14" fill="none" stroke="#30342f" stroke-width="4.5" stroke-linecap="round"/>
      <path class="mascot-smile" d="M99 113c7 5 15 4 20-2" fill="none" stroke="#30342f" stroke-width="4" stroke-linecap="round"/>
      <ellipse class="prop mascot-wow" cx="109" cy="114" rx="5" ry="6.5" fill="#30342f"/>
      <g class="prop mascot-blush-big" fill="#e0705a" fill-opacity=".55"><ellipse cx="68" cy="106" rx="11" ry="6"/><ellipse cx="151" cy="102" rx="11" ry="6"/></g>
      <path class="prop mascot-blush" d="M64 104h10m70-4h10" stroke="#e0705a" stroke-width="4" stroke-linecap="round"/>
      <g class="prop-confetti">
        <rect class="prop" x="104" y="109" width="10" height="10" rx="2" fill="#f3be63" style="--dx:-119px;--dy:-48px;--r:240deg"/>
        <rect class="prop" x="104" y="109" width="10" height="10" rx="2" fill="#3f7b7e" style="--dx:-68px;--dy:-96px;--r:-200deg"/>
        <circle class="prop" cx="109" cy="114" r="5.5" fill="#e78362" style="--dx:-17px;--dy:-112px;--r:0deg"/>
        <rect class="prop" x="104" y="109" width="10" height="10" rx="2" fill="#8e769d" style="--dx:42px;--dy:-104px;--r:180deg"/>
        <circle class="prop" cx="109" cy="114" r="5.5" fill="#f3be63" style="--dx:93px;--dy:-72px;--r:0deg"/>
        <rect class="prop" x="104" y="109" width="10" height="10" rx="2" fill="#e78362" style="--dx:136px;--dy:-24px;--r:-260deg"/>
        <circle class="prop" cx="109" cy="114" r="5.5" fill="#3f7b7e" style="--dx:-144px;--dy:8px;--r:0deg"/>
        <rect class="prop" x="104" y="109" width="10" height="10" rx="2" fill="#8e769d" style="--dx:119px;--dy:24px;--r:300deg"/>
      </g>
      <g class="prop prop-stars" transform="translate(110 2) scale(1 .4)">
        <g class="prop-stars-ring" fill="#f3be63" stroke="#30342f" stroke-width="2.5" stroke-linejoin="round">
          <path d="M0-10 3-3l7 3-7 3-3 7-3-7-7-3 7-3Z" transform="translate(52 0) scale(1.2 2.6)"/>
          <path d="M0-10 3-3l7 3-7 3-3 7-3-7-7-3 7-3Z" transform="translate(-26 45) scale(1.2 2.6)"/>
          <path d="M0-10 3-3l7 3-7 3-3 7-3-7-7-3 7-3Z" transform="translate(-26 -45) scale(1.2 2.6)"/>
        </g>
      </g>
    </g>
  </g>
  <g class="prop prop-die">
    <rect x="100" y="-18" width="26" height="26" rx="6" fill="white" stroke="#30342f" stroke-width="3.5"/>
    <g fill="#e78362"><circle cx="107" cy="-11" r="2.4"/><circle cx="113" cy="-5" r="2.4"/><circle cx="119" cy="1" r="2.4"/></g>
  </g>
  <g class="prop prop-friend">
    <path class="prop-friend-arm" d="M-10 170c-8-3-11-9-12-16" fill="none" stroke="#30342f" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M8 150c-2-7 0-12 4-14" fill="none" stroke="#30342f" stroke-width="3" stroke-linecap="round"/>
    <path d="M12 136c7-3 11 0 12 6-7 2-11 0-12-6Z" fill="#3f7b7e" stroke="#30342f" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="8" cy="169" r="19" fill="#f3be63" stroke="#30342f" stroke-width="3.5"/>
    <circle cx="3" cy="165" r="2.8" fill="#30342f"/><circle cx="15" cy="165" r="2.8" fill="#30342f"/>
    <path d="M4 173c3 3 6 3 9 0" fill="none" stroke="#30342f" stroke-width="2.5" stroke-linecap="round"/>
  </g>
</svg>`;
  const labels = { ru: 'Пощекотать Шуми', en: 'Tickle Shumy', kk: 'Шумиді қытықтау' };
  const actions = {
    wave: 1300, jump: 900, look: 2000, spin: 1100, salto: 1600, dance: 1800, giggle: 900,
    draw: 2600, peek: 3000, sleep: 3600, sneeze: 1800, huh: 1900, balloon: 3200,
    bonk: 2400, fall: 3000, paint: 3400, water: 3600, shy: 2600, phone: 3000, sing: 3000,
  };
  const touchActions = ['fall', 'bonk', 'giggle', 'spin', 'sneeze'];
  const eyesBusy = ['giggle', 'sleep', 'sneeze', 'bonk', 'fall', 'shy', 'sing', 'paint', 'phone'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const between = (min, max) => min + Math.random() * (max - min);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function syncMotion() {
    document.documentElement.dataset.motion = reducedMotion.matches || document.hidden ? 'off' : 'on';
  }
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();

  function wake(badge) {
    badge.innerHTML = art(`shumi-body-${++drawn}`);
    badge.setAttribute('aria-label', labels[document.documentElement.lang] ?? labels.ru);
    const gaze = badge.querySelector('.mascot-gaze');
    let lastAction = '';
    let lastTouch = -Infinity;
    let touched = false;
    let actionTimer = 0;
    const canMove = () => !reducedMotion.matches && !document.hidden && badge.checkVisibility();

    function play(action) {
      if (!canMove()) return;
      clearTimeout(actionTimer);
      // повтор того же действия должен начаться заново
      badge.removeAttribute('data-act');
      void badge.offsetWidth;
      badge.dataset.act = action;
      lastAction = action;
      actionTimer = setTimeout(() => badge.removeAttribute('data-act'), actions[action]);
    }

    (function idle() {
      setTimeout(() => {
        const mood = badge.dataset.mascot;
        if (!badge.dataset.act) play(pick([mood, mood, mood, 'wave', 'jump']));
        idle();
      }, between(4000, 7000));
    })();
    (function blink() {
      setTimeout(() => {
        if (canMove() && !eyesBusy.includes(badge.dataset.act)) {
          badge.classList.add('is-blinking');
          setTimeout(() => badge.classList.remove('is-blinking'), 220);
        }
        blink();
      }, between(1800, 4800));
    })();

    badge.addEventListener('click', () => {
      const now = performance.now();
      if (['fall', 'bonk'].includes(badge.dataset.act) || now - lastTouch < 500) return;
      lastTouch = now;
      play(touched ? pick(touchActions.filter(action => action !== lastAction)) : 'fall');
      touched = true;
    });
    window.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !canMove()) return;
      const box = badge.getBoundingClientRect();
      const dx = event.clientX - box.left - box.width / 2;
      const dy = event.clientY - box.top - box.height * .52;
      const distance = Math.max(Math.hypot(dx, dy), 1);
      const reach = Math.min(distance / 60, 1) * 7;
      gaze.style.transform = `translate(${(dx / distance * reach).toFixed(1)}px, ${(dy / distance * reach * .8).toFixed(1)}px)`;
    }, { passive: true });
    badge.addEventListener('mascot-mood', event => play(event.detail));
    setTimeout(() => play(badge.dataset.mascot), 600);
  }

  function mood(badge, action) {
    if (badge.dataset.mascot === action) return;
    badge.dataset.mascot = action;
    badge.dispatchEvent(new CustomEvent('mascot-mood', { detail: action }));
  }

  // к этому моменту tv.js и play.js уже добавили экраны режимов
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-mascot]').forEach(wake));

  return { mood };
})();
