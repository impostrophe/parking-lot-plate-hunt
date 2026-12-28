(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const icons = {
    chevron: '<path d="m6 9 6 6 6-6"/>',
    book: '<path d="M3.5 5.2c3-1.3 5.8-1 8.5.8 2.7-1.8 5.5-2.1 8.5-.8v13.5c-3-1.2-5.9-.9-8.5 1-2.6-1.9-5.5-2.2-8.5-1zM12 6v13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    pencil: '<path d="m5 15-1 5 5-1 11-11-4-4zM14 6l4 4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>'
  };
  document.querySelectorAll('[data-icon]').forEach((node) => {
    node.outerHTML = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">' + icons[node.dataset.icon] + '</svg>';
  });
  const records = window.PLATES;
  const states = records.filter(p => p.group === 'state');
  const domestic = p => p.group === 'state' || p.group === 'dc';
  const visiblePlates = () => showForeign ? records : records.filter(domestic);
  const visibleBonuses = () => visiblePlates().filter(p => p.group !== 'state');
  const foreignKey = 'plate-trip.show-foreign.v1';
  let showForeign = true;
  try { showForeign = localStorage.getItem(foreignKey) !== 'off'; } catch {}

  function countSpotted(plates, found) {
    return plates.filter(p => found.has(p.code)).length;
  }
  const key = 'plate-trip.trips.v1';
  const today = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  };
  function makeTrip(name, start, end = '') {
    return { id: crypto.randomUUID(), name, start, end, spotted: [] };
  }
  const store = ParkTrips.storage($('storage-warning'));
  let trips = store.read() || [];
  let activeDay = today();
  let preview;
  function reopen() {
    const id = ParkTrips.plateId();
    return trips.some(t => t.id === id) ? id : ParkTrips.dailyId();
  }
  function chooseTrip(id, share = true) {
    selected = id;
    ParkTrips.choosePlate(id);
    if (share && (!ParkTrips.isDaily(id) || returnToPark)) ParkTrips.select(id);
  }
  let selected = reopen();
  let view = 'missing';
  let timer;
  let undoAction;
  // Preserve the existing mute preference on upgraded installs.
  let soundOn = true;
  window.addEventListener('fieldsettings',()=>{try{soundOn=localStorage.getItem('plate-trip.sound.v1')!=='off'}catch{}});
  try { soundOn = localStorage.getItem('plate-trip.sound.v1') !== 'off'; } catch {}
  let audio;
  let volume;
  let chimeSequence = 0;
  // Pick a different phrase on consecutive plays of each action.
  // Each pair is a MIDI melody and its note start times in seconds.
  const phrases = {
    find: [
      [[74,78,81,86], [0,.095,.19,.38]],
      [[69,76,78,81,88], [0,.08,.2,.29,.45]],
      [[78,81,83,90], [0,.15,.23,.42]],
      [[74,81,78,83,86], [0,.085,.17,.33,.44]],
      [[71,74,78,83], [0,.07,.18,.35]],
      [[81,78,76,81,86], [0,.09,.18,.31,.5]]
    ],
    repeat: [
      [[74,81], [0,.09]], [[78,83,86], [0,.06,.14]],
      [[69,74,78], [0,.075,.15]], [[81,88], [0,.12]]
    ],
    remove: [
      [[81,74,78], [0,.078,.17]], [[78,69,74], [0,.075,.16]],
      [[83,76,81], [0,.07,.155]]
    ]
  };
  const lastPhrase = {};
  function nextPhrase(kind) {
    const set = phrases[kind];
    const last = lastPhrase[kind];
    const index = last === undefined ? Math.floor(Math.random() * set.length)
      : (last + 1 + Math.floor(Math.random() * (set.length - 1))) % set.length;
    lastPhrase[kind] = index;
    return set[index];
  }
  async function playChime(kind, count, goal, flying = false) {
    if (!soundOn) return;
    const sequence = ++chimeSequence;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio ||= new Audio();
      if (audio.state !== 'running') await audio.resume();
      if (!soundOn || sequence !== chimeSequence) return;
      const now = audio.currentTime;
      if (volume) volume.gain.setTargetAtTime(0, now, .01);
      const output = audio.createGain();
      volume = output;
      output.gain.value = .19;
      output.connect(audio.destination);
      let voices = 0;
      function strike(frequency, delay, duration, strength, type) {
        const start = now + delay;
        const tone = audio.createOscillator();
        const envelope = audio.createGain();
        tone.frequency.value = frequency; tone.type = type;
        envelope.gain.setValueAtTime(.001, start);
        envelope.gain.exponentialRampToValueAtTime(strength, start + .007);
        envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
        tone.connect(envelope).connect(output);
        voices++;
        tone.onended = () => {
          tone.disconnect(); envelope.disconnect();
          if (--voices === 0) {
            output.disconnect();
            if (volume === output) volume = null;
          }
        };
        tone.start(start); tone.stop(start + duration + .01);
      }
      const hz = midi => 440 * 2 ** ((midi - 69) / 12);
      if (kind === 'bling') {
        // One bright bell with a quiet upper shimmer, short enough for a fast second tap.
        strike(hz(86), 0, .21, .43, 'sine');
        strike(hz(98), 0, .085, .15, 'sine');
        strike(hz(93), .045, .14, .22, 'sine');
        return;
      }
      const [notes, times] = nextPhrase(kind);
      if (kind === 'remove') {
        notes.forEach((note,i) => {
          strike(hz(note), times[i], i === 2 ? .32 : .16, .38, 'triangle');
          strike(hz(note - 12), times[i], .18, .22, 'sine');
        });
        return;
      }
      if (kind === 'repeat') {
        notes.forEach((note,i) => {
          strike(hz(note), times[i], .31, .46, 'sine');
          strike(hz(note + 12), times[i], .12, .14, 'triangle');
        });
        return;
      }
      if (flying) {
        strike(hz(90), .85, .22, .2, 'sine');
        strike(hz(98), .89, .18, .12, 'sine');
      }
      const complete = count === goal;
      const milestone = count % 10 === 0 || count === 25;
      strike(245, 0, .075, .28, 'triangle');
      strike(1750, 0, .045, .14, 'sine');
      const finish = times.at(-1);
      notes.forEach((note, i) => {
        const length = times[i] === finish ? .49 : .26;
        strike(hz(note), times[i], length, .42, 'triangle');
        strike(hz(note) * 2.76, times[i], .095, .12, 'sine');
      });
      [50, 66, 69].forEach((note, i) => strike(hz(note), finish + i * .022, .46, .18, 'sine'));
      if (milestone) strike(hz(90), .68, .38, .23, 'sine');
      if (complete) {
        strike(hz(93), .81, .28, .28, 'triangle');
        strike(hz(98), .97, .5, .25, 'sine');
      }
    } catch { /* Plate tracking remains available when the browser disables audio. */ }
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const collecting = new Map();
  function clearFlights() {
    for (const effect of collecting.values()) {
      clearTimeout(effect.launch);
      effect.flight?.cancel();
      effect.face.remove();
      effect.slot.remove();
    }
    collecting.clear();
    $('flight-layer').replaceChildren();
    $('plates').querySelectorAll('.plate-star,.plus-one').forEach(node => node.remove());
  }
  // Use local coordinates for bursts so they stay on the plate during a scroll.
  function burst(host, repeat = false) {
    const colors = ['#ffb61b','#16d9ac','#ff58aa','#7864ff'];
    const size = repeat ? 4 : 12;
    for (let i=0; i<size; i++) {
      const a = (i + .5) * 2 * Math.PI / size;
      const star = document.createElement('span');
      star.className = 'plate-star';
      star.setAttribute('aria-hidden','true');
      star.textContent = '✦';
      star.style.color = colors[i % colors.length];
      const w = repeat ? 15 : 53;
      star.style.left = (repeat ? 20 : 50) + w * Math.cos(a) + '%';
      star.style.top = (repeat ? 20 : 50) + (repeat ? 25 : 56) * Math.sin(a) + '%';
      host.append(star);
      const position = 'translate(-50%,-50%) ';
      const animation = star.animate([
        {transform:position+'translate('+(-15*Math.cos(a))+'px,'+(-12*Math.sin(a))+'px) scale(.1)',opacity:0},
        {transform:position+'rotate(16deg) scale('+(i%3===0 ? 1.22 : .84)+')',opacity:1,offset:.4},
        {transform:position+'translateY(-13px) rotate(40deg) scale(.2)',opacity:0}
      ], {duration:repeat ? 285 : 420, delay:repeat ? 0 : 55 + (i%3)*30,fill:'both'});
      animation.onfinish = animation.oncancel = () => star.remove();
    }
  }
  function cheerInPlace(button, repeat) {
    if (!canAnimate()) return;
    // Animate the artwork rather than the hit area so rapid taps always land.
    button.querySelectorAll('.plate-star,.plus-one').forEach(node => node.remove());
    const image = button.querySelector('.reference-plate');
    image.getAnimations().forEach(animation => animation.cancel());
    image.animate(repeat ? [
      {transform:'scale(.95)'}, {transform:'scale(1.04) rotate(1.5deg)'}, {transform:'none'}
    ] : [
      {transform:'scale(.93)'}, {transform:'translateY(-6px) scale(1.09) rotate(-4deg)'},
      {transform:'rotate(2deg) scale(1.02)'}, {transform:'none'}
    ], {duration:repeat ? 245 : 440, easing:'ease-out'});
    button.querySelector('.times-seen').animate([
      {transform:'scale(.8)'},{transform:'scale(1.38) rotate(-7deg)'},{transform:'none'}
    ], {duration:320});
    if (!repeat) {
      $('found-count').animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'none'}],{duration:330});
    } else {
      const point = document.createElement('span');
      point.className = 'pick-spark plus-one';
      point.setAttribute('aria-hidden','true');
      point.textContent = '+1';
      button.append(point);
      const pop = point.animate([
        {transform:'translateY(10px) scale(.4)',opacity:0},
        {transform:'translateY(-4px) scale(1.1)',opacity:1,offset:.25},
        {transform:'translateY(-8px)',opacity:1,offset:.67},
        {transform:'translateY(-20px) scale(.85)',opacity:0}
      ],{duration:485,easing:'ease-out'});
      pop.onfinish = pop.oncancel = () => point.remove();
    }
    burst(button, repeat);
  }
  function trail(from, dx, dy) {
    // Leave a short trail of glints behind the plate on its way to Spotted.
    for (let i=1; i<=7; i++) {
      const t = i/9;
      const star = document.createElement('span');
      star.className = 'flight-star';
      star.textContent = '✦';
      star.style.left = from.left + from.width/2 + dx*t + (i%2 ? 7 : -7) + 'px';
      star.style.top = from.top + from.height/2 + dy*t - 10 + 'px';
      star.style.color = i%2 ? '#ffb311' : '#09bdcc';
      $('flight-layer').append(star);
      const flash = star.animate([
        {transform:'scale(.25)',opacity:0},
        {transform:'scale(1)',opacity:1,offset:.3},
        {transform:'translateY(8px) rotate(60deg) scale(.25)',opacity:0}
      ],{delay:65+29*i,duration:180,fill:'both'});
      flash.onfinish = flash.oncancel = () => star.remove();
    }
  }
  function liftPlate(button) {
    if (reducedMotion.matches || !button.animate) return;
    const code = button.dataset.code;
    const slot = document.createElement('div');
    slot.className = 'collection-slot';
    slot.setAttribute('aria-hidden', 'true');
    const face = document.createElement('div');
    face.className = 'prize-plate';
    // The saved counters are updated by render. Don't fly the old total across the screen.
    const artwork = button.querySelector('.reference-plate');
    // Keep the rest of the grid steady if both plates in a row lift at once.
    slot.style.marginTop = Math.max(0, artwork.offsetTop) + 'px';
    face.append(artwork);
    const stamp = document.createElement('span');
    stamp.className = 'plate-stamp';
    stamp.textContent = '✓ Spotted';
    face.append(stamp);
    slot.append(face);
    burst(face);
    const effect = {slot, face};
    collecting.set(code, effect);
    effect.launch = setTimeout(() => {
      const from = slot.getBoundingClientRect();
      const target = $('found-count').getBoundingClientRect();
      const dx = target.left + target.width / 2 - from.left - from.width / 2;
      const dy = target.top + target.height / 2 - from.top - from.height / 2;
      Object.assign(face.style, {left: from.left + 'px', top: from.top + 'px', width: from.width + 'px'});
      face.classList.add('airborne');
      trail(from, dx, dy);
      $('flight-layer').append(face);
      effect.flight = face.animate([
        { transform: 'translateY(-8px) rotate(-4deg) scale(1.06)', opacity: 1 },
        { transform: 'translate(' + dx * .58 + 'px,' + (dy * .63 - 12) + 'px) rotate(3deg) scale(.36)', opacity: .94, offset: .65 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.055)', opacity: .1 }
      ], {duration: 335, easing: 'cubic-bezier(.44,.02,.52,1)', fill: 'forwards'});
      effect.flight.onfinish = () => {
        collecting.delete(code);
        slot.remove(); face.remove();
        if (!collecting.size && !$('plates').childElementCount) render();
        const landing = $('found-count').getBoundingClientRect();
        sparkle(landing.left + landing.width/2, landing.top + landing.height/2, false);
        $('found-count').animate([{transform:'scale(1)'},{transform:'scale(1.24)',offset:.32},{transform:'scale(1)'}], {duration:230});
      };
    }, 550);
  }
  reducedMotion.addEventListener('change', () => { clearFlights(); render(); });
  function save() {
    try { store.write(trips); $('storage-warning').hidden = true; }
    catch { $('storage-warning').hidden = false; }
  }

  function rollover() {
    if (activeDay === today()) return;
    activeDay = today();
    selected = ParkTrips.dailyId();
    ParkTrips.choosePlate(selected);
    clearFlights();
    clearToast();
    if (picker.open) picker.close();
    if (sheet.open) sheet.close();
    if (view === 'found') view = 'missing';
  }
  function current() {
    rollover();
    const saved = trips.find(t => t.id === selected);
    if (saved) return saved;
    selected = ParkTrips.dailyId();
    if (!preview || preview.id !== selected) {
      preview = {id:selected, name:new Date(activeDay + 'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})+' hunt', start:activeDay, end:'', spotted:[]};
    }
    return preview;
  }
  function refreshData() { if ($('storage-warning').hidden) trips = store.read() || trips; }
  const formatter = new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', year:'numeric'});
  function formatDates(t) {
    const date = (s) => formatter.format(new Date(s + 'T12:00:00'));
    return date(t.start) + (t.end && t.end !== t.start ? ' – ' + date(t.end) : '');
  }
  const feedback = ParkTrips.feedback();
  function clearToast() {
    clearTimeout(timer);
    $('toast').hidden = true;
    $('toast').classList.remove('fading');
    undoAction = null;
  }
  function notify(message, undo) {
    clearToast();
    $('notice').textContent = $('storage-warning').hidden ? message : 'Unsaved · Keep this tab open';
    $('undo').hidden = !undo;
    undoAction = undo;
    $('toast').hidden = false;
    feedback.announce($('notice').textContent);
    timer = setTimeout(() => {
      if (undo && feedback.hold) return;
      $('toast').classList.add('fading');
      timer = setTimeout(() => {
        if (undo && feedback.hold) $('toast').classList.remove('fading');
        else clearToast();
      }, 300);
    }, undo ? 3600 : 2300);
  }
  $('undo').onfocus = () => $('toast').classList.remove('fading');
  $('undo').onclick = () => { const fn = undoAction; clearToast(); if (fn) fn(); };
  // Old trips only recorded membership and sometimes a last sighting.
  // Give that single sighting a stable ID so importing a backup is idempotent.
  function sightings(t, code) {
    return t.sightings?.[code] ?? (t.spotted.includes(code)
      ? [{id:'legacy', date:t.lastSeen?.[code] || null}] : []);
  }
  // Removed plates keep all their events for lifetime stats. A new event
  // marks the plate spotted again without reactivating earlier events.
  function historyCodes(t) {
    return new Set([...t.spotted, ...Object.keys(t.sightings || {})]);
  }
  function setSightings(t, code, events) {
    t.sightings ||= {};
    t.lastSeen ||= {};
    if (!events.length) {
      delete t.sightings[code];
      delete t.lastSeen[code];
      t.spotted = t.spotted.filter(c => c !== code);
      return;
    }
    t.sightings[code] = events;
    if (events.some(event => !event.lifetimeOnly)) {
      if (!t.spotted.includes(code)) t.spotted.push(code);
    } else {
      t.spotted = t.spotted.filter(c => c !== code);
    }
    const date = events.at(-1).date;
    if (date) t.lastSeen[code] = date;
    else delete t.lastSeen[code];
  }
  function lifetimeStats() {
    const stats = new Map();
    for (const trip of trips) for (const code of historyCodes(trip)) {
      const item = stats.get(code) || {total:0, date:''};
      const events = sightings(trip, code);
      item.total += events.length;
      const date = events.at(-1)?.date;
      if (date && date > item.date) item.date = date;
      stats.set(code, item);
    }
    return stats;
  }
  let linkedPlate;
  function showInstruction() {
    const hint = $('instruction');
    const plate = linkedPlate;
    hint.classList.toggle('linked-hint', !!plate);
    if (plate) {
      hint.textContent = current().spotted.includes(plate.code)
        ? 'Seen ' + plate.name + ' again? Tap to add one.'
        : 'Spotted ' + plate.name + '? Tap its plate.';
      return;
    }
    hint.textContent = view === 'found' ? 'Tap a plate to spot it again or send it back.'
      : view === 'all' ? 'One tap per sighting. ✓ means spotted this trip.'
      : 'Tap to spot. Counts and days cover all trips.';
  }
  function clearLink() {
    if (!linkedPlate) return;
    linkedPlate = null;
    const plate = document.querySelector('.linked-plate');
    plate?.classList.remove('linked-plate');
    plate?.removeAttribute('aria-describedby');
    showInstruction();
  }
  function render() {
    const t = current();
    const stats = lifetimeStats();
    const showSpotted = view === 'found';
    $('edit').hidden = t === preview && !trips.includes(t);
    const found = new Set(t.spotted);
    const count = countSpotted(states, found);
    const pool = visiblePlates();
    const collected = countSpotted(pool, found);
    const daily = t.id === ParkTrips.dailyId();
    $('trip-name').textContent = daily && !trips.includes(t) ? 'Today’s hunt' : t.name;
    $('trip-status').textContent = daily ? 'Resets at midnight' : 'Saved trip';
    $('trip-date').textContent = formatDates(t);
    $('total').textContent = count;
    $('bonus-total').textContent = countSpotted(visibleBonuses(), found);
    $('foreign-toggle').textContent = showForeign ? 'Hide foreign plates' : 'Show foreign plates';
    $('foreign-toggle').setAttribute('aria-pressed', String(showForeign));
    $('percent').textContent = Math.round(100 * count / states.length) + '%';
    $('progress').value = count;
    $('missing-count').textContent = pool.length - collected;
    $('found-count').textContent = collected;
    $('all-count').textContent = pool.length;
    for (const tab of ['missing','found','all']) {
      $(tab).setAttribute('aria-pressed', String(tab === view));
    }
    showInstruction();
    const matches = pool.filter(p => view === 'all' || found.has(p.code) === showSpotted || collecting.has(p.code));
    const grid = $('plates');
    const existing = new Map(Array.from(grid.querySelectorAll('button'), b => [b.dataset.code, b]));
    const buttons = matches.map(p => {
      if (collecting.has(p.code)) return collecting.get(p.code).slot;
      let b = existing.get(p.code);
      if (!b) {
        b = document.createElement('button');
        b.className = 'plate-button';
        b.dataset.code = p.code;
        const image = new Image();
        image.className = 'reference-plate';
        image.alt = '';
        image.onerror = () => {
          const fallback = document.createElement('span');
          fallback.className = 'reference-plate';
          fallback.innerHTML = window.renderPlate(p.code);
          image.replaceWith(fallback);
        };
        image.src = '/vanity/' + p.code + '.webp';
        b.append(image);
      }
      const {total, date} = stats.get(p.code) || {total:0};
      const days = date ? Math.max(0, (Date.parse(today()) - Date.parse(date)) / 86400000) : null;
      const age = days === null ? (total ? 'Date unknown' : 'Never seen') :
        days === 0 ? 'Seen today' : 'Last seen ' + days + (days === 1 ? ' day ago' : ' days ago');
      const visits = b.querySelector('.visits') || document.createElement('span');
      visits.className = 'visits';
      visits.replaceChildren();
      if (!visits.parentNode) b.append(visits);
      const countBadge = document.createElement('span');
      countBadge.className = 'times-seen';
      countBadge.textContent = '×' + total;
      countBadge.title = 'All-time sightings';
      visits.append(countBadge);
      if (days !== null) {
        const badge = document.createElement('span');
        badge.className = 'last-seen';
        badge.textContent = days + 'd';
        badge.title = age;
        visits.append(badge);
      }
      const checked = view === 'all' && found.has(p.code);
      b.classList.toggle('checked', checked);
      b.setAttribute('aria-label', (showSpotted ? 'Manage sightings of ' : checked ? 'Spot again, ' : 'Spot ') + p.name +
        (checked ? ', spotted this trip' : '') + ', seen ' + (total === 1 ? 'once' : total + ' times') + ' across all trips, ' + age);
      return b;
    });
    // Keep a plate in its own grid cell while another find is animating.
    const keep = new Set(buttons);
    for (const child of Array.from(grid.children)) if (!keep.has(child)) child.remove();
    buttons.forEach((node, index) => {
      if (grid.children[index] !== node) grid.insertBefore(node, grid.children[index] || null);
    });
    $('empty').hidden = !!buttons.length;
    if (!buttons.length) {
      const title = showSpotted ? 'Your first plate goes here' : 'All ' + pool.length + ' plates spotted!';
      const detail = showSpotted ? 'Choose a plate in To spot to add it to this trip.' : !showForeign ? 'You’ve found every state and D.C. Show foreign plates to find more.' : 'Your collection is complete. Start a new trip whenever you’re ready.';
      $('empty').innerHTML = '<h3>' + title + '</h3><p>' + detail + '</p>';
      const action = document.createElement('button');
      action.className = 'btn primary';
      if (showSpotted) {
        action.textContent = 'See plates to spot';
        action.onclick = () => switchView('missing');
      } else if (!showForeign) {
        action.textContent = 'Show foreign plates';
        action.onclick = () => { showForeign = true; try { localStorage.setItem(foreignKey, 'on'); } catch {} switchView('missing'); };
      } else {
        action.textContent = 'New trip';
        action.onclick = () => tripForm(true);
      }
      $('empty').append(action);
    }
  }
  function switchView(next) {
    const leavingEmpty = $('empty').contains(document.activeElement);
    clearLink();
    clearFlights(); clearToast(); view = next; render();
    if (leavingEmpty && feedback.keyboard) feedback.focus($(view));
  }
  for (const tab of ['missing','found','all']) $(tab).onclick = () => switchView(tab);
  $('foreign-toggle').onclick = () => {
    showForeign = !showForeign;
    try { localStorage.setItem(foreignKey, showForeign ? 'on' : 'off'); } catch {}

    switchView(view);
  };
  const picker = $('quick-pick');
  const pickArt = $('pick-art');
  const canAnimate = () => !reducedMotion.matches && !!picker.animate;
  $('dismiss-pick').onclick = () => picker.close();
  picker.onclick = e => { if (e.target === picker) picker.close(); };

  function showPlate(b, plate, choose) {
    void playChime('bling');
    clearToast();
    pickArt.replaceChildren(b.querySelector('.reference-plate').cloneNode(true));
    picker.setAttribute('aria-label', plate.name + ' spotted this trip');
    $('spot-again').onclick = () => choose(true);
    $('send-back').onclick = () => choose(false);
    picker.showModal();
    if (!canAnimate()) return;
    const from = b.getBoundingClientRect(), to = pickArt.getBoundingClientRect();
    const dx = from.left + from.width/2 - to.left - to.width/2;
    const dy = from.top + from.height/2 - to.top - to.height/2;
    pickArt.animate([
      {transform:'translate(' + dx + 'px,' + dy + 'px) scale(' + from.width/to.width + ') rotate(3deg)'},
      {transform:'scale(1.08) rotate(-2deg)', offset:.72},
      {transform:'none'}
    ], {duration:235, easing:'ease-out'});
  }

  function sparkle(x, y, add) {
    const colors = ['#ffbe27','#25edcf','#ff65b4','#846bff'];
    for (let i=0; i<9; i++) {
      const star = document.createElement('span');
      star.className = 'pick-spark';
      const angle = i * Math.PI/4;
      const plus = i === 8 && add;
      star.textContent = plus ? '+1' : '✦';
      if (plus) star.classList.add('plus-one');
      else star.style.color = colors[i % colors.length];
      star.style.left = x + 'px';
      star.style.top = y + 'px';
      $('flight-layer').append(star);
      const r = (add ? 60 : 33) + i%2*14;
      const dx = plus ? 0 : r*Math.cos(angle), dy = plus ? -46 : r*Math.sin(angle);
      const dest = 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px)';
      const pop = star.animate([
        {transform:'translate(-50%,-50%) scale(.3)',opacity:0},
        {transform:dest+' scale(1.1)',opacity:1,offset:.46},
        {transform:dest,opacity:1,offset:.72},
        {transform:dest+' translateY(-12px) scale(.7)',opacity:0}
      ],{duration:plus?580:390,easing:'ease-out'});
      pop.onfinish = pop.oncancel = () => star.remove();
    }
  }

  function flyChoice(from, target, add) {
    if (!canAnimate()) return;
    const to = target.getBoundingClientRect();
    const x = to.left + to.width/2, y = to.top + to.height/2;
    const dx = x - from.left - from.width/2, dy = y - from.top - from.height/2;
    const copy = pickArt.firstElementChild.cloneNode(true);
    copy.classList.add('pick-flight');
    Object.assign(copy.style, {left:from.left+'px', top:from.top+'px', width:from.width+'px'});
    $('flight-layer').append(copy);
    const flight = copy.animate([
      {transform:'rotate(-3deg)'},
      {transform:'translate(' + dx*.4 + 'px,' + (dy*.35-24) + 'px) rotate(' + (add?6:-13) + 'deg) scale(.83)', offset:.4},
      {transform:'translate(' + dx + 'px,' + dy + 'px) scale(' + (add?to.width/from.width:.08) + ')',opacity:add ? .95 : .2}
    ], {duration:add?235:300,easing:'ease-in-out'});
    flight.oncancel = () => copy.remove();
    flight.onfinish = () => {
      copy.remove();
      if (!target.isConnected || reducedMotion.matches) return;
      target.animate([{transform:'scale(.93)'},{transform:'scale(1.12)'},{transform:'none'}], {duration:240});
      sparkle(x,y,add);
    };
  }
  $('plates').onclick = (e) => {
    clearLink();
    const b = e.target.closest('button[data-code]');
    if (!b) return;
    const code = b.dataset.code;
    const plate = records.find(p => p.code === code);
    refreshData();
    const trip = current();
    const prior = sightings(trip, code);
    const keyboard = e.detail === 0;
    const spotted = trip.spotted.includes(code);
    if (view !== 'found') {
      if (view === 'missing' && spotted) { render(); return; }
      recordSighting(b, plate, trip, prior, true, keyboard);
      return;
    }
    if (!spotted) { render(); return; }
    showPlate(b, plate, add => {
      const from = pickArt.getBoundingClientRect();
      picker.close();
      refreshData();
      const t = current();
      const before = sightings(t, code);
      if (t.id !== trip.id || JSON.stringify(before) !== JSON.stringify(prior)) {
        render();
        notify('Sightings changed. Please tap the plate again.');
        return;
      }
      recordSighting(b, plate, t, before, add, keyboard);
      flyChoice(from, add ? b : $('missing-count'), add);
    });
  };
  function recordSighting(b, plate, t, before, add, keyboard) {
    const code = plate.code;
    // Flying prizes still occupy cells but cannot be focused. Count only
    // actionable plates so fast Enter presses don't jump over the next one.
    const focusAt = Array.from($('plates').querySelectorAll('button')).indexOf(b);
    const alreadySpotted = t.spotted.includes(code);
    if (view === 'missing') liftPlate(b);
    const after = add ? [...before, {id:crypto.randomUUID(), date:today()}]
      : before.map(event => ({...event, lifetimeOnly:true}));
    if (add && !trips.includes(t)) {
      trips.unshift(t);
      preview = null;
    }
    setSightings(t, code, after);
    save(); render();
    if (add && view === 'all') cheerInPlace(b, alreadySpotted);
    const isBonus = plate.group !== 'state';
    const category = isBonus ? visibleBonuses() : states;
    const count = countSpotted(category, new Set(t.spotted));
    void playChime(!add ? 'remove' : alreadySpotted ? 'repeat' : 'find', count, category.length, collecting.has(code));
    const percent = Math.round(100 * count / category.length);
    const progressMessage = isBonus ? percent + '% of bonuses' : percent + '% complete';
    const message = !add ? plate.name + ' · Back in To Spot'
      : alreadySpotted ? plate.name + ' · ×' + lifetimeStats().get(code).total + ' all time'
      : plate.name + ' · ' + progressMessage;
    notify(message, () => {
      clearFlights();
      refreshData();
      const original = trips.find(x => x.id === t.id);
      const unchanged = original && JSON.stringify(sightings(original, code)) === JSON.stringify(after);
      if (unchanged) {
        setSightings(original, code, before);
        if (ParkTrips.isDaily(original.id) && !historyCodes(original).size &&
            !Object.keys(ParkTrips.catalogs).some(k => original[k])) {
          trips = trips.filter(item => item !== original);
          preview = null;
        }
        save();
      }
      render();
      if (feedback.keyboard) feedback.focus($('plates').querySelector('[data-code="'+code+'"]') || $(view));
      if (!unchanged) notify('Sightings changed. Please check this plate again.');
      else feedback.announce($('storage-warning').hidden ? plate.name + ' · Last change undone' : 'Unsaved · Keep this tab open');
    });
    if (keyboard || feedback.keyboard) {
      const remaining = $('plates').querySelectorAll('button');
      feedback.focus(remaining[Math.min(focusAt, remaining.length - 1)] || $(view));
    }
  }
  const sheet = $('sheet');
  sheet.setAttribute('aria-labelledby', 'sheet-title');
  function openSheet(title) {
    if (collecting.size) { clearFlights(); render(); }
    clearToast();
    $('sheet-title').textContent = title;
    $('sheet-content').replaceChildren();
    if (!sheet.open) sheet.showModal();
  }
  $('close').onclick = () => sheet.close();
  sheet.addEventListener('click', e => {
    if (e.target !== sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) sheet.close();
  });
  function tripForm(isNew) {
    refreshData();
    const editingId = current().id;
    const t = current();
    openSheet(isNew ? 'New trip' : 'Edit trip');
    const form = document.createElement('form');
    form.innerHTML = '<label class="field">Trip name<input name="name" required maxlength="80" placeholder="e.g. Disney World" autocomplete="off"></label><div class="dates"><label class="field">Start date<input name="start" type="date" required></label><label class="field">End date (optional)<input name="end" type="date"></label></div><p class="dialog-note"></p><button class="btn primary dialog-action"></button>';
    const fields = form.elements;
    fields.name.value = isNew ? '' : t.name;
    fields.start.value = isNew ? today() : t.start;
    fields.end.value = isNew ? '' : t.end;
    fields.end.min = fields.start.value;
    fields.start.oninput = () => { fields.end.min = fields.start.value; };
    fields.name.oninput = () => fields.name.setCustomValidity('');
    form.querySelector('p').textContent = isNew ? 'Your previous trip stays in My trips. Start fresh with 50 states and ' + visibleBonuses().length + (showForeign ? ' bonus plates to spot.' : ' bonus plate to spot.') : 'Changes are saved in this browser.';
    const submit = form.querySelector('button');
    submit.textContent = isNew ? 'Start trip' : 'Save changes';
    const note = form.querySelector('p');
    const normal = note.textContent;
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'btn quiet dialog-action';
    dismiss.onclick = () => { sheet.close(); render(); };
    const revise = document.createElement('button');
    revise.type = 'button';
    revise.className = 'btn quiet dialog-action';
    revise.textContent = 'Back to editing';
    function choice(button, action, version) {
      const heading = document.createElement('strong');
      heading.textContent = action;
      const dates = document.createElement('small');
      dates.textContent = formatDates(version);
      button.replaceChildren(heading, version.name, dates);
    }
    let reviewed;
    revise.onclick = () => {
      reviewed = null;
      form.classList.remove('compare');
      note.textContent = normal;
      note.removeAttribute('role');
      note.removeAttribute('tabindex');
      submit.textContent = 'Save changes';
      dismiss.remove();
      revise.remove();
      fields.name.focus();
    };
    form.onsubmit = e => {
      e.preventDefault();
      const name = fields.name.value.trim();
      if (!name) { fields.name.setCustomValidity('Enter a trip name.'); fields.name.reportValidity(); return; }
      refreshData();
      if (isNew) {
        const next = makeTrip(name, fields.start.value, fields.end.value);
        trips.unshift(next); chooseTrip(next.id); view = 'missing';
      } else {
        const target = trips.find(x => x.id === editingId);
        if (!target) {
          note.textContent = 'This trip is no longer available. Close this window and check My trips.';
          note.setAttribute('role','alert');
          return;
        }
        // Only change fields edited here. Another tab may have renamed the trip
        // or moved the dates while this form was open.
        const draft = {name, start:fields.start.value, end:fields.end.value};
        const saved = {name:target.name, start:target.start, end:target.end};
        const next = {...saved};
        let conflict = false;
        for (const field of Object.keys(draft)) {
          if (draft[field] === t[field]) continue;
          if (saved[field] !== t[field] && saved[field] !== draft[field]) conflict = true;
          next[field] = draft[field];
        }
        if (next.end && next.end < next.start) {
          // The two edits produce an impossible range. Offer the complete draft.
          conflict = true;
          next.start = draft.start;
          next.end = draft.end;
        }
        const change = JSON.stringify([saved, next]);
        if ((conflict || reviewed) && change !== reviewed) {
          reviewed = change;
          form.classList.add('compare');
          note.setAttribute('role','alert');
          note.tabIndex = -1;
          note.textContent = 'This trip changed in another tab. Which details should we keep?';
          choice(submit, 'Save my edits', next);
          choice(dismiss, 'Keep saved details', saved);
          form.append(dismiss, revise);
          note.focus({preventScroll:true});
          sheet.scrollTop = 0;
          return;
        }
        Object.assign(target, next);
      }
      save(); sheet.close(); render(); window.scrollTo(0, 0);
      if (returnToPark) return;
      notify(isNew ? 'New trip started.' : 'Trip details saved.');
    };
    $('sheet-content').append(form);
    fields.name.focus();
  }
  let installPrompt;
  const standalone = matchMedia('(display-mode: standalone)');
  let installed = standalone.matches || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    installPrompt = null;
    document.querySelector('.install-action')?.setAttribute('hidden', '');
    document.querySelector('.install-action')?.setAttribute('aria-expanded', 'false');
    document.querySelector('.install-help')?.setAttribute('hidden', '');
  });
  if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
      if(location.pathname==='/explore'&&reg.active&&!reg.installing&&navigator.onLine)return reg.update()
    }).catch(error => console.warn('Offline setup failed', error));
  }
  // Only choose help text here. An available browser prompt always takes precedence.
  function helpDevice() {
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPod/i.test(ua)) return 'iphone';
    // Safari on iPad can request the desktop site and identify as macOS.
    if (/iPad/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ipad';
    if (/Macintosh/.test(ua) && /Version\/.+Safari\//.test(ua)) return 'mac';
    return 'other';
  }
  function installInstructions(device) {
    if (device === 'iphone') return [
      'In Safari, tap *Share*. If it’s hidden, open the page menu first.',
      'Scroll to *Add to Home Screen*. Missing? Look under *Edit Actions*.',
      'Turn on *Open as Web App* if shown, then tap *Add*.'
    ];
    if (device === 'ipad') return [
      'Open this page in Safari and tap *Share*.',
      'Tap *View More* if needed, then *Add to Home Screen*.',
      'Turn on *Open as Web App* if shown, then tap *Add*.'
    ];
    if (device === 'android') return [
      'In Chrome, tap the *⋮ menu*.',
      'Choose *Install and create shortcut*, then *Install*. You may see *Install app* or *Add to Home screen*.'
    ];
    if (device === 'mac') return [
      'Open this page in Safari on macOS Sonoma 14 or later.',
      'Choose *File → Add to Dock*, then *Add*.'
    ];
    return [
      'Open this page in Chrome and select the ⋮ menu.',
      'Choose *Cast, save, and share → Install page as app*.'
    ];
  }
  function downloadHint(device) {
    if (device === 'iphone' || device === 'ipad') {
      return 'Open Files → Browse → Downloads. If Downloads is missing, check iCloud Drive or search Files for plate-hunt-trips.';
    }
    if (device === 'android') return 'In Chrome, tap ⋮ → Downloads. Or search your files for plate-hunt-trips.';
    return 'Check your browser’s downloads or the folder you chose.';
  }
  const byDate = (a,b) => (a.date || '').localeCompare(b.date || '');
  function unpackTripFile(text) {
    const data = JSON.parse(text);
    if (data?.format !== 'plate-hunt-trips-v1') throw new Error();
    ParkTrips.checkTrips(data.trips, new Set(records.map(p => p.code)));
    return data.trips.map(t => {
      const lastSeen = {};
      for (const [code, date] of Object.entries(t.lastSeen || {})) {
        if (t.spotted.includes(code) || t.sightings?.[code]) lastSeen[code] = date;
      }
      const trip = {id:t.id, name:t.name, start:t.start, end:t.end, spotted:[...new Set(t.spotted)], lastSeen};
      for (const park of Object.keys(ParkTrips.catalogs)) {
        if (t[park]) trip[park] = t[park];
      }
      for (const [code, list] of Object.entries(t.sightings || {})) {
        const events = list.map(({id,date,lifetimeOnly}) =>
          lifetimeOnly === true ? {id,date,lifetimeOnly:true} : {id,date});
        setSightings(trip, code, events.sort(byDate));
      }
      return trip;
    });
  }
  // Visits combine independently of the timeline. Prompt only if the incoming
  // park would drop one of this device's unfinished stops, including Maybe later.
  function planAtRisk(local, merged) {
    if (!local || !merged || merged.modified <= local.modified) return false;
    const kept = new Set([...merged.list, ...merged.later, ...merged.done].map(x => x.id));
    return [...local.list, ...local.later].some(x => !kept.has(x.id));
  }
  function reviewPlans(choices, finish) {
    let index = 0;
    function next() {
      if (index === choices.length) { finish(); return; }
      const {trip, park, local} = choices[index];
      const fromFile = trip[park];
      const here = structuredClone(fromFile);
      const visited = new Set(here.done.map(stop => stop.id));
      for (const k of ['date','start','gap']) here[k] = local[k];
      for (const k of ['list','later']) here[k] = local[k].filter(stop => !visited.has(stop.id));
      openSheet('Choose a plan');
      const panel = document.createElement('section');
      panel.className = 'plan-choice';
      panel.innerHTML = '<p class="plan-park"></p><p class="dialog-note">The file would replace planned stops. Both choices bring over your sightings and stamps.</p>';
      const header = panel.querySelector('.plan-park');
      header.textContent = (choices.length > 1 ? (index+1)+' of '+choices.length+' · ' : '') + PARKS[park].name+' · '+trip.name;
      header.tabIndex = -1;
      function option(plan, keep) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn dialog-action ' + (keep ? 'keep-plan' : 'use-file-plan');
        const action = document.createElement('strong');
        action.textContent = keep ? 'Keep this plan' : 'Use the file plan';
        const day = document.createElement('span');
        day.textContent = formatDates({start:plan.date})+' · '+plan.list.length+' planned'+(plan.later.length?' · '+plan.later.length+' later':'');
        button.append(action, day);
        const stops = [...plan.list,...plan.later];
        const rest = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = (stops.length-2)+' more '+(keep?'on this phone':'in the file');
        rest.append(summary);
        const time = m => (Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM');
        for (const [i,stop] of stops.entries()) {
          const line = document.createElement('span');
          const when = stop.pin == null ? '' : time(stop.pin)+' · ';
          line.textContent = (i>=plan.list.length?'Later · ':'')+when+stop.name+' ·\u00a0'+stop.min+'\u00a0min';
          (i<2?button:rest).append(line);
        }
        button.onclick = () => {
          if (!panel.isConnected || !sheet.open) return;
          if (keep) {
            here.modified = Math.max(Date.now(), fromFile.modified);
            trip[park] = here;
          }
          index++;
          next();
        };
        panel.append(button);
        if (stops.length>2) panel.append(rest);
      }
      option(here,true);
      option(fromFile,false);
      const cancel = document.createElement('button');
      cancel.className = 'btn quiet dialog-action cancel-plans';
      cancel.textContent = 'Cancel import';
      cancel.onclick = history;
      panel.append(cancel);
      $('sheet-content').append(panel);
      sheet.scrollTop = 0;
      header.focus({preventScroll:true});
    }
    next();
  }
  function appTools() {
    const section = $('app-tools').content.firstElementChild.cloneNode(true);
    const install = section.querySelector('.install-action');
    const help = section.querySelector('.install-help');
    const details = section.querySelector('details');
    const device = helpDevice();
    function reveal(element) {
      if (!sheet.open || !element.isConnected) return;
      element.scrollIntoView({block: 'nearest'});
    }
    function toggleHelp(open) {
      help.hidden = !open;
      install.setAttribute('aria-expanded', String(open));
      if (open) reveal(help);
    }
    for (const text of installInstructions(device)) {
      const step = document.createElement('li');
      const copy = document.createElement('span');
      text.split('*').forEach((part, i) => {
        if (i % 2) {
          const label = document.createElement('strong');
          label.textContent = part;
          copy.append(label);
        } else copy.append(part);
      });
      step.append(copy);
      help.append(step);
    }
    details.addEventListener('toggle', () => {
      if (details.open) {
        toggleHelp(false);
        reveal(details);
      }
    });
    install.hidden = installed || standalone.matches;
    install.onclick = async () => {
      const prompt = installPrompt;
      if (prompt) {
        installPrompt = null;
        try { await prompt.prompt(); await prompt.userChoice; return; } catch {}
      }
      if (!installed && !standalone.matches) toggleHelp(help.hidden);
    };
    // Copy the public starting address only. Never include the current URL,
    // selection, or backup contents, even when opened from a shared park link.
    const copy = section.querySelector('.copy-game');
    const message = section.querySelector('.copy-status');
    const address = section.querySelector('.game-address');
    copy.onclick = async () => {
      if (copy.hasAttribute('aria-busy')) return;
      copy.setAttribute('aria-busy','true');
      message.textContent = '';
      address.hidden = true;
      let copied = false;
      try { await navigator.clipboard.writeText(address.defaultValue); copied = true; }
      catch { /* The link can still be selected manually. */ }
      copy.removeAttribute('aria-busy');
      if (!details.open || !sheet.open || !section.isConnected) return;
      if (copied) {
        message.textContent = 'Game link copied. Your trips stay here.';
        reveal(message);
      } else {
        message.textContent = 'Copy this address to share the game. Your trips stay here.';
        address.hidden = false;
        address.focus({preventScroll:true});
        address.select();
        reveal(address);
      }
    };
    const status = section.querySelector('.transfer-status');
    function transferError(message) {
      status.setAttribute('data-error', '');
      status.textContent = message;
      reveal(status);
    }
    const emptyBackup = 'Spot a plate or save a park stop before making your first backup.';
    if (!trips.length && !store.blocked) {
      section.querySelector('.export-trips').disabled = true;
      status.textContent = emptyBackup;
    }
    section.querySelector('.export-trips').onclick = () => {
      refreshData();
      if (store.blocked) {
        transferError('Saved trips couldn’t be verified. Keep this tab open and check the trip list in another tab before making a backup.');
        return;
      }
      if (!trips.length) { transferError(emptyBackup); return; }
      const file = new Blob([JSON.stringify({format:'plate-hunt-trips-v1', trips})], {type:'application/json'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'plate-hunt-trips-' + today() + '.json';
      section.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      const name = document.createElement('strong');
      name.textContent = link.download;
      status.removeAttribute('data-error');
      status.replaceChildren(name, downloadHint(device) + ' To bring your trips over, use My trips → Transfer trips → Open trip file.');
      reveal(status);
    };
    const input = section.querySelector('input');
    section.querySelector('.import-trips').onclick = () => input.click();
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      let incoming;
      try { incoming = unpackTripFile(await file.text()); }
      catch { transferError('Choose a trip file saved by Plate Hunt.'); input.value = ''; return; }
      if (!sheet.open || !input.isConnected) return;
      refreshData();
      if (store.blocked) {
        transferError('Saved trips couldn’t be verified. Your file wasn’t imported. Keep the file and check your trips in another tab.');
        input.value = '';
        return;
      }
      const merged = new Map(trips.map(t => [t.id, {...t}]));
      const additions = [], choices = [];
      for (const t of incoming) {
        const existing = merged.get(t.id);
        if (existing) {
          for (const park of Object.keys(ParkTrips.catalogs)) {
            const local = existing[park];
            existing[park] = ParkTrips.merge(local, t[park]);
            if (planAtRisk(local, existing[park])) choices.push({trip:existing, park, local});
          }
          existing.spotted = [...existing.spotted];
          existing.lastSeen = {...existing.lastSeen};
          existing.sightings = {...existing.sightings};
          for (const code of historyCodes(t)) {
            const events = new Map(sightings(existing, code).map(event => [event.id,event]));
            for (const event of sightings(t, code)) {
              const prior = events.get(event.id);
              const latest = !prior || (event.date || '') > (prior.date || '') ? event : prior;
              // An older backup must not re-check a removed sighting.
              events.set(event.id, prior?.lifetimeOnly || event.lifetimeOnly
                ? {...latest, lifetimeOnly:true} : latest);
            }
            setSightings(existing, code, [...events.values()].sort(byDate));
          }
        }
        else { merged.set(t.id, t); additions.push(t); }
      }
      const result = [...additions, ...trips.map(t => merged.get(t.id))];
      const snapshot = choices.length ? JSON.stringify(trips) : null;
      function stopImport(message) {
        if (!choices.length) { transferError(message); input.value = ''; return; }
        history();
        const note = sheet.querySelector('.dialog-note');
        note.textContent = message;
        note.classList.add('plan-stale');
        note.tabIndex = -1;
        note.focus();
      }
      function finish() {
        if (snapshot) {
          refreshData();
          if (JSON.stringify(trips) !== snapshot) {
            stopImport('A trip changed while you were choosing. Nothing was imported. Open the file again to review the latest plans.');
            return;
          }
        }
        try { store.write(result); }
        catch {
          stopImport(store.blocked ? 'Saved trips couldn’t be verified. Your file wasn’t imported. Keep the file and check your trips in another tab.'
            : 'This browser couldn’t save the trip file. Your current trips are still here.');
          return;
        }
        trips = result; chooseTrip(incoming[0].id);
        sheet.close(); switchView('missing');
        if (returnToPark) return;
        notify('Trip file imported.');
      }
      if (choices.length) reviewPlans(choices,finish);
      else finish();
    };
    return section;
  }
  function history() {
    refreshData(); openSheet('My trips');
    const note = document.createElement('p');
    note.className = 'dialog-note';
    if (!$('storage-warning').hidden) note.textContent = $('storage-warning').textContent;
    else if (returnToPark) note.textContent = 'Your park plan stays on its trip when the daily plate hunt resets.';
    else note.textContent = (trips.some(t=>t.id===ParkTrips.dailyId()) ? '' : 'Spot a plate to save today’s hunt. ') +
      'A fresh hunt starts at local midnight. Past trips and lifetime counts stay in this browser on this device.';
    const list = document.createElement('div');
    list.className = 'trip-list';
    const active = returnToPark ? ParkTrips.selected() : current().id;
    if (!returnToPark && active !== ParkTrips.dailyId()) {
      const resume = document.createElement('button');
      resume.className = 'btn primary dialog-action';
      resume.textContent = 'Back to today’s hunt';
      resume.onclick = () => {
        refreshData(); chooseTrip(ParkTrips.dailyId(),false); sheet.close();
        switchView('missing'); window.scrollTo(0,0);
      };
      list.append(resume);
    }
    trips.forEach(t => {
      const button = document.createElement('button');
      button.className = 'trip-choice' + (t.id === active ? ' current' : '');
      if (t.id === active) button.setAttribute('aria-current','true');
      const name = document.createElement('strong'), detail = document.createElement('small'), progress = document.createElement('small');
      name.textContent = t.name;
      detail.textContent = (t.id === active ? 'Current trip · ' : '') + formatDates(t);
      const found = new Set(t.spotted);
      progress.textContent = countSpotted(states, found) + ' of 50 states · ' + countSpotted(visibleBonuses(), found) + ' bonus';
      const stamps = Object.keys(ParkTrips.catalogs).reduce((total, park) => total + (t[park]?.done.length || 0), 0);
      if (stamps) progress.textContent += ' · ' + stamps + (stamps === 1 ? ' park stamp' : ' park stamps');
      button.append(name, detail, progress);
      button.onclick = () => {
        chooseTrip(t.id); sheet.close(); switchView(t.id !== ParkTrips.dailyId() && t.spotted.length ? 'found' : 'missing'); window.scrollTo(0, 0);
      };
      list.append(button);
    });
    const add = document.createElement('button');
    add.className = 'btn primary dialog-action'; add.textContent = 'New trip'; add.onclick = () => tripForm(true);
    const sources = document.createElement('a');
    sources.href = '/sources.html';
    sources.className = 'dialog-note';
    sources.textContent = 'Plate design references';
    $('sheet-content').append(note, list, add, appTools(), sources);
  }
  $('history').onclick = history;
  $('new').onclick = () => tripForm(true);
  $('edit').onclick = () => tripForm(false);
  window.addEventListener('storage', e => {
    if (e.key === key && e.newValue) { clearFlights(); refreshData(); render(); }
  });
  function refreshDay() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(() => { refreshData(); render(); refreshDay(); }, midnight - now + 100);
  }
  refreshDay();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { refreshData(); render(); }
  });
  const entryURL = new URL(location.href);
  const originPark = entryURL.searchParams.get('trips');
  let returnToPark = ParkTrips.parkURL(originPark === 'park' ? 'kingdom' : originPark);
  if (returnToPark) {
    window.history.replaceState(null,'','/');
    history();
    // Selection, import, a new trip and cancellation all return to the park.
    sheet.addEventListener('close',()=>location.replace(returnToPark),{once:true});
  }
  linkedPlate = !returnToPark && records.find(p => p.code === entryURL.searchParams.get('plate')?.toUpperCase());
  if (linkedPlate) {
    if (!domestic(linkedPlate)) showForeign = true;
    view = 'all';
    entryURL.searchParams.delete('plate');
    window.history.replaceState(null, '', entryURL);
  }
  render();
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    refreshData(); selected = reopen(); render();
  });
  if (linkedPlate) {
    const target = document.querySelector('[data-code="' + linkedPlate.code + '"]');
    target.classList.add('linked-plate');
    target.setAttribute('aria-describedby','instruction');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
    target.addEventListener('blur', clearLink, {once:true});
  }
})();
