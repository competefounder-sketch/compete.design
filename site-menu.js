(() => {
  'use strict';
  const menu = document.querySelector('.site-menu');
  const toggle = menu.querySelector('.menu-toggle');
  const stage = menu.querySelector('.menu-stage');
  const links = menu.querySelector('.menu-links');
  const paper = menu.querySelector('.menu-paper');
  const rails = [...menu.querySelectorAll('.menu-rails path')];
  const marks = [...menu.querySelectorAll('polygon')];
  const bars = marks.map(mark => [...mark.points].map(p => [p.x, p.y]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let progress = 0;
  let open = false;
  let frame = 0;
  let width, height;

  function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }
  const mix = (a, b, t) => a + (b - a) * t;

  function draw() {
    const fold = ease(progress / .37);
    const travel = ease((progress - .19) / .65);
    const edges = ease((progress - .43) / .46);
    const cx = mix(-24, -width / 2, travel);
    const wing = mix(9, 20, travel);
    const thickness = mix(4, 8, travel);
    const top = mix(10, 4, travel);
    const bottom = mix(35, height - 4, travel);
    const leftWing = cx - wing, rightWing = cx + wing;
    const upper = top + wing, lower = bottom - wing;
    const left = mix(leftWing, 1 - width, travel);
    const right = mix(rightWing, -1, travel);
    const middle = (top + bottom) / 2;

    // The first two original bars share the apex. The third bends at its own midpoint.
    const chevrons = [
      [[leftWing,upper], [cx,top], [cx,top+thickness], [leftWing,upper+thickness]],
      [[cx,top], [rightWing,upper], [rightWing,upper+thickness], [cx,top+thickness]],
      [[leftWing,lower-thickness], [cx,bottom-thickness], [rightWing,lower-thickness],
       [rightWing,lower], [cx,bottom], [leftWing,lower]]
    ];
    marks.forEach((mark, i) => {
      mark.setAttribute('points', bars[i].map(([x,y], j) =>
        [mix(x,chevrons[i][j][0],fold),mix(y,chevrons[i][j][1],fold)].join(',')).join(' '));
    });
    rails.forEach((rail, index) => {
      const y = index < 2 ? upper : lower;
      const leftSide = index % 2 === 0;
      rail.setAttribute('d', 'M' + (leftSide ? leftWing : rightWing) + ' ' + y +
        'H' + (leftSide ? left : right) + 'V' + middle);
    });
    rails[0].parentNode.style.strokeDashoffset = 1 - edges;
    paper.setAttribute('d', 'M'+cx+' '+top+'L'+rightWing+' '+upper+'H'+right+'V'+lower+
      'H'+rightWing+'L'+cx+' '+bottom+'L'+leftWing+' '+lower+'H'+left+'V'+upper+'H'+leftWing+'Z');
    paper.style.opacity = ease((progress - .28) / .50);
    links.style.opacity = ease((progress - .68) / .26);
    links.style.visibility = progress > .68 ? 'visible' : 'hidden';
    toggle.style.transform = 'translateX(' + (cx + 24) + 'px)';
  }

  function measure() {
    width = stage.offsetWidth;
    height = stage.offsetHeight;
    draw();
  }

  function setOpen(next, immediate = false) {
    cancelAnimationFrame(frame);
    open = next;
    menu.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    links.inert = !open;
    if (open) links.scrollTop = 0;
    const target = open ? 1 : 0;
    const from = progress;
    const duration = (open ? 660 : 480) * Math.abs(target - from);
    const start = performance.now();
    function tick(now) {
      const t = immediate || reduced.matches || !duration ? 1 : Math.min(1, (now - start) / duration);
      progress = mix(from, target, t);
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  toggle.addEventListener('click', () => setOpen(!open));
  menu.addEventListener('keydown', event => {
    if (event.key === 'Tab' && open && progress < 1) setOpen(true, true);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    setOpen(false);
    toggle.focus({preventScroll:true});
  });
  document.addEventListener('pointerdown', event => {
    if (open && !menu.contains(event.target)) setOpen(false);
  });
  menu.addEventListener('focusout', event => {
    if (open && event.relatedTarget && !menu.contains(event.relatedTarget)) setOpen(false);
  });
  links.addEventListener('click', event => {
    if (event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      setOpen(false, true);
    }
  });
  window.addEventListener('hashchange', () => { if (open) setOpen(false, true); });
  window.addEventListener('pageshow', event => { if (event.persisted) setOpen(false, true); });
  measure();
  new ResizeObserver(measure).observe(stage);
})();
