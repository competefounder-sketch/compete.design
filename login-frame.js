'use strict';

(() => {
  const link = document.querySelector('.header-login');
  const frame = document.querySelector('.login-frame');
  // The header and the destination share one color cycle across document loads.
  function syncRainbow(mark) {
    if (!mark?.getAnimations) return;
    const cycle = mark.getAnimations().find(animation => animation.animationName === 'login-rainbow');
    if (cycle) cycle.currentTime = Date.now() % 4900;
  }
  syncRainbow((link || frame)?.querySelector('.mark-spectrum'));
  if (!link || !frame || !Element.prototype.animate) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = [];
  let leaving = false;

  function reset() {
    leaving = false;
    for (const animation of animations.splice(0)) animation.cancel();
    frame.hidden = true;
    document.documentElement.classList.remove('login-departing');
  }

  function play(element, keyframes, duration, easing) {
    const animation = element.animate(keyframes, {duration, easing, fill:'both'});
    animations.push(animation);
  }

  link.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reduced.matches) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    const target = link.href;
    try {
      frame.hidden = false;
      for (const side of ['left','right']) {
        const ink = side === 'left';
        const source = link.querySelector(ink ? '.mark-ink' : '.mark-spectrum');
        const pin = frame.querySelector('.pin-' + side);
        const mark = pin.querySelector('.login-mark');
        const start = source.getBoundingClientRect();
        const end = pin.getBoundingClientRect();
        const x = start.left + start.width / 2 - end.left - end.width / 2;
        const y = start.top + start.height / 2 - end.top - end.height / 2;
        const from = 'translate(' + x + 'px,' + y + 'px) scale(' + start.width / end.width + ')';

        if (!ink) {
          // Hand off the live colors without restarting the gradient at the click.
          const sourceCycle = source.getAnimations()[0];
          const frameCycle = mark.getAnimations()[0];
          if (sourceCycle && frameCycle) frameCycle.currentTime = sourceCycle.currentTime;
        }
        play(pin, [
          {transform:from}, {transform:from,offset:.25,easing:'cubic-bezier(.45,0,.14,1)'},
          {transform:'translate(0px,0px) scale(1)'}
        ], 860, 'linear');
        // Rotate in the page plane into the same pose the login page draws.
        play(mark, [{transform:'rotate(0deg)'},{transform:getComputedStyle(mark).transform}], 245, 'cubic-bezier(.25,.8,.3,1)');
      }
      document.documentElement.classList.add('login-departing');
      await Promise.all(animations.map(animation => animation.finished));
    } catch { /* Normal navigation also works when the animation is interrupted. */ }
    if (leaving) location.assign(target);
  });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
})();
