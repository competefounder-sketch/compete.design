'use strict';

(() => {
  const root = document.documentElement;
  const url = new URL(location.href);
  const loginPage = url.pathname.endsWith('/login.html');
  const passage = url.searchParams.get('login-transition');
  const traversal = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = () => !reduced.matches && typeof Element.prototype.animate === 'function';
  const isHomeReturn = !loginPage && (passage === 'return' ||
    (traversal && history.state?.competeFrame === 'home'));

  // Run before the first paint on a fresh document, as well as on a history reload.
  if (isHomeReturn && canAnimate()) root.classList.add('login-transit');
  if (passage === 'enter' || passage === 'return') url.searchParams.delete('login-transition');
  if (isHomeReturn && url.searchParams.has('theme')) {
    try {
      const theme = localStorage.getItem('compete-theme');
      if (theme === 'light' || theme === 'dark') url.searchParams.set('theme', theme);
    } catch {}
  }
  let state = history.state;
  if (loginPage && passage === 'enter' && document.referrer) {
    const previous = new URL(document.referrer);
    const home = new URL('./', url);
    if (previous.origin === home.origin &&
        [home.pathname, home.pathname + 'index.html'].includes(previous.pathname)) {
      state = {...state, competeFrame:'login'};
    }
  }
  if (state !== history.state || url.href !== location.href) history.replaceState(state, '', url);

  document.addEventListener('DOMContentLoaded', () => {
    const frame = document.querySelector('.login-frame');
    const header = document.querySelector('.header-login');
    const back = document.querySelector('.flow-back');
    const spectrum = '.login-mark.mark-spectrum';
    const duration = 740;
    const animations = [];
    let busy = false;
    let sequence = 0;

    function animate(element, keys, timing) {
      const animation = element.animate(keys, {fill:'both', ...timing});
      animations.push(animation);
      return animation;
    }

    function cancelAnimations() {
      for (const animation of animations.splice(0)) animation.cancel();
    }

    function syncColor(mark) {
      const cycle = mark?.getAnimations?.().find(a => a.animationName === 'login-rainbow');
      if (cycle) cycle.currentTime = Date.now() % 4900;
    }

    function syncFrame() {
      syncColor(frame.querySelector(spectrum));
      const surface = frame.querySelector('.frame-surface');
      const reflection = surface.getAnimations?.({subtree:true}).find(a => a.animationName === 'panel-reflections');
      if (reflection) reflection.currentTime = Date.now() % reflection.effect.getTiming().duration;
    }

    function resetHome() {
      root.classList.remove('login-transit');
      cancelAnimations();
      busy = false;
      syncColor(header.querySelector(spectrum));
    }

    async function moveHome(reverse, link = header) {
      root.classList.add('login-transit');
      cancelAnimations();
      const timing = {duration, direction:reverse ? 'reverse' : 'normal'};
      const headerBounds = header.getBoundingClientRect();
      // If the header has scrolled away, let both marks emerge from the chosen CTA.
      const headerOffscreen = headerBounds.bottom <= 0 || headerBounds.top >= innerHeight;
      const origin = link !== header && headerOffscreen ? link.getBoundingClientRect() : null;
      for (const pin of frame.querySelectorAll('.frame-pin')) {
        const mark = pin.querySelector('.login-mark');
        const source = header.querySelector(mark.matches(spectrum) ? '.mark-spectrum' : '.mark-ink');
        const start = source.getBoundingClientRect();
        const end = pin.getBoundingClientRect();
        const sourceRect = origin || start;
        const side = mark.matches(spectrum) ? 1 : -1;
        const startX = sourceRect.left + sourceRect.width / 2 + (origin ? side * start.width : 0);
        const startY = sourceRect.top + sourceRect.height / 2;
        const x = startX - end.left - end.width / 2;
        const y = startY - end.top - end.height / 2;
        const from = 'translate(' + x + 'px,' + y + 'px) scale(' + start.width / end.width + ')';
        const corner = getComputedStyle(mark).transform;
        animate(pin, [
          {transform:from,easing:'cubic-bezier(.38,.04,.18,1)'},
          {transform:'translate(0px,0px) scale(1)'}
        ], timing);
        animate(mark, [
          {transform:'rotate(0deg)',opacity:origin ? 0 : 1,easing:'cubic-bezier(.26,.65,.25,1)'},
          {transform:corner,opacity:1,offset:290/duration}, {transform:corner,opacity:1}
        ], timing);
      }
      animate(frame.querySelector('.frame-surface'), [
        {opacity:0, transform:'scale(.93)'},
        {opacity:0, transform:'scale(.93)', offset:.28, easing:'cubic-bezier(.2,.65,.28,1)'},
        {opacity:1, transform:'scale(1)'}
      ], timing);
      syncFrame();
      for (const element of document.querySelectorAll('.topbar,.shell,footer,.cursor-light,.glow,.grid-reactions')) {
        animate(element, [{opacity:1,easing:'ease-out'}, {opacity:0,offset:320/duration}, {opacity:0}], timing);
      }
      await Promise.all(animations.map(a => a.finished));
    }

    async function returnHome() {
      const id = ++sequence;
      busy = true;
      if (canAnimate()) {
        root.classList.add('login-transit');
        await document.fonts.ready;
        await new Promise(requestAnimationFrame);
        if (id !== sequence) return;
        // History can restore an old scroll position after pageshow. Measure the real
        // header now, including after a phone rotation or a visit from the footer.
        window.scrollTo({top:0,behavior:'instant'});
        try { await moveHome(true); } catch {}
      }
      if (id !== sequence) return;
      resetHome();
      header.focus({preventScroll:true});
    }

    function ordinaryClick(event) {
      return !event.defaultPrevented && event.button === 0 && !event.metaKey &&
        !event.ctrlKey && !event.shiftKey && !event.altKey;
    }

    if (header) {
      syncColor(header.querySelector(spectrum));
      document.addEventListener('click', async event => {
        const link = event.target.closest?.('a[href]');
        if (!link || !ordinaryClick(event) || link.target || link.hasAttribute('download')) return;
        const target = new URL(link.href);
        if (target.origin !== url.origin || target.pathname !== new URL('login.html', url).pathname) return;
        event.preventDefault();
        if (busy) return;
        busy = true;
        const id = ++sequence;
        history.replaceState({...history.state, competeFrame:'home'}, '');
        target.searchParams.set('login-transition', 'enter');
        if (canAnimate()) {
          // Start loading the destination while the two corners are travelling.
          let prefetch = document.querySelector('link[data-login-prefetch]');
          if (!prefetch) {
            prefetch = document.createElement('link');
            prefetch.rel = 'prefetch';
            prefetch.dataset.loginPrefetch = '';
            document.head.append(prefetch);
          }
          prefetch.href = target.href;
          try { await moveHome(false, link); } catch {}
        }
        if (id === sequence) location.assign(target.href);
      });
    } else if (back) {
      syncFrame();
      back.addEventListener('click', async event => {
        if (!ordinaryClick(event)) return;
        event.preventDefault();
        if (busy) return;
        busy = true;
        const id = ++sequence;
        if (canAnimate()) {
          root.classList.add('login-exit');
          animate(frame.querySelector('.flow-shell'), [{opacity:1},{opacity:0}], {duration:180,easing:'ease-in'});
          try { await Promise.all(animations.map(a => a.finished)); } catch {}
        }
        if (id !== sequence) return;
        if (history.state?.competeFrame === 'login' && history.length > 1) {
          history.back();
        } else {
          const home = new URL(back.href);
          home.searchParams.set('login-transition', 'return');
          location.assign(home.href);
        }
      });
    }

    // Invalidating pending navigation is enough. Revealing the source document in
    // pagehide makes browsers present one home frame as they capture or swap it.
    window.addEventListener('pagehide', () => { sequence++; });
    window.addEventListener('pageshow', event => {
      if (header && (isHomeReturn || (event.persisted && history.state?.competeFrame === 'home'))) {
        returnHome();
      } else if (event.persisted) {
        busy = false;
        cancelAnimations();
        root.classList.remove('login-exit', 'login-transit');
      }
    });
  });
})();
