'use strict';

(() => {
  const root = document.documentElement;
  const atLogin = () => location.hash === '#login';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = () => !reduced.matches && typeof Element.prototype.animate === 'function';
  const drawOnLoad = atLogin() && canAnimate();
  if (atLogin()) root.classList.add(drawOnLoad ? 'login-boot' : 'login-open');

  document.addEventListener('DOMContentLoaded', () => {
    const frame = document.getElementById('login');
    const form = frame.querySelector('.flow-shell');
    const header = document.querySelector('.header-login');
    const homeContent = document.querySelectorAll('.skip-link,.topbar,.shell,footer');
    const homeVisuals = document.querySelectorAll('.topbar,.shell,footer,.cursor-light,.glow,.home-grid .grid-reactions');
    const spectrum = '.login-mark.mark-spectrum';
    const homeTitle = document.title;
    const documentKey = performance.timeOrigin;
    let trigger = header;
    let open = atLogin() && !drawOnLoad;
    let backPending = false;
    let revision = 0;
    let flight = [];

    function syncCycle(element, name) {
      const cycle = element.getAnimations?.({subtree:true}).find(a => a.animationName === name);
      if (cycle) cycle.currentTime = Date.now() % cycle.effect.getTiming().duration;
    }

    function settle(focus) {
      root.classList.toggle('login-open', open);
      root.classList.remove('login-transit', 'login-direct', 'login-boot');
      for (const animation of flight) animation.cancel();
      flight = [];
      for (const element of homeContent) element.inert = open;
      form.inert = !open;
      document.title = open ? 'Login | COMPETE' : homeTitle;
      syncCycle((open ? frame : header).querySelector(spectrum), 'login-rainbow');
      if (focus) (open ? document.getElementById('access-title') : trigger).focus({preventScroll:true});
    }

    function startFlight(link) {
      const duration = 1240;
      const timing = {duration, direction:open ? 'normal' : 'reverse', fill:'both'};
      function animate(element, keyframes) {
        flight.push(element.animate(keyframes, timing));
      }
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
        const corner = 'rotate(45deg)';
        animate(pin, [
          {transform:from,easing:'cubic-bezier(.38,.04,.18,1)'},
          {transform:'translate(0px,0px) scale(1)',offset:.52},
          {transform:'none'}
        ]);
        animate(mark, [
          {transform:'rotate(0deg)',opacity:origin ? 0 : 1,easing:'cubic-bezier(.26,.65,.25,1)'},
          {transform:corner,opacity:1,offset:290/duration}, {transform:corner,opacity:1}
        ]);
      }
      // Both elbows establish the corners, then four strokes close the perimeter.
      const drawing = frame.querySelector('.frame-construction');
      const grid = drawing.querySelector('.construction-grid');
      // Match the fixed backdrop even when the browser reserves a scrollbar gutter.
      const backdrop = document.querySelector('.home-grid').getBoundingClientRect();
      const panel = drawing.getBoundingClientRect();
      const dx = (backdrop.left + backdrop.right - panel.left - panel.right) / 2;
      const dy = (backdrop.top + backdrop.bottom - panel.top - panel.bottom) / 2;
      grid.style.backgroundPosition = `calc(50% + ${dx}px) calc(50% + ${dy}px)`;
      animate(drawing.querySelector('.construction-guides'), [
        {opacity:0,offset:.18}, {opacity:.54,offset:.42}, {opacity:.54,offset:.72}, {opacity:0}
      ]);
      animate(grid, [
        {opacity:0,offset:.24}, {opacity:.15,offset:.50}, {opacity:.13,offset:.67}, {opacity:0,offset:.92}
      ]);
      animate(drawing.querySelector('.construction-edges'), [
        {opacity:0,offset:.32}, {opacity:.72,offset:.48}, {opacity:.72,offset:.83}, {opacity:0}
      ]);
      // The parent's dash offset is inherited by all four normalized paths.
      animate(drawing.querySelector('.construction-edges'), [
        {strokeDashoffset:'1',offset:.34,easing:'cubic-bezier(.36,0,.22,1)'},
        {strokeDashoffset:'0',offset:.83}, {strokeDashoffset:'0'}
      ]);
      animate(frame.querySelector('.frame-surface'), [
        {opacity:0}, {opacity:0,offset:.60,easing:'ease-in-out'}, {opacity:1,offset:.94}, {opacity:1}
      ]);
      animate(form, [
        {opacity:0,transform:'translateY(5px)'},
        {opacity:0,transform:'translateY(5px)',offset:.78,easing:'ease-out'},
        {opacity:1,transform:'translateY(0)'}
      ]);
      for (const element of homeVisuals) {
        animate(element, [{opacity:1,easing:'ease-out'}, {opacity:0,offset:320/duration}, {opacity:0}]);
      }
      syncCycle(frame.querySelector(spectrum), 'login-rainbow');
    }

    async function renderRoute() {
      const next = atLogin();
      if (next === open) return;
      open = next;
      const id = ++revision;
      if (canAnimate()) {
        // Keep the same elements and reverse their current travel if history changes mid-flight.
        root.classList.add('login-transit');
        root.classList.remove('login-open', 'login-boot');
        if (!open) root.classList.remove('login-direct');
        form.inert = true;
        for (const element of homeContent) element.inert = true;
        if (flight.length) {
          for (const animation of flight) animation.reverse();
        } else {
          startFlight(trigger);
        }
        try { await Promise.all(flight.map(a => a.finished)); } catch {}
      }
      if (id === revision) settle(true);
    }

    function closeLogin() {
      if (backPending) return;
      if (history.state?.competeLoginDocument === documentKey) {
        backPending = true;
        history.back();
      } else {
        // A shared or reloaded login link has no home entry owned by this document.
        const home = new URL(location.href);
        home.hash = '';
        history.replaceState(null, '', home);
        renderRoute();
      }
    }

    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;
      if (link.matches('.flow-back') && frame.contains(link)) {
        event.preventDefault();
        closeLogin();
      } else if (link.getAttribute('href') === '#login') {
        event.preventDefault();
        if (atLogin()) return;
        trigger = link;
        const destination = new URL(location.href);
        destination.hash = 'login';
        history.pushState({competeLoginDocument:documentKey}, '', destination);
        renderRoute();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && atLogin()) {
        event.preventDefault();
        closeLogin();
      }
    });
    function onHistory() {
      backPending = false;
      const current = new URL(location.href);
      if (current.searchParams.has('theme') && current.searchParams.get('theme') !== root.dataset.theme) {
        current.searchParams.set('theme', root.dataset.theme);
        history.replaceState(history.state, '', current);
      }
      renderRoute();
    }
    window.addEventListener('popstate', onHistory);
    window.addEventListener('hashchange', onHistory);
    window.addEventListener('pageshow', event => { if (event.persisted) onHistory(); });
    reduced.addEventListener('change', () => {
      if (reduced.matches && flight.length) {
        revision++;
        settle(true);
      }
    });
    if (drawOnLoad && atLogin()) {
      root.classList.add('login-direct');
      renderRoute();
    } else {
      open = atLogin();
      settle(open);
    }
  });
})();
