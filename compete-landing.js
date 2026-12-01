'use strict';

// Keep the background grid aligned with the hero action as the page scrolls.
(() => {
  const backdrop = document.querySelector('.home-grid');
  const action = document.querySelector('.hero-action');
  let pending = 0;

  function align() {
    pending = 0;
    const box = action.getBoundingClientRect();
    const cell = parseFloat(getComputedStyle(backdrop).getPropertyValue('--landing-cell'));
    const top = box.top + (box.height - cell) / 2;
    const area = backdrop.getBoundingClientRect();
    if (top + cell < area.top || top > area.bottom) {
      backdrop.style.removeProperty('--hero-grid-origin');
      return;
    }
    // The background line occupies the first pixel of each tile.
    const x = (box.left - area.left - .5) % cell;
    const y = (top - area.top - .5) % cell;
    backdrop.style.setProperty('--hero-grid-origin', x + 'px ' + y + 'px');
  }

  function queueAlignment() {
    if (!pending) pending = requestAnimationFrame(align);
  }

  window.addEventListener('scroll', queueAlignment, {passive:true});
  window.addEventListener('resize', queueAlignment);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(queueAlignment);
    for (const element of document.querySelectorAll('.hero-core,.topbar,.home-grid')) observer.observe(element);
  }
  align();
})();

const gridWaves = (() => {
  const overlay = document.querySelector('.grid-reactions');
  const dots = document.querySelector('.glow');
  const releaseGlow = createJoinGlow(dots);
  const closingDots = document.querySelector('.cta-dots');
  const releaseClosingGlow = createJoinGlow(closingDots);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = t => t * t * (3 - 2 * t);
  let nextJoinEffect = 'grid';

  function create(container = overlay) {
    const wave = document.createElement('i');
    wave.className = 'grid-echo';
    container.append(wave);
    return wave;
  }

  // Same one-second envelope as the wave at the end of the invitation.
  function draw(wave, anchor, x, y, progress) {
    if (progress <= 0 || progress >= 1 || reduced.matches) {
      wave.style.opacity = 0;
      return;
    }
    const matrix = anchor.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    const bounds = wave.parentElement.getBoundingClientRect();
    point.x -= bounds.left;
    point.y -= bounds.top;
    const scale = 1 - .92 * (1 - progress) ** 3;
    wave.style.transform = 'translate(' + point.x + 'px,' + point.y + 'px) translate(-50%,-50%) scale(' + scale + ')';
    wave.style.opacity = .95 * smooth(Math.min(1, progress * 10)) * (1 - smooth(progress));
  }

  function emit(anchor, x, y) {
    if (reduced.matches) return;
    dots.hidden = closingDots.hidden = true;
    const scene = anchor.closest('section');
    const wave = create(scene.querySelector('.local-grid') || overlay);
    const start = performance.now();
    function tick(now) {
      const progress = (now - start) / 1000;
      const box = scene.getBoundingClientRect();
      if (progress >= 1 || reduced.matches || box.bottom <= 0 || box.top >= innerHeight) {
        wave.remove();
        return;
      }
      draw(wave, anchor, x, y, progress);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function join(anchor, x, y) {
    if (reduced.matches) return;
    const scene = anchor.closest('section');
    const box = scene.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight) return;
    if (nextJoinEffect === 'grid') {
      nextJoinEffect = 'dots';
      emit(anchor, x, y);
      return;
    }
    nextJoinEffect = 'grid';
    const useLocal = scene.contains(closingDots);
    const canvas = useLocal ? closingDots : dots;
    (useLocal ? dots : closingDots).hidden = true;
    const release = useLocal ? releaseClosingGlow : releaseGlow;
    release(() => {
      const bounds = scene.getBoundingClientRect();
      if (canvas.hidden || bounds.bottom <= 0 || bounds.top >= innerHeight) return null;
      const matrix = anchor.getScreenCTM();
      if (!matrix) return null;
      const point = new DOMPoint(x, y).matrixTransform(matrix);
      const surface = canvas.getBoundingClientRect();
      return {x:point.x - surface.left, y:point.y - surface.top};
    });
  }

  return {create, draw, emit, join};
})();

(() => {
  const layer = document.querySelector('.cursor-light');
  const halo = layer.querySelector('b');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#f34561','#ff973c','#e7c839','#51ca76','#27a8eb','#8958ed'];
  let last = null;
  let color = 0;
  function dot(x, y) {
    if (layer.childElementCount >= 20) layer.children[1].remove();
    const point = document.createElement('i');
    point.style.backgroundColor = colors[color++ % colors.length];
    point.style.left = (x - 2) + 'px';
    point.style.top = (y - 2) + 'px';
    layer.append(point);
    const fade = point.animate([
      {opacity:.60, transform:'scale(1)'},
      {opacity:0, transform:'translateY(-3px) scale(.45)'}
    ], {duration:650, easing:'ease-out'});
    fade.onfinish = () => point.remove();
  }
  function follow(event) {
    if (!event.isPrimary || reduced.matches) return;
    const x = event.clientX, y = event.clientY;
    halo.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    halo.style.opacity = '.16';
    if (!last) { dot(x,y); last = {x,y}; return; }
    const dx = x - last.x, dy = y - last.y;
    const distance = Math.hypot(dx,dy);
    if (distance < 9) return;
    const steps = Math.min(5,Math.floor(distance / 9));
    for (let n = 1; n <= steps; n++) dot(last.x + dx*n/steps, last.y + dy*n/steps);
    last = {x,y};
  }
  function clear() { halo.style.opacity = '0'; last = null; }
  window.addEventListener('pointermove', follow, {passive:true});
  window.addEventListener('pointerdown', follow, {passive:true});
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') clear(); });
  window.addEventListener('pointercancel', clear);
  document.documentElement.addEventListener('pointerleave', clear);
  window.addEventListener('blur', clear);
  reduced.addEventListener('change', clear);
})();

if ('IntersectionObserver' in window && 'ResizeObserver' in window) {
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const story = document.querySelector('.story');
if (story) {
  function addSparks(host, path, count, outward = false) {
    const svg = path.ownerSVGElement;
    const layer = document.createElement('span');
    layer.className = 'story-sparks';
    layer.setAttribute('aria-hidden', 'true');
    host.append(layer);
    const palette = ['#f34561','#ff973c','#dfb92e','#51ca76','#27a8eb','#8958ed'];
    const length = path.getTotalLength();
    const origins = [];
    for (let i = 0; i < count; i++) {
      const spark = document.createElement('i');
      const distance = length*(i+.5)/count;
      const origin = path.getPointAtLength(distance);
      let angle = i * 2.399963;
      if (outward) {
        const before = path.getPointAtLength(distance-1);
        const after = path.getPointAtLength(distance+1);
        angle = Math.atan2(after.y-before.y, after.x-before.x) + Math.PI/2;
        const probe = new DOMPoint(origin.x+2*Math.cos(angle), origin.y+2*Math.sin(angle));
        if (path.isPointInFill(probe)) angle += Math.PI;
      }
      const reach = outward ? 2 + (i % 3) * .5 : 6 + (i * 7 % 10);
      const life = 2.7 + (i % 7) * .19;
      const size = outward ? 1 + (i % 3) * .25 : 1.5 + (i % 4) * .38;
      Object.assign(spark.style, {width:size+'px',height:size+'px',background:palette[i%palette.length]});
      spark.style.setProperty('--dx',Math.cos(angle)*reach+'px');
      spark.style.setProperty('--dy',Math.sin(angle)*reach+'px');
      spark.style.setProperty('--life',life+'s');
      spark.style.setProperty('--phase',-life*((i*.618034)%1)+'s');
      origins.push(origin);
      layer.append(spark);
    }
    function place() {
      const view = svg.viewBox.baseVal;
      // SVGs are centered horizontally in their hosts; the heading SVG fills its host.
      const w = svg.clientWidth, h = svg.clientHeight;
      const left = (host.clientWidth-w)/2;
      origins.forEach((point,i)=>{
        const spark = layer.children[i];
        spark.style.left = left+(point.x-view.x)*w/view.width+'px';
        spark.style.top = (point.y-view.y)*h/view.height+'px';
      });
    }
    new ResizeObserver(place).observe(svg);
    place();
  }
  addSparks(story.querySelector('.story-half--rainbow'),story.querySelector('.story-half--rainbow .story-mark path'),90);
  addSparks(story.querySelector('h2'),story.querySelector('#better-outer-outline'),54,true);

  const storyMarks = [...story.querySelectorAll('.story-mark')];
  const storyHeading = story.querySelector('.story-copy h2');
  let storyAnimations = [];
  let storyEntered = false;

  function animateStory() {
    story.removeAttribute('data-waiting');
    if (motion.matches) return;

    storyAnimations = storyMarks.map((mark, index) => {
      const side = index === 0 ? -1 : 1;
      return mark.animate([
        {transform: 'translate3d(' + side * 30 + 'vw,0,-210px) rotateY(' + side * 180 + 'deg)', opacity: 0},
        {opacity: 1, offset: .34},
        {transform: 'translate3d(0,0,0) rotateY(0deg)', opacity: 1}
      ], {duration: 980, delay: 110, easing: 'cubic-bezier(.16,1,.30,1)', fill: 'backwards'});
    });
    const titleReveal = storyHeading.animate([
      {opacity: 0, transform: 'translateY(12px)'},
      {opacity: 1, transform: 'translateY(0)'}
    ], {duration: 460, delay: 455, easing: 'ease-out', fill: 'backwards'});
    storyAnimations.push(titleReveal);
    titleReveal.onfinish = () => {
      if (storyEntered) gridWaves.emit(storyHeading.querySelector('svg'), 3850, -315);
    };
  }

  story.setAttribute('data-waiting', '');
  const storyObserver = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= .36 && !storyEntered) {
      storyEntered = true;
      animateStory();
    } else if (entry.intersectionRatio <= .12 && storyEntered) {
      storyEntered = false;
      story.setAttribute('data-waiting', '');
      storyAnimations.forEach(animation => animation.cancel());
      storyAnimations = [];
    }
  }, {threshold: [.12, .36]});

  storyObserver.observe(story);
}

}

(() => {
  if (!('IntersectionObserver' in window)) return;

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const phase = (frame, from, to) => Math.max(0, Math.min(1, (frame - from) / (to - from)));
  const smooth = t => t * t * (3 - 2 * t);
  const easeOut = t => 1 - (1 - t) ** 3;

  // Use the motion lab's 60 fps time scale, independent of display refresh rate.
  function playOnEntry(section, lastFrame, draw) {
    let request = 0;
    let entered = false;
    function showStill() {
      cancelAnimationFrame(request);
      draw(lastFrame);
    }
    function play() {
      cancelAnimationFrame(request);
      const start = performance.now();
      draw(0);
      function tick(now) {
        const frame = Math.min(lastFrame, (now - start) * 0.06);
        draw(frame);
        if (frame < lastFrame) request = requestAnimationFrame(tick);
      }
      request = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.3 && !entered) {
          entered = true;
          if (preference.matches) showStill();
          else play();
        } else if (entry.intersectionRatio <= .01) {
          entered = false;
          cancelAnimationFrame(request);
          draw(preference.matches ? lastFrame : 0);
        }
      }
    }, {threshold:[0, .01, 0.3]});
    draw(preference.matches ? lastFrame : 0);
    observer.observe(section);
    preference.addEventListener('change', () => {
      if (preference.matches) showStill();
      else if (entered) play();
      else draw(0);
    });
  }

  // The speed pass in Perks uses four trailing silhouettes per mark.
  function position(frame, index) {
    const start = -210 - 22 * index;
    const end = 262 + 93 * index;
    return start + (end - start) * easeOut(phase(frame, 9 + 5 * index, 52 + 3 * index));
  }

  function createSpeedPass(art, wave) {
    const caption = art.querySelector('.speed-caption');
    const layers = Array.from(art.querySelectorAll('.speed-mark'), mark => {
      const copies = [];
      for (let i = 0; i < 4; i++) {
        const copy = mark.cloneNode(true);
        copy.removeAttribute('class');
        copy.setAttribute('opacity', '0');
        mark.before(copy);
        copies.push(copy);
      }
      return [...copies, mark];
    });
    return frame => {
      layers.forEach((copies, index) => {
        const leadingX = position(frame, index);
        copies.forEach((copy, j) => {
          const x = position(frame - (4 - j) * 2.5, index);
          copy.setAttribute('transform', 'translate(' + x + ' 80) scale(.4)');
          if (j < 4) copy.setAttribute('opacity', (.035 + j * .045) * Math.min(1, Math.abs(leadingX - x) / 16));
        });
      });
      gridWaves.draw(wave, art, position(frame, 1) + 82, 127, phase(frame, 50, 110));
      if (caption) {
        const reveal = smooth(phase(frame, 37, 62));
        caption.setAttribute('opacity', reveal);
        caption.setAttribute('transform', 'translate(0 ' + 10 * (1 - reveal) + ')');
      }
    };
  }

  const speed = document.getElementById('one-step-ahead');
  const perkArt = speed.querySelector('svg');
  const drawPerkSpeed = createSpeedPass(perkArt, gridWaves.create(speed.parentElement.querySelector('.local-grid')));
  playOnEntry(speed, 110, drawPerkSpeed);

  // Both invitations reveal the dotted curve up to the travelling point.
  function routePlayer(path, mask, dot) {
    let length = 0;
    let lastProgress = -1;
    return progress => {
      if (progress === lastProgress) return;
      if (!length) {
        length = path.getTotalLength();
        mask.setAttribute('stroke-dasharray', length + ' ' + length);
      }
      const point = path.getPointAtLength(length * progress);
      mask.setAttribute('stroke-dashoffset', length * (1 - progress));
      dot.setAttribute('cx', point.x);
      dot.setAttribute('cy', point.y);
      lastProgress = progress;
    };
  }

  const hero = document.querySelector('.hero-scenes');
  const inviteScene = hero.querySelector('.hero-invite');
  const journey = inviteScene.querySelector('.hero-journey');
  const senderMark = hero.querySelector('.hero-sender');
  const messenger = hero.querySelector('.hero-messenger');
  const pulseRing = hero.querySelector('.hero-receiver-pulse');
  const receiverMark = hero.querySelector('.hero-receiver');
  const stops = [...journey.querySelectorAll('.hero-stop')].map(element => ({
    element, distance:Number(element.dataset.stop)
  }));
  const drawRoute = routePlayer(hero.querySelector('#hero-invite-path'), hero.querySelector('#hero-invite-reveal use'), messenger);
  const heroWave = gridWaves.create();
  const departure = 140;
  const arrival = 2740;
  const inviteDuration = 4700;
  const cupDuration = 4200;
  const rankDuration = 4300;
  const world = hero.querySelector('.hero-world');
  const worldEvents = [...world.querySelectorAll('.world-event')].map(mark => ({
    mark, pulse:mark.querySelector('.world-pulse')
  }));
  const worldDuration = 6500;
  const cup = hero.querySelector('.hero-cup');
  const cupMap = cup.querySelector('.cup-map');
  const signal = cup.querySelector('.cup-signal');
  const selection = cup.querySelector('.cup-selection');
  const ripple = selection.querySelector('.cup-ripple');
  const drawCupRoute = routePlayer(hero.querySelector('#hero-cup-route'), hero.querySelector('#hero-cup-reveal use'), signal);
  const ranks = hero.querySelector('.hero-ranks');
  const rungs = [...ranks.querySelector('.rank-rungs').children];
  const rankCaption = ranks.querySelector('.rank-caption');
  const rankNames = ['Rank 3', 'Rank 2', 'Rank 1'];
  let activeScene;

  let elapsed = 0;
  let lastTick;
  let request = 0;
  let inView = false;

  function drawJourney(time) {
    const progress = smooth(phase(time, departure, arrival));
    const pulse = phase(time, arrival, arrival + 650);
    const visible = 1 - smooth(phase(time, inviteDuration - 320, inviteDuration));
    inviteScene.setAttribute('opacity', smooth(phase(time, 0, departure)) * visible);
    drawRoute(progress);
    for (const stop of stops) stop.element.classList.toggle('reached', progress >= stop.distance);
    messenger.setAttribute('opacity', smooth(phase(time, 0, departure)) * (1 - smooth(phase(time, arrival, arrival + 140))));
    receiverMark.setAttribute('opacity', .66 + .34 * smooth(phase(time, arrival - 150, arrival + 200)) * visible);
    pulseRing.setAttribute('r', 5 + 27 * easeOut(pulse));
    pulseRing.setAttribute('opacity', time >= arrival ? .64 * (1 - pulse) : 0);
    gridWaves.draw(heroWave, hero, 341, 114, phase(time, arrival, arrival + 1000));
  }

  // Every scene moves the same two marks from, and back to, the invitation pose.
  function pose(mark, x, y, angle, scale, mix) {
    const isLeft = mark === senderMark;
    const pivot = isLeft ? 102.75 : 102.5;
    const homeX = (isLeft ? 28 : 342) + pivot * .34;
    const homeY = 74 + 117.5 * .34;
    mark.setAttribute('transform',
      'translate(' + (homeX + (x - homeX) * mix) + ' ' + (homeY + (y - homeY) * mix) + ')' +
      ' rotate(' + angle * mix + ') scale(' + (.34 + (scale - .34) * mix) + ')' +
      ' translate(' + -pivot + ' -117.5)');
  }

  function drawCup(time) {
    const appear = smooth(phase(time, 0, 360));
    const leave = smooth(phase(time, 3480, cupDuration));
    const progress = smooth(phase(time, 260, 1720));
    const lock = smooth(phase(time, 1450, 2150)) * (1 - leave);
    const pulse = phase(time, 2050, 2750);
    cup.setAttribute('opacity', appear * (1 - leave));
    cupMap.setAttribute('opacity', 1 - .75 * lock);
    drawCupRoute(progress);
    selection.setAttribute('opacity', smooth(phase(time, 1780, 2200)));
    ripple.setAttribute('r', 5 + 15 * easeOut(pulse));
    ripple.setAttribute('opacity', 1 - pulse);
    pose(senderMark, 254, 75, 0, .185, lock);
    pose(receiverMark, 302, 75, 0, .185, lock);
    receiverMark.setAttribute('opacity', .66 + .34 * lock);
  }

  function drawRanks(time) {
    const fold = smooth(phase(time, 0, 760));
    const leave = smooth(phase(time, 3480, rankDuration));
    const stack = fold * (1 - leave);
    const second = smooth(phase(time, 1240, 1610));
    const third = smooth(phase(time, 2130, 2500));
    const height = 140 - 29 * (second + third);
    pose(senderMark, 220, height + 12, 90, .20, stack);
    pose(receiverMark, 220, height - 12, -90, .20, stack);
    receiverMark.setAttribute('opacity', .66 + .34 * stack);
    ranks.setAttribute('opacity', stack);
    const reached = [1, second, third];
    rungs.forEach((rung, i) => rung.setAttribute('opacity', .18 + .62 * reached[i]));
    const index = Number(second >= .5) + Number(third >= .5);
    if (rankCaption.textContent !== rankNames[index]) rankCaption.textContent = rankNames[index];
    rankCaption.setAttribute('opacity', 1 - Math.max(Math.sin(Math.PI * second), Math.sin(Math.PI * third)));
  }

  function drawWorld(time) {
    const open = smooth(phase(time, 0, 620)) * (1 - smooth(phase(time, worldDuration - 680, worldDuration)));
    world.setAttribute('opacity', open);
    pose(senderMark, 33, 113, 0, .12, open);
    pose(receiverMark, 407, 113, 0, .12, open);
    receiverMark.setAttribute('opacity', .66 + .34 * open);
    worldEvents.forEach(({mark, pulse}, index) => {
      const age = time - 560 - index * 920;
      mark.setAttribute('opacity', smooth(phase(age, 0, 300)));
      const wave = phase(age, 0, 850);
      pulse.setAttribute('r', 4 + 12 * easeOut(wave));
      pulse.setAttribute('opacity', .7 * (1 - wave));
    });
  }

  const scenes = [
    {scene:inviteScene, duration:inviteDuration, draw:drawJourney},
    {scene:cup, duration:cupDuration, draw:drawCup},
    {scene:ranks, duration:rankDuration, draw:drawRanks},
    {scene:world, duration:worldDuration, draw:drawWorld}
  ];
  const cycle = scenes.reduce((total, entry) => total + entry.duration, 0);
  function drawHero(time) {
    let index = 0;
    while (time >= scenes[index].duration && index < scenes.length - 1) {
      time -= scenes[index++].duration;
    }
    const {scene, draw} = scenes[index];
    if (activeScene !== scene) {
      if (activeScene) activeScene.setAttribute('display', 'none');
      scene.removeAttribute('display');
      activeScene = scene;
      heroWave.style.opacity = 0;
      if (scene === inviteScene) {
        senderMark.setAttribute('transform', 'translate(28 74) scale(.34)');
        receiverMark.setAttribute('transform', 'translate(342 74) scale(.34)');
      }
    }
    draw(time);
  }

  function tick(now) {
    if (lastTick !== undefined) elapsed = (elapsed + now - lastTick) % cycle;
    lastTick = now;
    drawHero(elapsed);
    request = requestAnimationFrame(tick);
  }
  function syncJourney() {
    cancelAnimationFrame(request);
    lastTick = undefined;
    const root = document.documentElement;
    hero.classList.toggle('is-playing', !preference.matches);
    if (preference.matches) {
      drawHero(arrival + 1100);
    } else if (inView && !document.hidden && !root.matches('.login-transit,.login-open,.login-boot')) {
      drawHero(elapsed);
      request = requestAnimationFrame(tick);
    } else {
      heroWave.style.opacity = 0;
    }
  }
  syncJourney();
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncJourney();
  }).observe(hero);
  new MutationObserver(syncJourney).observe(document.documentElement, {attributes:true, attributeFilter:['class']});
  document.addEventListener('visibilitychange', syncJourney);
  preference.addEventListener('change', syncJourney);

  const invite = document.getElementById('invite-a-friend');
  const route = invite.querySelector('#invite-route');
  const reveal = invite.querySelector('mask use');
  const dot = invite.querySelector('.invite-dot');
  const drawInviteRoute = routePlayer(route, reveal, dot);
  const receiver = invite.querySelector('.invite-destination');
  const ring = invite.querySelector('.invite-pulse');
  const echo = gridWaves.create(invite.parentElement.querySelector('.local-grid'));
  const inviteArt = invite.querySelector('svg');
  playOnEntry(invite, 126, frame => {
    if (invite.hidden) return;
    drawInviteRoute(smooth(phase(frame, 12, 66)));
    dot.setAttribute('opacity', frame >= 12 && frame < 66 ? 1 : 0);
    receiver.setAttribute('opacity', .3 + .7 * smooth(phase(frame, 65, 73)));
    const pulse = phase(frame, 66, 89);
    ring.setAttribute('r', 5 + 42 * easeOut(pulse));
    ring.setAttribute('opacity', frame >= 66 ? .65 * (1 - pulse) : 0);
    gridWaves.draw(echo, inviteArt, 495, 165, phase(frame, 66, 126));
  });
})();

// Keep the perk explanation and its illustration together, including on direct links.
const perkList = document.querySelector('.perk-options');
const perkRows = [...perkList.querySelectorAll('details')];
const panes = [...document.querySelectorAll('.demo-pane')];
function showPerk(row) {
  for (const pane of panes) pane.hidden = pane.id !== row.dataset.preview;
  for (const other of perkRows) {
    if (other !== row) other.open = false;
  }
}
for (const row of perkRows) {
  row.addEventListener('toggle', () => {
    if (row.open) showPerk(row);
  });
}
function visitPerk() {
  const id = location.hash.slice(1);
  const row = perkRows.find(item => item.dataset.preview === id);
  if (!row) return;
  row.open = true;
  showPerk(row);
  document.getElementById(id).scrollIntoView({block:'center',behavior:'instant'});
}
visitPerk();
window.addEventListener('hashchange', visitPerk);

if ('IntersectionObserver' in window) {
  const house = document.getElementById('house');
  const closing = document.getElementById('together');
  house.dataset.ready = '';
  const copy = document.querySelector('.approach-copy');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === copy) {
        if (entry.isIntersecting) {
          copy.classList.add('seen');
          observer.unobserve(copy);
        }
      } else if (entry.intersectionRatio >= .35) {
        entry.target.classList.add('revealed');
      } else if (entry.intersectionRatio <= .01) {
        entry.target.classList.remove('revealed');
      }
    }
  }, {threshold:[0,.01,.35]});
  [house,closing,copy].forEach(el=>observer.observe(el));
  house.querySelector('.house-right').addEventListener('animationend', event => {
    if (event.animationName === 'house-right' && house.classList.contains('revealed')) {
      gridWaves.join(house.querySelector('.house-pair'),168,118);
    }
  });
  closing.addEventListener('animationend',event=>{
    if (event.animationName === 'close-right' && closing.classList.contains('revealed')) {
      gridWaves.join(closing.querySelector('svg'),211,12);
    }
  });
}
