'use strict';

(() => {
  const page = document.querySelector('#view-contact');
  if (!page) return;
  const get = selector => page.querySelector(selector);
  const all = selector => [...page.querySelectorAll(selector)];

  const address = 'shafayat.slash@gmail.com';
  const topicLabels = {
    project: 'Project inquiry',
    career: 'Career opportunity',
    collab: 'Collaboration idea',
    hello: 'Hello!'
  };

  // ===== 1. Native macOS Mail Composer (real Netlify Form POST + swoop animation) =====
  const mailStage = get('#ct-mail-stage');
  const composer = get('#composer');
  const emailInput = get('#ct-email');
  const messageInput = get('#ct-message');
  const statusEl = get('#ct-status');
  const sendBtn = get('#ct-send');
  const sendLabel = sendBtn?.querySelector('span');
  const donePanel = get('#ct-mail-done');
  const againBtn = get('#ct-again');
  const topicBtns = all('#ct-topics .ct-tp');
  const copyChip = get('#ct-copy-mail');
  const copyChipTxt = copyChip?.querySelector('.ct-mw-chip-txt');
  const defaultStatus = 'Usually replies within a day';

  function setStatus(text, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('is-err', isError);
  }

  topicBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      topicBtns.forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (composer?.elements.topic) {
        composer.elements.topic.value = topicLabels[btn.dataset.topic] || 'Project inquiry';
      }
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

  // Direct email buttons copy address cleanly instead of opening external mail apps
  all('[data-copy-email]').forEach(btn => {
    let timer = 0;
    const orig = btn.textContent;
    btn.addEventListener('click', async () => {
      const val = btn.dataset.copyEmail || address;
      try {
        await navigator.clipboard.writeText(val);
        btn.classList.add('is-copied');
        btn.textContent = 'Copied!';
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

  // Cmd/Ctrl + Enter sends from inside the Mail composer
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
    setStatus('Sending to Dhaka…');

    try {
      const response = await fetch(composer.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Form submission failed');
      composer.reset();
      const activeTopic = page.querySelector('#ct-topics .ct-tp.is-on')?.dataset.topic || 'project';
      if (composer.elements.topic) composer.elements.topic.value = topicLabels[activeTopic];
      setStatus(defaultStatus);
      mailStage.classList.add('is-sent');
      if (donePanel) donePanel.inert = false;
      againBtn?.focus({ preventScroll: true });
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
    if (donePanel) donePanel.inert = true;
    messageInput?.focus({ preventScroll: true });
  });

  // ===== 2. 3D Spring-Physics Swinging Studio Lanyard Badge =====
  const pivot = get('#ct-lanyard-pivot');
  const holo = get('#ct-badge-holo');
  const flipper = get('#ct-badge-flipper');
  const badgeFront = get('#ct-badge-front');
  const badgeBack = get('#ct-badge-back');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let angle = 0;
  let vel = 0;
  let dragging = false;
  let dragMoved = false;
  let pointerId = null;
  let startX = 0;
  let startAngle = 0;
  let rafId = 0;

  function renderSwing() {
    if (!pivot) return;
    pivot.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    holo?.style.setProperty('--holo', (angle * 2.2).toFixed(1) + '%');
  }

  function stepSpring() {
    if (page.hidden || document.hidden || reducedMotion.matches) {
      angle = 0;
      vel = 0;
      renderSwing();
      rafId = 0;
      return;
    }
    if (!dragging) {
      const force = -0.055 * angle;
      vel = (vel + force) * 0.92;
      angle += vel;
      if (Math.abs(angle) < 0.04 && Math.abs(vel) < 0.04) {
        angle = 0;
        vel = 0;
        renderSwing();
        rafId = 0;
        return;
      }
    }
    renderSwing();
    rafId = requestAnimationFrame(stepSpring);
  }

  function kickSwing(initialAngle = 6.5) {
    if (reducedMotion.matches || page.hidden) return;
    angle = initialAngle;
    vel = 0;
    if (!rafId) rafId = requestAnimationFrame(stepSpring);
  }

  pivot?.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.target.closest('button, a')) return;
    dragging = true;
    dragMoved = false;
    pointerId = event.pointerId;
    startX = event.clientX;
    startAngle = angle;
    if (!rafId && !reducedMotion.matches) rafId = requestAnimationFrame(stepSpring);
  });

  pivot?.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    if (!dragMoved && Math.abs(dx) > 5) {
      dragMoved = true;
      pivot.setPointerCapture?.(event.pointerId);
    }
    if (!dragMoved) return;
    const next = Math.max(-32, Math.min(32, startAngle - dx * 0.19));
    vel = (next - angle) * 0.65;
    angle = next;
    if (reducedMotion.matches) renderSwing();
  });

  function stopDrag(event) {
    if (!dragging || (event && event.pointerId !== pointerId)) return;
    dragging = false;
    pointerId = null;
    if (!rafId && !reducedMotion.matches) rafId = requestAnimationFrame(stepSpring);
  }
  pivot?.addEventListener('pointerup', stopDrag);
  pivot?.addEventListener('pointercancel', stopDrag);
  pivot?.addEventListener('lostpointercapture', stopDrag);

  function setFlipped(toBack) {
    flipper?.classList.toggle('is-flipped', toBack);
    if (badgeFront) badgeFront.inert = toBack;
    if (badgeBack) badgeBack.inert = !toBack;
    if (!toBack) badgeFront?.focus({ preventScroll: true });
  }

  badgeFront?.addEventListener('click', () => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    setFlipped(true);
  });
  badgeFront?.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setFlipped(true);
    }
  });
  badgeBack?.addEventListener('click', event => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    if (event.target.closest('a, button, .ct-badge-qr')) return;
    setFlipped(false);
  });
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && flipper?.classList.contains('is-flipped')) {
      setFlipped(false);
    }
  });

  // ===== 3. Classic Social Touch Preview, vCard Download & Share Card =====
  const socialLinks = all('.contact-profiles a');
  const profilesWrap = get('.contact-profiles');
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
  for (const profile of socialLinks) {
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
  }

  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Uddin;Shafayat;;;',
    'FN:Shafayat Uddin',
    'EMAIL;TYPE=INTERNET:' + address,
    'URL:https://shafaex.com/',
    ...socialLinks.map(link => 'URL:' + link.href),
    'END:VCARD',
    ''
  ].join('\r\n');
  for (const save of all('.save-card')) {
    save.href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(vcard);
  }

  const shareBtn = get('.share-card');
  const shareLabel = shareBtn?.querySelector('span');
  let shareTimer = 0;
  shareBtn?.addEventListener('click', async () => {
    const url = 'https://shafaex.com/contact';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Shafayat Uddin', url });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      if (shareLabel) shareLabel.textContent = 'Copied';
      clearTimeout(shareTimer);
      shareTimer = setTimeout(() => { if (shareLabel) shareLabel.textContent = 'Share'; }, 1600);
    } catch {
      window.prompt('Copy the link to this card', url);
    }
  });

  // ===== 4. Live Dhaka Time & Navigation Lifecycle =====
  const dhakaTimeEl = get('#dhaka-time');
  const clockFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  let clockTimer = 0;

  function showTime() {
    clearTimeout(clockTimer);
    if (page.hidden || document.hidden) return;
    const now = new Date();
    if (dhakaTimeEl) dhakaTimeEl.textContent = clockFmt.format(now);
    clockTimer = setTimeout(showTime, 60000 - (now.getTime() % 60000));
  }

  window.addEventListener('portfolio:navigate', () => {
    showTime();
    if (!page.hidden) {
      kickSwing(6.5);
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      angle = 0;
      vel = 0;
      renderSwing();
    }
  });
  document.addEventListener('visibilitychange', showTime);
  showTime();
  if (!page.hidden) kickSwing(6.5);
})();
