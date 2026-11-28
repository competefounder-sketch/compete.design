'use strict';

(() => {
  const root = document.documentElement;
  const atLogin = () => location.hash === '#login';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.toggle('login-open', atLogin());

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
    let open = atLogin();
    let backPending = false;
    let revision = 0;
    let flight = [];

    function syncCycle(element, name) {
      const cycle = element.getAnimations?.({subtree:true}).find(a => a.animationName === name);
      if (cycle) cycle.currentTime = Date.now() % cycle.effect.getTiming().duration;
    }

    function settle(focus) {
      root.classList.toggle('login-open', open);
      root.classList.remove('login-transit');
      for (const animation of flight) animation.cancel();
      flight = [];
      for (const element of homeContent) element.inert = open;
      form.inert = !open;
      document.title = open ? 'Login | COMPETE' : homeTitle;
      syncCycle((open ? frame : header).querySelector(spectrum), 'login-rainbow');
      if (focus) (open ? document.getElementById('access-title') : trigger).focus({preventScroll:true});
    }

    function startFlight(link) {
      const duration = 740;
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
          {transform:'translate(0px,0px) scale(1)'}
        ]);
        animate(mark, [
          {transform:'rotate(0deg)',opacity:origin ? 0 : 1,easing:'cubic-bezier(.26,.65,.25,1)'},
          {transform:corner,opacity:1,offset:290/duration}, {transform:corner,opacity:1}
        ]);
      }
      animate(frame.querySelector('.frame-surface'), [
        {opacity:0, transform:'scale(.93)'},
        {opacity:0, transform:'scale(.93)', offset:.28, easing:'cubic-bezier(.2,.65,.28,1)'},
        {opacity:1, transform:'scale(1)'}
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
      if (!reduced.matches && typeof Element.prototype.animate === 'function') {
        // Keep the same elements and reverse their current travel if history changes mid-flight.
        root.classList.add('login-transit');
        root.classList.remove('login-open');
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
    settle(open);
  });
})();
