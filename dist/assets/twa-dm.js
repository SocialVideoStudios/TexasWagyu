/* Messages (direct-message threads) for the member and admin dashboards.
   TWADM.mount(element, { as: 'member' | 'admin' }). Members talk with the TWA Office or other members;
   staff see every member's conversation with the TWA Office. Refreshes every 12 seconds while open. */
(function () {
  var css = '.dm{display:grid;grid-template-columns:300px minmax(0,1fr);min-height:560px;height:min(72vh,720px);border:1px solid #e3ded3;border-radius:16px;background:#fff;overflow:hidden;font-family:"DM Sans",Arial,sans-serif}' +
    '.dm-side{display:flex;flex-direction:column;min-height:0;border-right:1px solid #ece7dc;background:#fbfaf6}.dm-sh{display:flex;flex-direction:column;gap:10px;padding:14px 12px 10px}' +
    '.dm-new{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:42px;padding:0 14px;border:0;border-radius:11px;background:#af102c;color:#fff;font:800 13.5px "DM Sans",Arial,sans-serif;white-space:nowrap;cursor:pointer;box-shadow:0 6px 14px rgba(175,16,44,.2);transition:background .15s,transform .15s}.dm-new:hover{background:#930d25;transform:translateY(-1px)}' +
    '.dm-find{display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border:1px solid #e3ded3;border-radius:10px;background:#fff;color:#8a9399}.dm-find:focus-within{border-color:#09225a}.dm-find input{flex:1;min-width:0;border:0;outline:0;background:none;font:14px "DM Sans",Arial,sans-serif;color:#14213d}' +
    '.dm-list{flex:1;min-height:0;overflow-y:auto;padding:0 8px 10px}.dm-empty{padding:26px 16px;color:#7a858b;font-size:13px;line-height:1.5;text-align:center}' +
    '.dm-it{display:flex;gap:10px;align-items:flex-start;width:100%;margin:0 0 4px;padding:10px;border:0;border-radius:12px;background:none;text-align:left;cursor:pointer;font:inherit}.dm-it:hover{background:#f1ede4}.dm-it.on{background:#e8edf6}' +
    '.dm-av{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#09225a;color:#fff;font-size:13px;font-weight:800}.dm-av.office{background:#af102c}' +
    '.dm-it>div{flex:1;min-width:0}.dm-it b{display:flex;justify-content:space-between;gap:6px;color:#14213d;font-size:13.5px}.dm-it b span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dm-it b small{flex:none;color:#8a9399;font-size:11px;font-weight:600}' +
    '.dm-it p{margin:2px 0 0;overflow:hidden;color:#68747a;font-size:12.5px;text-overflow:ellipsis;white-space:nowrap}.dm-it.unread p{color:#14213d;font-weight:700}.dm-n{flex:none;align-self:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#d0102c;color:#fff;font-size:11px;font-weight:800;line-height:20px;text-align:center}' +
    '.dm-main{display:flex;flex-direction:column;min-width:0;min-height:0}.dm-mh{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid #ece7dc}.dm-mh b{display:block;color:#09225a;font-size:15px}.dm-mh small{color:#7a858b;font-size:12px}.dm-back{display:none;border:0;background:none;color:#09225a;font:800 20px/1 "DM Sans",Arial,sans-serif;cursor:pointer;padding:0 6px 0 0}' +
    '.dm-msgs{flex:1;min-height:0;overflow-y:auto;padding:18px;background:#f7f5f0;display:flex;flex-direction:column;gap:8px}.dm-day{align-self:center;margin:8px 0 2px;padding:3px 10px;border-radius:999px;background:#ece7dc;color:#68747a;font-size:11px;font-weight:700}' +
    '.dm-b{max-width:min(78%,560px);padding:9px 13px;border-radius:16px 16px 16px 4px;background:#fff;border:1px solid #e8e3d8;color:#14213d;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}.dm-b small{display:block;margin-top:3px;color:#8a9399;font-size:10.5px}.dm-b em{display:block;margin-bottom:2px;color:#af102c;font-style:normal;font-size:11px;font-weight:800}' +
    '.dm-b.me{align-self:flex-end;border:0;border-radius:16px 16px 4px 16px;background:#09225a;color:#fff}.dm-b.me small{color:#b9c4dc}.dm-b.me em{color:#f3c6cf}' +
    '.dm-comp{display:flex;gap:8px;align-items:flex-end;padding:12px 14px;border-top:1px solid #ece7dc;background:#fff}.dm-comp textarea{flex:1;min-height:44px;max-height:160px;resize:none;padding:11px 13px;border:1.5px solid #d9dee6;border-radius:12px;font:14px/1.4 "DM Sans",Arial,sans-serif;color:#14213d}.dm-comp textarea:focus{outline:none;border-color:#09225a}' +
    '.dm-send{flex:none;height:44px;padding:0 18px;border:0;border-radius:12px;background:#09225a;color:#fff;font:800 13px "DM Sans",Arial,sans-serif;cursor:pointer}.dm-send:disabled{opacity:.6}.dm-err{padding:0 16px 8px;color:#af102c;font-size:12.5px}' +
    '.dm-blank{flex:1;display:grid;place-items:center;padding:30px;color:#7a858b;text-align:center;font-size:14px;line-height:1.5}.dm-blank b{display:block;margin-bottom:6px;color:#09225a;font-size:17px}' +
    '.dm-to{position:relative;padding:14px 18px;border-bottom:1px solid #ece7dc}.dm-to label{display:block;margin:0 0 6px;color:#68747a;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.dm-to input{width:100%;box-sizing:border-box;height:42px;padding:0 12px;border:1.5px solid #d9dee6;border-radius:10px;font:14px "DM Sans",Arial,sans-serif}' +
    '.dm-res{margin-top:6px;max-height:260px;overflow-y:auto}.dm-res button{display:flex;gap:10px;align-items:center;width:100%;padding:8px;border:0;border-radius:10px;background:none;text-align:left;cursor:pointer;font:inherit}.dm-res button:hover{background:#f1ede4}.dm-res b{display:block;color:#14213d;font-size:13.5px}.dm-res small{color:#7a858b;font-size:12px}' +
    '.dm-chip{display:inline-flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border-radius:999px;background:#e8edf6;color:#09225a;font-weight:700;font-size:13px}.dm-chip button{border:0;background:none;color:#09225a;font-size:16px;cursor:pointer}' +
    '@media(max-width:760px){.dm{grid-template-columns:1fr;height:min(78vh,700px)}.dm.open .dm-side{display:none}.dm:not(.open) .dm-main{display:none}.dm-back{display:block}}' +
    '.nb{display:inline-block;min-width:18px;height:18px;margin-left:auto;padding:0 5px;border-radius:999px;background:#d0102c;color:#fff;font:800 10.5px/18px "DM Sans",Arial,sans-serif;text-align:center;letter-spacing:0;box-shadow:0 1px 3px rgba(208,16,44,.35)}.nb[hidden]{display:none}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ini(n) { return String(n || '?').replace(/·.*/, '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
  function when(t) { var d = new Date(t), n = new Date(); if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); var y = new Date(n); y.setDate(n.getDate() - 1); if (d.toDateString() === y.toDateString()) return 'Yesterday'; return d.toLocaleDateString([], { month: 'short', day: 'numeric' }); }
  function day(t) { var d = new Date(t), n = new Date(); if (d.toDateString() === n.toDateString()) return 'Today'; return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' }); }
  if (!document.getElementById('dm-css')) { var st = document.createElement('style'); st.id = 'dm-css'; st.textContent = css; document.head.appendChild(st); }

  function mount(root, opt) {
    var as = opt.as === 'admin' ? 'admin' : 'member', API = '/api/dm', qs = '?as=' + as;
    var threads = [], cur = null, lastId = 0, timer = null, busy = false;
    root.innerHTML = '<div class="dm"><div class="dm-side"><div class="dm-sh"><button class="dm-new" type="button"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>New message</button>' +
      '<label class="dm-find"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Search conversations" aria-label="Search conversations"></label></div><div class="dm-list" role="list"></div></div><div class="dm-main"></div></div>';
    var box = root.querySelector('.dm'), list = root.querySelector('.dm-list'), main = root.querySelector('.dm-main'), find = root.querySelector('.dm-find input');
    find.addEventListener('input', function () { drawList(); });
    function get(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Couldn’t load messages.'); return j; }); }); }
    function post(u, b) { return fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Couldn’t send.'); return j; }); }); }
    function blank() {
      main.innerHTML = '<div class="dm-blank"><div><b>' + (threads.length ? 'Pick a conversation' : 'No messages yet') + '</b>' +
        (as === 'admin' ? 'Messages members send to the TWA Office show up here. Start one with “New message”.' : 'Message the TWA Office or another TWA member with “New message”.') + '</div></div>';
      box.classList.remove('open');
    }
    function drawList() {
      var total = threads.reduce(function (n, t) { return n + t.unread; }, 0);
      try { window.dispatchEvent(new CustomEvent('twa-dm-unread', { detail: { as: as, n: total } })); } catch (e) {}
      if (!threads.length) { list.innerHTML = '<div class="dm-empty">No conversations yet.</div>'; return; }
      var f = (find.value || '').trim().toLowerCase();
      var shown = f ? threads.filter(function (t) { return (t.with + ' ' + t.place + ' ' + t.preview).toLowerCase().indexOf(f) > -1; }) : threads;
      if (!shown.length) { list.innerHTML = '<div class="dm-empty">No conversations match \u201c' + esc(find.value.trim()) + '\u201d.</div>'; return; }
      list.innerHTML = shown.map(function (t) {
        var office = as !== 'admin' && t.kind === 'staff';
        return '<button class="dm-it' + (cur && cur.id === t.id ? ' on' : '') + (t.unread ? ' unread' : '') + '" data-id="' + t.id + '" role="listitem"><span class="dm-av' + (office ? ' office' : '') + '">' + (office ? 'TWA' : esc(ini(t.with))) + '</span><div><b><span>' + esc(t.with) + '</span><small>' + esc(when(t.lastAt)) + '</small></b><p>' + esc(t.preview || 'No messages yet') + '</p></div>' + (t.unread ? '<span class="dm-n">' + t.unread + '</span>' : '') + '</button>';
      }).join('');
    }
    function loadList() { return get(API + qs).then(function (j) { threads = j.threads || []; drawList(); if (!cur) blank(); }); }
    function bubble(m) { return '<div class="dm-b' + (m.mine ? ' me' : '') + '" data-id="' + m.id + '">' + (!m.mine || as === 'admin' ? '<em>' + esc(m.mine ? 'You' : m.from) + '</em>' : '') + esc(m.body) + '<small>' + esc(new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })) + '</small></div>'; }
    var lastDay = '';
    function addMsgs(msgs, scroll) {
      var area = main.querySelector('.dm-msgs'); if (!area) return;
      var near = area.scrollHeight - area.scrollTop - area.clientHeight < 80;
      var html = '';
      msgs.forEach(function (m) { if (area.querySelector('[data-id="' + m.id + '"]')) return; var d = day(m.at); if (d !== lastDay) { html += '<div class="dm-day">' + esc(d) + '</div>'; lastDay = d; } html += bubble(m); lastId = Math.max(lastId, m.id); });
      if (html) { area.insertAdjacentHTML('beforeend', html); if (scroll || near) area.scrollTop = area.scrollHeight; }
    }
    function open(id) {
      cur = { id: id }; lastId = 0; lastDay = ''; box.classList.add('open'); drawList();
      main.innerHTML = '<div class="dm-mh"><button class="dm-back" type="button" aria-label="Back to conversations">←</button><div><b>Loading…</b></div></div><div class="dm-msgs"></div><div class="dm-err" hidden></div><form class="dm-comp"><textarea rows="1" placeholder="Write a message…" aria-label="Message"></textarea><button class="dm-send" type="submit">Send</button></form>';
      main.querySelector('.dm-back').onclick = function () { cur = null; blank(); drawList(); };
      wireComposer(function (text) { return post(API + '/' + id + qs, { body: text }).then(function () { return refreshOpen(true); }); });
      get(API + '/' + id + qs).then(function (j) {
        if (!cur || cur.id !== id) return;
        var t = j.thread, mem = t.member;
        main.querySelector('.dm-mh div').innerHTML = '<b>' + esc(t.with) + '</b><small>' + esc([t.place, mem && mem.status, mem && mem.email].filter(Boolean).join(' · ') || (t.kind === 'staff' && as !== 'admin' ? 'The TWA team usually replies within a business day.' : '')) + '</small>';
        if (!j.messages.length) main.querySelector('.dm-msgs').innerHTML = '<div class="dm-blank" data-empty><div>Say hello — your first message starts the conversation.</div></div>';
        addMsgs(j.messages, true);
        threads.forEach(function (x) { if (x.id === id) x.unread = 0; }); drawList();
        setTimeout(function () { var ta = main.querySelector('textarea'); if (ta && window.innerWidth > 760) ta.focus(); }, 30);
      }).catch(function (e) { main.querySelector('.dm-mh div').innerHTML = '<b>Couldn’t open this conversation</b><small>' + esc(e.message) + '</small>'; });
    }
    function refreshOpen(scroll) {
      if (!cur || !cur.id) return Promise.resolve();
      var id = cur.id;
      return get(API + '/' + id + qs + '&after=' + lastId).then(function (j) { if (!cur || cur.id !== id) return; var e = main.querySelector('[data-empty]'); if (e && j.messages.length) e.remove(); addMsgs(j.messages, scroll); });
    }
    function wireComposer(send) {
      var f = main.querySelector('.dm-comp'), ta = f.querySelector('textarea'), btn = f.querySelector('.dm-send'), err = main.querySelector('.dm-err');
      ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; });
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })); } });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var text = ta.value.trim(); if (!text || busy) return;
        busy = true; btn.disabled = true; err.hidden = true;
        send(text).then(function () { ta.value = ''; ta.style.height = 'auto'; return loadList(); })
          .catch(function (x) { err.textContent = x.message; err.hidden = false; })
          .then(function () { busy = false; btn.disabled = false; ta.focus(); });
      });
    }
    function compose(preset) {
      cur = { id: 0 }; box.classList.add('open'); drawList();
      var to = preset || null;
      main.innerHTML = '<div class="dm-mh"><button class="dm-back" type="button" aria-label="Back to conversations">←</button><div><b>New message</b><small>' + (as === 'admin' ? 'Message any TWA member.' : 'Message the TWA Office or a current TWA member.') + '</small></div></div>' +
        '<div class="dm-to"><label for="dm-to-in">To</label><div class="dm-to-v"></div><div class="dm-res" role="listbox"></div></div><div class="dm-msgs"></div><div class="dm-err" hidden></div>' +
        '<form class="dm-comp"><textarea rows="1" placeholder="Write a message…" aria-label="Message"></textarea><button class="dm-send" type="submit">Send</button></form>';
      main.querySelector('.dm-back').onclick = function () { cur = null; blank(); drawList(); };
      var v = main.querySelector('.dm-to-v'), res = main.querySelector('.dm-res'), tmr = null;
      function showTo() {
        if (to) { v.innerHTML = '<span class="dm-chip">' + esc(to.label) + '<button type="button" aria-label="Change recipient">×</button></span>'; res.innerHTML = ''; v.querySelector('button').onclick = function () { to = null; showTo(); }; return; }
        v.innerHTML = '<input id="dm-to-in" type="search" autocomplete="off" placeholder="' + (as === 'admin' ? 'Search members by name, ranch, email or city' : 'Search by name, ranch or city') + '">';
        var inp = v.querySelector('input'); setTimeout(function () { inp.focus(); }, 20);
        var office = as === 'admin' ? '' : '<button type="button" data-to="staff" data-label="TWA Office"><span class="dm-av office">TWA</span><span><b>TWA Office</b><small>Questions about membership, events or the website</small></span></button>';
        res.innerHTML = office;
        inp.addEventListener('input', function () {
          clearTimeout(tmr); var term = inp.value.trim();
          if (term.length < 2) { res.innerHTML = office; return; }
          tmr = setTimeout(function () {
            get(API + '/people' + qs + '&q=' + encodeURIComponent(term)).then(function (j) {
              res.innerHTML = office + (j.people.length ? j.people.map(function (p) { var lab = p.name + (p.company ? ' · ' + p.company : ''); return '<button type="button" data-to="' + p.id + '" data-label="' + esc(lab) + '"><span class="dm-av">' + esc(ini(p.name)) + '</span><span><b>' + esc(lab) + '</b><small>' + esc([p.place, p.status].filter(Boolean).join(' · ')) + '</small></span></button>'; }).join('') : '<div class="dm-empty">No members match “' + esc(term) + '”.</div>');
            }).catch(function () {});
          }, 220);
        });
      }
      res.addEventListener('click', function (e) { var b = e.target.closest('button[data-to]'); if (!b) return; to = { id: b.dataset.to, label: b.dataset.label }; showTo(); var ta = main.querySelector('textarea'); if (ta) ta.focus(); });
      showTo();
      wireComposer(function (text) {
        if (!to) return Promise.reject(new Error('Choose who to send it to.'));
        return post(API + qs, { to: to.id, body: text }).then(function (j) { return loadList().then(function () { open(j.id); }); });
      });
    }
    list.addEventListener('click', function (e) { var b = e.target.closest('.dm-it'); if (b) open(+b.dataset.id); });
    root.querySelector('.dm-new').addEventListener('click', function () { compose(); });
    function tick() { if (document.hidden || !root.offsetParent) return; loadList().then(function () { return refreshOpen(false); }).catch(function () {}); }
    loadList().catch(function (e) { list.innerHTML = '<div class="dm-empty">' + esc(e.message) + '</div>'; });
    timer = setInterval(tick, 12000);
    return { refresh: tick, compose: compose, open: open };
  }
  // Red number on a sidebar link/button. el: the nav element.
  function badge(el, n) {
    if (!el) return; var b = el.querySelector('.nb');
    if (!b) { b = document.createElement('span'); b.className = 'nb'; b.setAttribute('aria-label', 'new items'); el.appendChild(b); if (getComputedStyle(el).display !== 'flex') el.style.display = 'flex'; el.style.alignItems = 'center'; }
    b.textContent = n > 99 ? '99+' : String(n); b.hidden = !(n > 0); b.setAttribute('aria-label', n + ' new');
  }
  window.TWADM = { mount: mount, badge: badge };
})();
