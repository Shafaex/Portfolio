'use strict';

(() => {
  const page = document.querySelector('#view-contact');
  const get = selector => page.querySelector(selector);
  const address = get('.direct-mail a').textContent;
  const topics = {
    project: ['Project inquiry', 'Hi Shafayat, I’m working on a project and could use your help with '],
    career: ['Career opportunity', 'Hi Shafayat, I’d like to talk to you about a role at '],
    collab: ['Collaboration idea', 'Hi Shafayat, I’d love to team up with you on '],
    hello: ['Hello!', 'Hey Shafayat! I came across your portfolio and ']
  };
  const composer = get('#composer');
  const message = get('textarea');
  const email = get('input[type="email"]');
  const send = get('.send-message');
  const feedback = get('#composer [role="status"]');
  function clearFeedback() {
    feedback.textContent = '';
    feedback.classList.remove('sent');
  }
  const starters = page.querySelectorAll('[data-topic]');
  const drafts = new Map();
  let active;
  function updateDraft() {
    const key = active.dataset.topic;
    drafts.set(key, message.value);
    composer.elements.topic.value = topics[key][0];
    message.setCustomValidity('');
    clearFeedback();
    get('.copy-draft').disabled = !message.value.trim();
  }
  message.addEventListener('input', updateDraft);
  email.addEventListener('input', clearFeedback);
  composer.addEventListener('submit', async event => {
    event.preventDefault();
    if (!active || send.disabled) return;
    const topic = active.dataset.topic;
    const text = message.value.trim();
    if (!text || text === topics[topic][1].trim()) {
      message.setCustomValidity('Please add your message before sending.');
      message.reportValidity();
      return;
    }
    const body = new URLSearchParams(new FormData(composer));
    body.set('form-name', composer.name);
    body.set('message', text);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    for (const button of starters) button.disabled = true;
    send.disabled = message.readOnly = email.readOnly = true;
    send.querySelector('span').textContent = 'Sending…';
    clearFeedback();
    try {
      const response = await fetch(composer.action, {
        method: 'POST', body, signal: controller.signal
      });
      if (!response.ok) throw new Error('Form submission failed');
      drafts.delete(topic);
      composer.reset();
      get('.copy-draft').disabled = true;
      feedback.classList.add('sent');
      feedback.textContent = 'Thanks! Your message was sent.';
    } catch {
      feedback.textContent = 'Couldn’t confirm delivery. Your draft is still here. Try again or use the email below.';
    } finally {
      clearTimeout(timeout);
      for (const button of starters) button.disabled = false;
      send.disabled = message.readOnly = email.readOnly = false;
      send.querySelector('span').textContent = 'Send message';
    }
  });
  function closeDraft() {
    active.setAttribute('aria-expanded', 'false');
    composer.hidden = true;
    active = null;
  }
  for (const button of starters) {
    button.addEventListener('click', () => {
      if (active === button) return closeDraft();
      if (active) closeDraft();
      active = button;
      active.setAttribute('aria-expanded', 'true');
      active.after(composer);
      composer.hidden = false;
      message.value = drafts.get(active.dataset.topic) ?? topics[active.dataset.topic][1];
      updateDraft();
      message.focus({preventScroll:true});
      message.setSelectionRange(message.value.length, message.value.length);
      if (button.getBoundingClientRect().top < 84 || composer.getBoundingClientRect().bottom > innerHeight) {
        button.scrollIntoView({block:'start'});
      }
    });
  }
  composer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !send.disabled) {
      active.focus();
      closeDraft();
    }
  });

  const status = get('.direct-mail [role="status"]');
  let copyTimer;
  function copyWithFeedback(button, value, source) {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value());
        button.classList.add('copied');
        button.querySelector('use').setAttribute('href','#i-check');
        status.textContent = 'Copied!';
      } catch {
        if (source === message) message.select();
        else window.getSelection().selectAllChildren(source);
        status.textContent = 'Text selected. Copy it manually.';
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        status.textContent = '';
        for (const item of page.querySelectorAll('.copied')) {
          item.classList.remove('copied');
          item.querySelector('use').setAttribute('href','#i-copy');
        }
      }, 1800);
    });
  }
  copyWithFeedback(get('.direct-mail button'), () => address, get('.direct-mail a'));
  copyWithFeedback(get('.copy-draft'), () => message.value, message);

  const scene = get('.card-scene');
  const card = get('.namecard');
  const front = get('.card-front');
  const back = get('.card-back');
  const flipBack = get('.card-back button');
  function flip(toBack) {
    card.classList.toggle('flipped', toBack);
    front.inert = toBack;
    back.inert = !toBack;
    (toBack ? flipBack : front).focus({preventScroll:true});
  }
  front.addEventListener('click', () => flip(true));
  back.addEventListener('click', event => {
    if (!event.target.closest('a')) flip(false);
  });
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !back.inert) flip(false);
  });

  const share = get('.share-card');
  const shareLabel = share.querySelector('span');
  let shareTimer;
  share.addEventListener('click', async () => {
    const url = 'https://shafaex.netlify.app/contact';
    if (navigator.share) {
      try {
        await navigator.share({title:'Shafayat Uddin', url});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      shareLabel.textContent = 'Link copied!';
      clearTimeout(shareTimer);
      shareTimer = setTimeout(() => shareLabel.textContent = 'Share card', 1800);
    } catch {
      window.prompt('Copy the link to this card', url);
    }
  });

  const profiles = [...page.querySelectorAll('.contact-profiles a')];
  // Show the handle on contact. Only the first touch consumes a click.
  let preview;
  let firstTouch;
  function dismissPreview() {
    preview?.classList.remove('previewing');
    preview = firstTouch = null;
  }
  document.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    const profile = event.target.closest('.contact-profiles a');
    firstTouch = null;
    if (profile === preview) return;
    dismissPreview();
    if (profile && event.pointerType === 'touch') {
      preview = firstTouch = profile;
      profile.classList.add('previewing');
    }
  });
  get('.contact-profiles').addEventListener('pointercancel', dismissPreview);
  window.addEventListener('portfolio:navigate', dismissPreview);
  for (const profile of profiles) {
    profile.addEventListener('click', event => {
      if (firstTouch === profile && event.detail) {
        event.preventDefault();
        firstTouch = null;
      } else {
        dismissPreview();
      }
    });
    profile.addEventListener('blur', () => {
      if (preview === profile) dismissPreview();
    });
    const link = profile.cloneNode(false);
    link.setAttribute('aria-label', profile.querySelector('.profile-copy span').textContent);
    link.append(profile.firstElementChild.cloneNode(true));
    get('.card-profiles').append(link);
  }
  const vcard = [
    'BEGIN:VCARD', 'VERSION:3.0', 'N:Uddin;Shafayat;;;', 'FN:Shafayat Uddin',
    'EMAIL;TYPE=INTERNET:' + address, 'URL:https://shafaex.netlify.app/',
    ...profiles.map(link => 'URL:' + link.href), 'END:VCARD', ''
  ].join('\r\n');
  for (const save of page.querySelectorAll('.save-card')) {
    save.href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(vcard);
  }

  // Draw a fan of fine engraved curves across the card.
  const waves = get('.card-waves');
  for (let i = 0; i < 52; i++) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const t = i / 51;
    path.setAttribute('d', `M-10 ${78+70*t} C160 ${245-190*t} 193 ${-155+350*t} 320 ${40+62*t} S441 ${186-197*t} 500 10`);
    path.setAttribute('opacity', .12 + .55*t);
    waves.append(path);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let tiltFrame;
  function resetTilt() {
    cancelAnimationFrame(tiltFrame);
    card.removeAttribute('style');
  }
  scene.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse') return;
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(() => {
      const bounds = scene.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      card.style.setProperty('--rx', (0.5 - y) * 10 + 'deg');
      card.style.setProperty('--ry', (x - .5) * 12 + 'deg');
      card.style.setProperty('--x', x * 100 + '%');
      card.style.setProperty('--y', y * 100 + '%');
    });
  });
  scene.addEventListener('pointerleave', resetTilt);
  scene.addEventListener('pointercancel', resetTilt);
  window.addEventListener('portfolio:navigate', resetTilt);
  reduced.addEventListener('change', resetTilt);

  const clock = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Dhaka',hour:'numeric',minute:'2-digit',hour12:true});
  let tick;
  function showTime() {
    clearTimeout(tick);
    if (page.hidden || document.hidden) return;
    const now = new Date();
    const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type, p.value]));
    get('#dhaka-time').textContent = clock.format(now);
    get('#hours').setAttribute('transform', 'rotate(' + (30 * parts.hour + .5 * parts.minute) + ' 12 12)');
    get('#minutes').setAttribute('transform', 'rotate(' + 6 * parts.minute + ' 12 12)');
    tick = setTimeout(showTime, 60000 - now.getTime() % 60000);
  }
  window.addEventListener('portfolio:navigate', showTime);
  document.addEventListener('visibilitychange', showTime);
  showTime();
})();
