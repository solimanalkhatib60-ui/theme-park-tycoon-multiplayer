import { CATALOG, SHOP_CATEGORIES, STARTING_MONEY } from '../config/catalog.js';

export function mountHUD(root, callbacks) {
  root.innerHTML = `
    <div id="lobby" class="interactive glass" style="position:fixed;inset:0;margin:auto;width:92vw;max-width:460px;height:fit-content;max-height:92vh;overflow:auto;padding:24px;text-align:center;">
      <h1 style="margin:0 0 6px;font-size:24px;color:#fbbf24;">Theme Park Tycoon 3D</h1>
      <p style="margin:0 0 14px;font-size:12px;color:#cbd5e1;">Private Parks • Creative Build • Friend Economy • Smart Rating AI</p>
      <input id="inp-name" placeholder="Your Name" value="Owner" style="width:100%;padding:10px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#fff;margin-bottom:8px;box-sizing:border-box;" />
      <select id="inp-gender" style="width:100%;padding:9px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#fff;margin-bottom:10px;">
        <option value="male">Avatar: Male (characters/male.glb)</option>
        <option value="female">Avatar: Female (characters/female.glb)</option>
      </select>
      <button id="btn-create" class="btn btn-amber" style="width:100%;margin-bottom:10px;">Open My Private Park (Free Build)</button>
      <div style="display:flex;gap:6px;margin-bottom:10px;">
        <input id="inp-code" placeholder="PARK-XXXX" style="flex:1;padding:9px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#fff;" />
        <input id="inp-invite" placeholder="INV-XXXX (optional)" style="flex:1;padding:9px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#fff;" />
        <button id="btn-join" class="btn btn-emerald">Visit</button>
      </div>
      <button id="btn-browse-public" class="btn btn-ghost" style="width:100%;margin-bottom:6px;">Browse Public Parks</button>
      <div id="public-list" style="text-align:left;font-size:12px;max-height:140px;overflow:auto;"></div>
      <div id="lobby-err" style="color:#fb7185;font-size:12px;margin-top:8px;"></div>
    </div>

    <div id="topbar" class="hidden interactive" style="position:fixed;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
      <div class="glass" style="padding:7px 12px;display:flex;gap:12px;font-size:12px;font-weight:700;align-items:center;flex-wrap:wrap;">
        <span style="color:#34d399;">Wallet $<span id="ui-wallet">${STARTING_MONEY.toLocaleString()}</span></span>
        <span style="color:#fbbf24;" id="ui-rating">★ 1.0</span>
        <span>Park: <b id="ui-room" style="color:#fbbf24;">—</b></span>
        <span id="ui-role" style="color:#93c5fd;"></span>
        <span id="ui-visitors" style="color:#e2e8f0;">AI: 0 | Online: 1</span>
        <span id="ui-missing" style="color:#fb7185;font-size:11px;"></span>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button id="btn-creative" class="btn btn-emerald" title="Toggle Free Building">Build: FREE</button>
        <select id="sel-access" class="btn btn-ghost" style="background:#0f172a;color:#fff;padding:6px 8px;">
          <option value="private">Private (Invite)</option>
          <option value="friends">Friends Only</option>
          <option value="public">Public</option>
        </select>
        <button id="btn-invite" class="btn btn-ghost">Invite</button>
        <button id="btn-toggle-open" class="btn btn-ghost">CLOSE PARK</button>
        <button id="btn-economy" class="btn btn-ghost">Economy</button>
        <button id="btn-return-own" class="btn btn-emerald hidden">My Park</button>
        <button id="btn-expand" class="btn btn-ghost">Expand</button>
        <button id="btn-remove" class="btn btn-ghost">Undo</button>
        <button id="btn-chat-toggle" class="btn btn-ghost">Chat</button>
        <button id="btn-shop" class="btn btn-amber">Shop</button>
      </div>
    </div>

    <div id="economy-panel" class="hidden interactive glass" style="position:fixed;inset:0;margin:auto;width:94vw;max-width:620px;max-height:78vh;overflow:auto;padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;">Park Rating, Pricing & Transactions</h3>
        <button id="btn-close-economy" class="btn btn-ghost">Close</button>
      </div>
      <div id="rating-summary" style="background:rgba(255,255,255,0.06);padding:10px;border-radius:10px;margin-bottom:10px;font-size:12px;"></div>
      <div id="owner-fees-box" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:12px;align-items:center;">
        <label>Entrance $ <input id="inp-entrance-fee" type="number" min="0" max="100" style="width:60px;padding:4px;background:#0f172a;color:#fff;border:1px solid #334155;border-radius:6px;" /></label>
        <label>VIP $ <input id="inp-vip-fee" type="number" min="0" max="250" style="width:60px;padding:4px;background:#0f172a;color:#fff;border:1px solid #334155;border-radius:6px;" /></label>
        <button id="btn-save-fees" class="btn btn-amber" style="padding:5px 10px;">Save Fees</button>
        <button id="btn-buy-vip" class="btn btn-emerald" style="padding:5px 10px;">Buy VIP Pass</button>
      </div>
      <div style="font-weight:700;font-size:12px;margin-bottom:6px;">Attractions & Shops (Pay to Ride/Buy or Set Price)</div>
      <div id="entity-econ-list" style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px;font-size:12px;"></div>
      <div style="font-weight:700;font-size:12px;margin-bottom:6px;">Transaction History</div>
      <div id="tx-history" style="display:flex;flex-direction:column;gap:4px;font-size:11px;max-height:140px;overflow:auto;"></div>
    </div>

    <div id="chat-panel" class="hidden interactive glass" style="position:fixed;left:12px;bottom:140px;width:280px;padding:10px;display:flex;flex-direction:column;gap:6px;">
      <div id="chat-log" style="max-height:140px;overflow:auto;font-size:12px;display:flex;flex-direction:column;gap:4px;"></div>
      <div style="display:flex;gap:6px;">
        <input id="chat-input" placeholder="Say hello..." style="flex:1;padding:6px 8px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;font-size:12px;" />
        <button id="chat-send" class="btn btn-emerald" style="padding:6px 10px;">Send</button>
      </div>
    </div>

    <div id="shop-panel" class="hidden interactive glass" style="position:fixed;inset:0;margin:auto;width:94vw;max-width:660px;max-height:76vh;overflow:auto;padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;">Park Shop (${CATALOG.length} Items)</h3>
        <button id="btn-close-shop" class="btn btn-ghost">Close</button>
      </div>
      <div id="shop-cats" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;"></div>
      <div id="shop-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;"></div>
    </div>

    <div id="joystick" class="hidden interactive editable-ctrl" data-ctrl="joystick"><div id="joystick-knob"></div></div>
    <div id="action-pad" class="hidden interactive">
      <button id="pad-run" class="pad-btn editable-ctrl" data-ctrl="run">RUN</button>
      <button id="pad-jump" class="pad-btn editable-ctrl" data-ctrl="jump">JUMP</button>
      <button id="pad-interact" class="pad-btn editable-ctrl" data-ctrl="interact">USE</button>
      <button id="pad-shop" class="pad-btn editable-ctrl" data-ctrl="shop">SHOP</button>
    </div>
  `;

  const params = new URLSearchParams(window.location.search);
  if (params.get('room')) document.getElementById('inp-code').value = params.get('room');
  if (params.get('invite')) document.getElementById('inp-invite').value = params.get('invite');

  document.getElementById('btn-create').onclick = () =>
    callbacks.onOpenOwn(
      document.getElementById('inp-name').value.trim() || 'Owner',
      document.getElementById('inp-gender').value
    );
  document.getElementById('btn-join').onclick = () =>
    callbacks.onVisit(
      document.getElementById('inp-code').value.trim().toUpperCase(),
      document.getElementById('inp-name').value.trim() || 'Visitor',
      document.getElementById('inp-gender').value,
      document.getElementById('inp-invite').value.trim().toUpperCase() || null
    );
  document.getElementById('btn-browse-public').onclick = async () => {
    const listEl = document.getElementById('public-list');
    listEl.textContent = 'Loading...';
    const parks = await callbacks.onBrowsePublic();
    if (!parks.length) {
      listEl.innerHTML = '<div style="color:#94a3b8;padding:4px;">No public parks online right now.</div>';
      return;
    }
    listEl.innerHTML = parks.map((p) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px;background:rgba(255,255,255,0.06);border-radius:8px;margin-top:4px;">
        <span><b>${p.code}</b> — ${p.ownerName} ★${p.stars} (AI:${p.aiVisitors} Online:${p.playersOnline})</span>
        <button data-visit="${p.code}" class="btn btn-emerald" style="padding:4px 8px;font-size:11px;">Visit</button>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-visit]').forEach((btn) => {
      btn.onclick = () => callbacks.onVisit(
        btn.dataset.visit,
        document.getElementById('inp-name').value.trim() || 'Visitor',
        document.getElementById('inp-gender').value,
        null
      );
    });
  };

  document.getElementById('btn-creative').onclick = () => callbacks.onToggleCreative();
  document.getElementById('sel-access').onchange = (e) => callbacks.onSetAccess(e.target.value);
  document.getElementById('btn-invite').onclick = () => callbacks.onCreateInvite();
  document.getElementById('btn-toggle-open').onclick = () => callbacks.onToggleOpen();
  document.getElementById('btn-economy').onclick = () => {
    callbacks.onRefreshEconomy();
    document.getElementById('economy-panel').classList.remove('hidden');
  };
  document.getElementById('btn-close-economy').onclick = () => document.getElementById('economy-panel').classList.add('hidden');
  document.getElementById('btn-save-fees').onclick = () => {
    callbacks.onSaveFees(
      Number(document.getElementById('inp-entrance-fee').value),
      Number(document.getElementById('inp-vip-fee').value)
    );
  };
  document.getElementById('btn-buy-vip').onclick = () => callbacks.onBuyService('vip', null);
  document.getElementById('btn-return-own').onclick = () => callbacks.onReturnOwn();
  document.getElementById('btn-expand').onclick = () => callbacks.onExpand();
  document.getElementById('btn-remove').onclick = () => callbacks.onRemoveLast();
  document.getElementById('btn-chat-toggle').onclick = () => document.getElementById('chat-panel').classList.toggle('hidden');
  document.getElementById('chat-send').onclick = () => {
    const inp = document.getElementById('chat-input');
    const txt = inp.value.trim();
    if (!txt) return;
    callbacks.onSendChat(txt);
    inp.value = '';
  };
  document.getElementById('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('chat-send').click();
  });

  document.getElementById('btn-shop').onclick = () => document.getElementById('shop-panel').classList.remove('hidden');
  document.getElementById('pad-shop').onclick = () => document.getElementById('shop-panel').classList.remove('hidden');
  document.getElementById('btn-close-shop').onclick = () => document.getElementById('shop-panel').classList.add('hidden');
  document.getElementById('pad-jump').onclick = () => callbacks.onJump();
  document.getElementById('pad-run').onclick = () => callbacks.onToggleRun();
  document.getElementById('pad-interact').onclick = () => callbacks.onEmote('Celebrate');

  const catsEl = document.getElementById('shop-cats');
  const shopList = document.getElementById('shop-list');
  let activeCat = 'all';

  function renderShop() {
    const items = activeCat === 'all' ? CATALOG : CATALOG.filter((c) => c.category === activeCat);
    shopList.innerHTML = items.map((c) => `
      <div style="background:rgba(255,255,255,0.06);padding:10px;border-radius:12px;">
        <div style="font-weight:700;font-size:13px;">${c.name}</div>
        <div style="font-size:11px;color:#34d399;margin:4px 0;">Free in Creative / $${c.cost.toLocaleString()}</div>
        <button data-buy="${c.id}" class="btn btn-amber" style="width:100%;">Place</button>
      </div>
    `).join('');
    shopList.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.onclick = () => {
        document.getElementById('shop-panel').classList.add('hidden');
        callbacks.onBuy(btn.dataset.buy);
      };
    });
  }

  catsEl.innerHTML = [{ id: 'all', label: 'All' }, ...SHOP_CATEGORIES]
    .map((cat) => `<button data-cat="${cat.id}" class="btn btn-ghost" style="padding:4px 8px;font-size:11px;">${cat.label}</button>`).join('');
  catsEl.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.onclick = () => {
      activeCat = btn.dataset.cat;
      renderShop();
    };
  });
  renderShop();
}
