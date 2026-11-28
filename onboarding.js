'use strict';

const methods = document.querySelector('.method-list');
if (methods) {
  let origin;
  try {
    origin = JSON.parse(sessionStorage.getItem('compete-login-entry'));
    sessionStorage.removeItem('compete-login-entry');
  } catch {}
  if (origin?.width > 0 && Date.now() - origin.time < 15000 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches && Element.prototype.animate) {
    const chevron = document.querySelector('.flow-back .chevron');
    const rect = chevron.getBoundingClientRect();
    const scale = origin.width / 1361;
    const dx = origin.x + 102 * scale - rect.left - rect.width / 2;
    const dy = origin.y + 118 * scale - rect.top - rect.height / 2;
    chevron.animate([
      {transform:'translate(' + dx + 'px,' + dy + 'px) scale(' + 205 * scale / rect.width + ')'},
      {transform:'none'}
    ], {duration:590,easing:'cubic-bezier(.18,.8,.23,1)'});
    document.querySelector('.background').animate([
      {clipPath:'inset(45% 38%)',opacity:0},{clipPath:'inset(0%)',opacity:1}
    ],{duration:650,easing:'ease-out'});
  }
}

const nextPage = document.getElementById('after-email');
if (nextPage) {
  const demo = document.querySelector('.login');
  let timer;
  demo.addEventListener('submit', () => {
    if (demo.dataset.step !== 'done' || timer !== undefined) return;
    nextPage.hidden = false;
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1750;
    timer = window.setTimeout(() => location.assign(nextPage.href), delay);
  });
  window.addEventListener('pagehide', () => clearTimeout(timer));
  window.addEventListener('pageshow', event => {
    if (event.persisted && demo.dataset.step === 'done') location.reload();
  });
}

const offer = document.getElementById('offer');
if (offer) {
  const key = 'compete-demo-marketing-choice';
  const receipt = document.getElementById('receipt');
  const title = document.getElementById('receipt-title');
  let choice;
  try { choice = sessionStorage.getItem(key); } catch {}

  function render(moveFocus) {
    const confirmed = location.hash === '#saved' && (choice === 'yes' || choice === 'no');
    offer.hidden = confirmed;
    receipt.hidden = !confirmed;
    if (confirmed) {
      const optedIn = choice === 'yes';
      title.textContent = optedIn ? 'Supporter unlocked.' : 'Emails skipped.';
      document.getElementById('earned').hidden = !optedIn;
      document.getElementById('receipt-copy').textContent = optedIn
        ? 'You earned XP and the Supporter badge in this demo. No emails will be sent.'
        : 'You chose to skip marketing emails. You’ve reached the end of the demo.';
    }
    if (moveFocus) (confirmed ? title : document.getElementById('consent-title')).focus();
  }

  for (const button of offer.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      choice = button.value;
      try { sessionStorage.setItem(key, choice); } catch {}
      const url = new URL(location.href);
      url.hash = 'saved';
      history.replaceState(history.state, '', url);
      render(true);
    });
  }
  document.getElementById('change-choice').addEventListener('click', () => {
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state, '', url);
    render(true);
  });
  window.addEventListener('hashchange', () => render(true));
  render(false);
}
