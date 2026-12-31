'use strict';

(() => {
  const page = document.querySelector('#view-contact');
  if (!page) return;
  const get = selector => page.querySelector(selector);
  const all = selector => [...page.querySelectorAll(selector)];

  const address = 'shafayat.slash@gmail.com';
  const topicMeta = {
    hello: { label: 'Hello', formValue: 'Hello', placeholder: 'Hey Shafayat,\n\nJust wanted to say hello...' },
    project: { label: 'Project', formValue: 'Project inquiry', placeholder: 'Hey Shafayat,\n\nI have a project in mind...' },
    hiring: { label: 'Hiring', formValue: 'Hiring opportunity', placeholder: 'Hey Shafayat,\n\nWanted to reach out about a role...' },
    idea: { label: 'Idea', formValue: 'New idea', placeholder: 'Hey Shafayat,\n\nI’ve got an idea I’d love to run by you...' }
  };

  // ===== 1. Native macOS Mail Composer (Netlify Form POST + receipt confirmation) =====
  const mailStage = get('#ct-mail-stage');
  const composer = get('#composer');
  const emailInput = get('#ct-email');
  const messageInput = get('#ct-message');
  const statusEl = get('#ct-status');
  const sendBtn = get('#ct-send');
  const sendLabel = sendBtn?.querySelector('span');
  const donePanel = get('#ct-mail-done');
  const doneTopicEl = get('#ct-done-topic');
  const againBtn = get('#ct-again');
  const topicsWrap = get('#ct-topics');
  const topicBtns = all('#ct-topics .ct-tp');
  const copyChip = get('#ct-copy-mail');
  const copyChipTxt = copyChip?.querySelector('.ct-mw-chip-txt');
  const defaultStatus = 'Usually replies within a day';

  function setStatus(text, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('is-err', isError);
  }

  topicBtns.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.topic || 'hello';
      const meta = topicMeta[key] || topicMeta.hello;
      topicsWrap?.style.setProperty('--tp-index', String(index));
      topicBtns.forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (composer?.elements.topic) composer.elements.topic.value = meta.formValue;
      if (messageInput) messageInput.placeholder = meta.placeholder;
    });
  });

  if (copyChip && copyChipTxt) {
    let copyTimer = 0;
    copyChip.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address);
        copyChip.classList.add('is-copied');
        copyChipTxt.textContent = 'Email copied';
      } catch {
        setStatus(address, false);
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyChip.classList.remove('is-copied');
        copyChipTxt.textContent = 'Shafayat Uddin';
      }, 1500);
    });
  }

  // Copy-only email buttons (never open external mail apps)
  all('[data-copy-email]').forEach(btn => {
    let timer = 0;
    const orig = btn.textContent;
    btn.addEventListener('click', async event => {
      event.stopPropagation();
      const val = btn.dataset.copyEmail || address;
      try {
        await navigator.clipboard.writeText(val);
        btn.classList.add('is-copied');
        btn.textContent = 'Email copied!';
      } catch {
        setStatus(val, false);
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.textContent = orig;
      }, 1500);
    });
  });

  messageInput?.addEventListener('input', () => {
    messageInput.setCustomValidity('');
    if (statusEl?.classList.contains('is-err')) setStatus(defaultStatus);
  });
  emailInput?.addEventListener('input', () => {
    if (statusEl?.classList.contains('is-err')) setStatus(defaultStatus);
  });

  composer?.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !sendBtn?.disabled) {
      event.preventDefault();
      composer.requestSubmit();
    }
  });

  composer?.addEventListener('submit', async event => {
    event.preventDefault();
    if (sendBtn?.disabled) return;
    const text = messageInput.value.trim();
    if (!text) {
      messageInput.setCustomValidity('Please add your message before sending.');
      messageInput.reportValidity();
      return;
    }

    const body = new URLSearchParams(new FormData(composer));
    body.set('form-name', composer.name);
    body.set('message', text);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    topicBtns.forEach(b => { b.disabled = true; });
    sendBtn.disabled = messageInput.readOnly = emailInput.readOnly = true;
    if (sendLabel) sendLabel.textContent = 'Sending…';
    setStatus('Sending…');

    try {
      const response = await fetch(composer.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Form submission failed');
      const activeKey = page.querySelector('#ct-topics .ct-tp.is-on')?.dataset.topic || 'hello';
      const activeMeta = topicMeta[activeKey] || topicMeta.hello;
      composer.reset();
      if (composer.elements.topic) composer.elements.topic.value = activeMeta.formValue;
      if (doneTopicEl) doneTopicEl.textContent = activeMeta.label;
      setStatus(defaultStatus);
      if (donePanel.hidden) {
        donePanel.hidden = false;
        // Establish the initial opacity before starting the first success transition.
        void donePanel.offsetWidth;
      }
      mailStage.classList.add('is-sent');
      composer.inert = true;
      donePanel.inert = false;
      if (!page.hidden) againBtn.focus({preventScroll: true});
    } catch {
      setStatus('Couldn’t confirm delivery. Try again or copy ' + address, true);
    } finally {
      clearTimeout(timeout);
      topicBtns.forEach(b => { b.disabled = false; });
      sendBtn.disabled = messageInput.readOnly = emailInput.readOnly = false;
      if (sendLabel) sendLabel.textContent = 'Send';
    }
  });

  againBtn?.addEventListener('click', () => {
    mailStage?.classList.remove('is-sent');
    composer.inert = false;
    donePanel.inert = true;
    messageInput?.focus({ preventScroll: true });
  });

  // ===== 2. Refined Classic 3D Tilt & Flip Business Card =====
  const scene = get('.card-scene');
  const card = get('.namecard');
  const front = get('.card-front');
  const back = get('.card-back');
  const flipBack = get('.card-back .flip-hint');

  function flip(toBack, focusTarget = false) {
    card?.classList.toggle('flipped', toBack);
    if (front) front.inert = toBack;
    if (back) back.inert = !toBack;
    if (focusTarget) (toBack ? flipBack : front)?.focus({ preventScroll: true });
  }
  front?.addEventListener('click', event => flip(true, event.detail === 0));
  back?.addEventListener('click', event => {
    if (event.target.closest('a, .card-mail, .card-qr-wrap')) return;
    flip(false, event.detail === 0);
  });
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && back && !back.inert) flip(false, true);
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let tiltFrame = 0;
  function resetTilt() {
    cancelAnimationFrame(tiltFrame);
    card?.removeAttribute('style');
  }
  scene?.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse') return;
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(() => {
      const bounds = scene.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      card.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg');
      card.style.setProperty('--x', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--y', (y * 100).toFixed(1) + '%');
    });
  });
  scene?.addEventListener('pointerleave', resetTilt);
  scene?.addEventListener('pointercancel', resetTilt);
  window.addEventListener('portfolio:navigate', resetTilt);
  reduced.addEventListener('change', resetTilt);

  // ===== 3. Share Card, Social Links Touch Preview, Card Back Icons & vCard =====
  const share = get('.share-card');
  const shareLabel = share?.querySelector('span');
  let shareTimer = 0;
  share?.addEventListener('click', async () => {
    const url = 'https://shafaex.netlify.app/contact';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Shafayat Uddin', url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      if (shareLabel) shareLabel.textContent = 'Link copied!';
      clearTimeout(shareTimer);
      shareTimer = setTimeout(() => { if (shareLabel) shareLabel.textContent = 'Share card'; }, 1800);
    } catch {
      window.prompt('Copy the link to this card', url);
    }
  });

  const profiles = all('.contact-profiles a');
  const profilesWrap = get('.contact-profiles');
  const cardProfiles = get('.card-profiles');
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
  profilesWrap?.addEventListener('pointercancel', dismissPreview);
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
    if (cardProfiles) {
      const link = profile.cloneNode(false);
      link.setAttribute('aria-label', profile.querySelector('.profile-copy span')?.textContent || '');
      link.append(profile.firstElementChild.cloneNode(true));
      cardProfiles.append(link);
    }
  }

  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Uddin;Shafayat;;;',
    'FN:Shafayat Uddin',
    'EMAIL;TYPE=INTERNET:' + address,
    'URL:https://shafaex.netlify.app/',
    ...profiles.map(link => 'URL:' + link.href),
    'END:VCARD',
    ''
  ].join('\r\n');
  for (const save of all('.save-card')) {
    save.href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(vcard);
  }

  // ===== 4. Live Dhaka Clock (pauses cleanly when off-screen or hidden) =====
  const timeEl = get('#dhaka-time');
  const hoursEl = get('#hours');
  const minutesEl = get('#minutes');
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  let tick = 0;
  function showTime() {
    clearTimeout(tick);
    if (page.hidden || document.hidden || !timeEl) return;
    const now = new Date();
    const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type, p.value]));
    timeEl.textContent = clock.format(now);
    hoursEl?.setAttribute('transform', 'rotate(' + (30 * Number(parts.hour) + 0.5 * Number(parts.minute)) + ' 12 12)');
    minutesEl?.setAttribute('transform', 'rotate(' + (6 * Number(parts.minute)) + ' 12 12)');
    tick = setTimeout(showTime, 60000 - (now.getTime() % 60000));
  }
  window.addEventListener('portfolio:navigate', showTime);
  document.addEventListener('visibilitychange', showTime);
  showTime();
})();
