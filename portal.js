
// --- ONE TIME WIPE PER USER REQUEST ---
if (localStorage.getItem('kam_cleared_history_v1') !== 'true') {
  localStorage.setItem('kam_orders', '[]');
  localStorage.setItem('cart', '[]');
  localStorage.setItem('kam_cleared_history_v1', 'true');
}
// ------------------------------------

document.addEventListener('DOMContentLoaded', () => {

  // Global storage interceptor to force UI connection
  const originalSetItem = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function (key, value) {
    originalSetItem(key, value);
    if (key === 'cart') {
      setTimeout(() => {
        try { window.dispatchEvent(new Event('kam_cart_updated')); } catch (e) { }
      }, 50);
    }
  };

  window.addEventListener('kam_cart_updated', () => {
    if (window.kam_is_returning) return;
    if (typeof renderOrders === 'function') setTimeout(renderOrders, 100);
  });
  window.addEventListener('storage', (e) => {
    if (e.key === 'cart' && !window.kam_is_returning) {
      if (typeof renderOrders === 'function') setTimeout(renderOrders, 100);
    }
  });

  // Indestructible background watcher to detect React Cart checkouts
  let lastCartState = localStorage.getItem('cart');
  setInterval(() => {
    if (window.kam_is_returning) {
      lastCartState = localStorage.getItem('cart');
      return;
    }

    const currentCartState = localStorage.getItem('cart');
    if (lastCartState !== currentCartState) {
      let oldCart = [];
      try { if (lastCartState) oldCart = JSON.parse(lastCartState); if (oldCart.items) oldCart = oldCart.items; } catch (e) { }
      if (!Array.isArray(oldCart)) oldCart = [];

      let newCart = [];
      try { if (currentCartState) newCart = JSON.parse(currentCartState); if (newCart.items) newCart = newCart.items; } catch (e) { }
      if (!Array.isArray(newCart)) newCart = [];

      // If an item was legitimately added, open the portal as visual feedback
      if (newCart.length > oldCart.length) {
        if (typeof openKamPortal === 'function' && !window.kam_is_returning) {
          openKamPortal('orders');
          if (typeof renderOrders === 'function') renderOrders();
        }
      }

      // If cart emptied, snapshot it into persistent history
      if (oldCart.length > 0 && newCart.length === 0) {
        let history = [];
        try { history = JSON.parse(localStorage.getItem('kam_orders') || '[]'); } catch (e) { }
        const now = new Date().getTime();
        oldCart.forEach(item => {
          history.push({ ...item, added_at: now });
        });
        localStorage.setItem('kam_orders', JSON.stringify(history));

        // Let's create an anonymous account and open the portal
        if (localStorage.getItem('kam_logged_in') !== 'true') {
          localStorage.setItem('kam_logged_in', 'true');
          localStorage.setItem('kam_current_user', 'Guest');
        }
        if (typeof openKamPortal === 'function') openKamPortal('orders');

        // If the portal is currently open, refresh the view instantly
        if (typeof renderOrders === 'function') renderOrders();
      }
      lastCartState = currentCartState;
    }
  }, 250);
  // Inject HTML structure
  const portalHTML = `
    <!-- Modal Overlay -->
    <div id="kam-portal-overlay">
      <div class="kam-portal-modal">
        
        <div class="kam-portal-header">
          <h2>KAM Client Portal</h2>
          <button class="kam-close-btn" id="kamCloseBtn">&times;</button>
        </div>

        <div id="kam-auth-view" style="display: none; padding: 40px; text-align: center;">
          <h2 style="color: #38bdf8; margin-bottom: 20px;">Portal Access</h2>
          <p style="color: #94a3b8; margin-bottom: 30px;">Please identify yourself to access your portal.</p>
          <div style="max-width: 300px; margin: 0 auto;">
            <input type="text" id="kamAuthId" class="kam-input" placeholder="Username (Create any to register)" style="margin-bottom: 15px;">
            <input type="password" id="kamAuthPass" class="kam-input" placeholder="Passcode" style="margin-bottom: 20px;">
            <button id="kamLoginBtn" class="kam-btn-submit" style="margin-bottom: 10px;">Authenticate</button>
            <div id="kamAuthError" style="color: #ef4444; margin-top: 15px; display: none; font-size: 14px;">Invalid credentials.</div>
          </div>
        </div>

        <div id="kam-main-view" style="display: none; flex-direction: column; flex: 1; overflow: hidden;">
          <div class="kam-portal-tabs">
            <button class="kam-tab-btn active" data-tab="account">Account & Info</button>
            <button class="kam-tab-btn" data-tab="orders">Order History</button>
            <button class="kam-tab-btn" data-tab="tickets">Support Tickets</button>
            <button class="kam-tab-btn" data-tab="subscriptions">Subscriptions</button>
          </div>

          <div class="kam-portal-content">
          
          <!-- Account Tab -->
          <div id="tab-account" class="kam-tab-pane active">
            <div class="kam-account-layout">
              <div class="kam-profile-card">
                <h3>User Profile</h3>
                <div class="kam-profile-detail"><span class="kam-lbl">Name:</span> <span class="kam-val" id="kamProfileName">Adrian X.</span></div>
                <div class="kam-profile-detail"><span class="kam-lbl">Cybernetic ID:</span> <span class="kam-val" id="kamProfileID">K-9982-FX</span></div>
                <div class="kam-profile-detail"><span class="kam-lbl">Join Date:</span> <span class="kam-val">2023.04.12</span></div>
                <div class="kam-profile-detail"><span class="kam-lbl">Tier:</span> <span class="kam-val" id="kamUserTier">Standard</span></div>
              </div>
              <div class="kam-profile-card">
                <h3>Contact Details</h3>
                <div class="kam-profile-detail"><span class="kam-lbl">Comm-Link:</span> <span class="kam-val" id="kamProfileEmail">adrian@netrunner.x</span></div>
                <div class="kam-profile-detail"><span class="kam-lbl">Drop Zone:</span> <span class="kam-val" id="kamProfileZone">Sector 4, Neo-Vegas</span></div>
              </div>
              <div class="kam-profile-card" style="grid-column: 1 / -1;">
                <h3>System Preferences</h3>
                <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                  <label style="color:#cbd5e1; font-size:14px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" checked /> Auto-sync neural firmware
                  </label>
                  <label style="color:#cbd5e1; font-size:14px; display:flex; align-items:center; gap:8px;">
                    <input type="checkbox" checked /> Opt-in to prototype trials
                  </label>
                </div>
                <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(56, 189, 248, 0.2);">
                  <button id="kamLogoutBtn" class="kam-btn-outline" style="border-color: #ef4444; color: #ef4444; width: auto; padding: 8px 16px;">Disconnect (Logout)</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Orders Tab -->
          <div id="tab-orders" class="kam-tab-pane">
            <div id="kam-orders-container">
            </div>
          </div>

          <!-- Tickets Tab -->
          <div id="tab-tickets" class="kam-tab-pane">
            <div class="kam-ticket-layout">
              
              <div class="kam-ticket-list" id="kamTicketContainer">
                <!-- Tickets will be rendered here dynamically -->
              </div>
              
              <div class="kam-ticket-form">
                <h3>Submit New Ticket</h3>
                <form id="kamFormTicket">
                  <div class="kam-form-group">
                    <label>Subject</label>
                    <input type="text" id="ticketSubject" class="kam-input" required placeholder="Brief description...">
                  </div>
                  <div class="kam-form-group">
                    <label>Category</label>
                    <select id="ticketCategory" class="kam-select" required>
                      <option value="Bionic Limb Tuning">Bionic Limb Tuning</option>
                      <option value="Ocular Calibration">Ocular Calibration</option>
                      <option value="Neural Sync Issue">Neural Sync Issue</option>
                      <option value="General Inquiry">General Inquiry</option>
                    </select>
                  </div>
                  <div class="kam-form-group">
                    <label>Details</label>
                    <textarea id="ticketBody" class="kam-textarea" required placeholder="Please describe the issue in detail..."></textarea>
                  </div>
                  <button type="submit" class="kam-btn-submit">Submit Ticket</button>
                </form>
              </div>

            </div>
          </div>

          <!-- Subscriptions Tab -->
          <div id="tab-subscriptions" class="kam-tab-pane">
            <div class="kam-sub-layout" style="display: flex; justify-content: center; align-items: center; min-height: 400px;">
              <div class="kam-sub-card kam-sub-max" style="max-width: 500px; width: 100%;">
                <div class="kam-sub-badge" style="background: rgba(202, 138, 4, 0.2); color: #c6ff00;">PREMIUM CLEARANCE</div>
                <h3 style="color: #c6ff00;">Premium Access</h3>
                <div class="kam-sub-price">$499 <span>/month</span></div>
                <ul class="kam-sub-features" style="text-align: left;">
                  <li><span class="kam-accent" style="color: #c6ff00;">⚡</span> Full purchasing clearance for all products</li>
                  <li><span class="kam-accent" style="color: #c6ff00;">⚡</span> Volumetric Custom Biometric Sizing</li>
                  <li><span class="kam-accent" style="color: #c6ff00;">⚡</span> Exclusive hardware modifications</li>
                  <li><span class="kam-accent" style="color: #c6ff00;">⚡</span> Advanced biometric tuning</li>
                  <li><span class="kam-accent" style="color: #c6ff00;">⚡</span> Direct priority consultation requests</li>
                  <li><span class="kam-accent" style="color: #c6ff00;">⚡</span> 24/7 Priority VIP Support</li>
                </ul>
                <button class="kam-btn-submit kam-btn-glow" id="btnUpgradeMax" style="background: #c6ff00; color: #000;">Subscribe</button>
              </div>
            </div>
          </div>

          </div>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', portalHTML);

  // DOM Elements
  // triggerBtn removed
  const modalOverlay = document.getElementById('kam-portal-overlay');
  const closeBtn = document.getElementById('kamCloseBtn');
  const tabBtns = document.querySelectorAll('.kam-tab-btn');
  const tabPanes = document.querySelectorAll('.kam-tab-pane');
  const ticketForm = document.getElementById('kamFormTicket');
  const ticketContainer = document.getElementById('kamTicketContainer');

  // Load existing tickets from localStorage
  let tickets = JSON.parse(localStorage.getItem('kam_tickets')) || [];

  async function renderOrders() {
    const ordersContainer = document.getElementById('kam-orders-container');
    const userId = localStorage.getItem('kam_current_user');
    if (!ordersContainer || !userId) return;

    try {
      ordersContainer.innerHTML = '<div class="kam-glass-empty">Loading connected purchases...</div>';

      const cartRaw = localStorage.getItem('cart');
      let cart = [];
      if (cartRaw) {
        try { cart = JSON.parse(cartRaw); } catch (e) { }
        if (cart.items) cart = cart.items;
      }
      if (!Array.isArray(cart)) cart = [];

      const ordersRaw = localStorage.getItem('kam_orders');
      let kamOrders = [];
      if (ordersRaw) {
        try { kamOrders = JSON.parse(ordersRaw); } catch (e) { }
      }
      if (!Array.isArray(kamOrders)) kamOrders = [];

      // Combine un-checked-out cart items AND finalized persisted orders!
      const allOrders = [
        ...kamOrders.map(o => ({ ...o, _source: 'kam_orders', _status: o._status || 'Processing Delivery' })),
        ...cart.map(o => ({ ...o, _source: 'cart', _status: 'Processing' }))
      ];

      if (allOrders && allOrders.length > 0) {
        ordersContainer.innerHTML = '';
        allOrders.forEach((order, index) => {
          let dateStr = new Date().toLocaleDateString(undefined, {
            year: 'numeric', month: 'short', day: 'numeric'
          });
          if (order.added_at) {
            dateStr = new Date(order.added_at).toLocaleDateString(undefined, {
              year: 'numeric', month: 'short', day: 'numeric'
            });
          }

          let statusHtml = '';
          let actionLabel = '';
          if (order._status === 'Processing') {
            statusHtml = '<span class="kam-status-badge status-processing" style="background: rgba(234, 179, 8, 0.2); color: #eab308; align-self: flex-start;">Processing</span>';
            actionLabel = 'Remove Item';
          } else if (order._status === 'Processing Delivery') {
            statusHtml = '<span class="kam-status-badge status-processing" style="align-self: flex-start;">Processing Delivery</span>';

            let isCancellable = true;
            if (order.added_at) {
              const diff = new Date().getTime() - order.added_at;
              if (diff > 4 * 24 * 60 * 60 * 1000) {
                isCancellable = false;
              }
            }

            if (isCancellable) {
              actionLabel = 'Cancel Order';
            } else {
              statusHtml = '<span class="kam-status-badge status-processing" style="align-self: flex-start; background: rgba(34, 197, 94, 0.2); color: #22c55e;">Delivery Completed</span>';
            }
          }

          let qtyHtml = '';
          if (order.quantity && parseInt(order.quantity) > 1) {
            qtyHtml = ` <span style="color: #38bdf8; font-size: 14px;">(Qty: ${order.quantity})</span>`;
          }

          const pName = (order.name || order.title || 'KAM System Prototype Variation');

          const cardHtml = `
            <div class="kam-order-card" data-index="${index}" data-source="${order._source}" data-name="${pName.replace(/"/g, '&quot;')}">
              <div class="kam-order-info">
                <h3>${pName}${qtyHtml}</h3>
                <p class="kam-order-meta">Order #KAM-${(8920 + index)} • Placed: ${dateStr}</p>
                <div style="font-size: 13px; color: #cbd5e1; margin: 8px 0;">
                  <strong style="color: #38bdf8;">Selected Modifications:</strong> Default / None Applied (Standard Factory Settings)
                </div>
                <div class="kam-order-actions" style="margin-top: 10px; display: flex; gap: 10px;">
                  <button class="kam-btn-outline kam-btn-track" style="padding: 6px 12px; font-size: 12px;">Track Package</button>
                  ${actionLabel ? `<button class="kam-btn-outline kam-btn-return" style="padding: 6px 12px; font-size: 12px; border-color: #ef4444; color: #ef4444;">${actionLabel}</button>` : ''}
                </div>
              </div>
              ${statusHtml}
            </div>
          `;
          ordersContainer.insertAdjacentHTML('beforeend', cardHtml);
        });
      } else {
        ordersContainer.innerHTML = '<div class="kam-glass-empty">No past orders found. Browse the catalog and complete checkout to see your purchase history.</div>';
      }
    } catch (err) {
      ordersContainer.innerHTML = '<div class="kam-glass-empty" style="color: #ef4444;">Failed to sync purchases from secure cache.</div>';
    }
  }

  function renderTickets() {
    ticketContainer.innerHTML = '';
    if (tickets.length === 0) {
      ticketContainer.innerHTML = '<div class="kam-glass-empty">No active support tickets.</div>';
      return;
    }

    // Reverse so newest is top
    [...tickets].reverse().forEach(ticket => {
      const el = document.createElement('div');
      el.className = 'kam-ticket-item';

      const d = new Date(ticket.timestamp);
      const dateStr = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      el.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <h4>${ticket.subject}</h4>
          <span class="kam-status-badge status-open">Open</span>
        </div>
        <div style="color: #cbd5e1; font-size: 14px; margin-bottom: 12px; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 4px;">
          ${ticket.body}
        </div>
        <div class="kam-ticket-meta">
          <span>Category: <span style="color:#e2e8f0;">${ticket.category}</span></span>
          <span>Submitted: ${dateStr}</span>
        </div>
      `;
      ticketContainer.appendChild(el);
    });
  }

  // Handle Form Submission
  ticketForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sub = document.getElementById('ticketSubject').value;
    const cat = document.getElementById('ticketCategory').value;
    const bod = document.getElementById('ticketBody').value;

    // Launch default email client
    const emailBody = `Category: ${cat}%0D%0A%0D%0AIssue Description:%0D%0A${encodeURIComponent(bod)}`;
    window.location.href = `mailto:employee1@kamindustries.local?subject=${encodeURIComponent(sub)}&body=${emailBody}`;

    const newTicket = {
      id: Date.now().toString(),
      subject: sub,
      category: cat,
      body: bod,
      status: 'Open',
      timestamp: Date.now()
    };

    tickets.push(newTicket);
    localStorage.setItem('kam_tickets', JSON.stringify(tickets));

    // Reset and re-render
    ticketForm.reset();
    renderTickets();
  });

  // Auth logic
  const authView = document.getElementById('kam-auth-view');
  const mainView = document.getElementById('kam-main-view');
  const authIdInput = document.getElementById('kamAuthId');
  const authPassInput = document.getElementById('kamAuthPass');
  const authError = document.getElementById('kamAuthError');
  const loginBtn = document.getElementById('kamLoginBtn');
  const registerBtn = document.getElementById('kamRegisterBtn');
  const logoutBtn = document.getElementById('kamLogoutBtn');

  const handleEnterKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      loginBtn.click();
    }
  };
  if (authIdInput) authIdInput.addEventListener('keydown', handleEnterKey);
  if (authPassInput) authPassInput.addEventListener('keydown', handleEnterKey);
  function updatePortalView() {
    const isLoggedIn = localStorage.getItem('kam_logged_in') === 'true';
    if (isLoggedIn) {
      authView.style.display = 'none';
      mainView.style.display = 'flex';

      const kamCurrentUserId = localStorage.getItem('kam_current_user') || 'Unknown';
      const profName = document.getElementById('kamProfileName');
      const profId = document.getElementById('kamProfileID');
      const profEmail = document.getElementById('kamProfileEmail');
      const profZone = document.getElementById('kamProfileZone');
      if (profName) profName.textContent = kamCurrentUserId;
      if (profId) profId.textContent = kamCurrentUserId;
      if (profEmail) profEmail.textContent = kamCurrentUserId + '@kam-systems.net';
      if (profZone) profZone.textContent = 'Account Primary Zone (' + kamCurrentUserId + ')';

      renderTickets();
      if (typeof renderOrders === 'function') renderOrders();
    } else {
      authView.style.display = 'block';
      mainView.style.display = 'none';
      authIdInput.value = '';
      authPassInput.value = '';
      authError.style.display = 'none';
    }
  }

  if (loginBtn) {
    loginBtn.addEventListener('click', async () => {
      const id = authIdInput.value.trim();
      const pass = authPassInput.value.trim();
      if (id && pass) {
        try {
          const res = await fetch('http://localhost:5000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, password: pass })
          });
          const data = await res.json();
          if (data.success) {
            localStorage.setItem('kam_logged_in', 'true');
            localStorage.setItem('kam_current_user', id);
            localStorage.setItem('kam_tier', data.tier || 'Standard');
            updatePortalView();
          } else {
            authError.textContent = data.error || "Invalid credentials.";
            authError.style.display = 'block';
          }
        } catch (err) {
          authError.textContent = "Server connection failed.";
          authError.style.display = 'block';
        }
      } else {
        authError.textContent = "ID and Passcode cannot be empty.";
        authError.style.display = 'block';
      }
    });
  }

  if (registerBtn) {
    registerBtn.addEventListener('click', async () => {
      const id = authIdInput.value.trim();
      const pass = authPassInput.value.trim();
      if (id && pass) {
        try {
          const res = await fetch('http://localhost:5000/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, password: pass })
          });
          const data = await res.json();
          if (data.success) {
            localStorage.setItem('kam_logged_in', 'true');
            localStorage.setItem('kam_current_user', id);
            updatePortalView();
          } else {
            authError.textContent = data.error || "Registration failed.";
            authError.style.display = 'block';
          }
        } catch (err) {
          authError.textContent = "Server connection failed.";
          authError.style.display = 'block';
        }
      } else {
        authError.textContent = "ID and Passcode cannot be empty.";
        authError.style.display = 'block';
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.setItem('kam_logged_in', 'false');
      localStorage.removeItem('kam_current_user');
      window.location.reload();
    });
  }

  // Modal logic
  window.openKamPortal = (targetTab) => {
    modalOverlay.classList.add('active');
    updatePortalView();
    // If a specific tab is requested e.g. "orders" or "account"
    if (targetTab) {
      const btn = document.querySelector(`.kam-tab-btn[data-tab="${targetTab}"]`);
      if (btn) btn.click();
    }
  };

  // triggerBtn event listener removed

  // Route watcher
  function checkRoute() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('/account')) {
      modalOverlay.classList.add('active');
      updatePortalView();
      const btn = document.querySelector('.kam-tab-btn[data-tab="account"]');
      if (btn) btn.click();
    } else if (path.includes('/orders')) {
      modalOverlay.classList.add('active');
      updatePortalView();
      const btn = document.querySelector('.kam-tab-btn[data-tab="orders"]');
      if (btn) btn.click();
    } else {
      modalOverlay.classList.remove('active');
    }
  }

  checkRoute();
  window.addEventListener('popstate', checkRoute);

  const originalPushState = history.pushState;
  history.pushState = function (...args) {
    originalPushState.apply(this, args);
    checkRoute();
  };
  const originalReplaceState = history.replaceState;
  history.replaceState = function (...args) {
    originalReplaceState.apply(this, args);
    checkRoute();
  };

  // Intercept global clicks on Account and List header items
  document.addEventListener('click', (e) => {
    let el = e.target;
    while (el && el !== document.body) {
      if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.tagName === 'DIV') {
        const text = (el.textContent || '').trim().toLowerCase();

        // Ensure they are clicking on the top bar
        const isHeaderOrNav = !!(el.closest('header') || el.closest('nav') ||
          (el.className && typeof el.className === 'string' &&
            (el.className.includes('nav') || el.className.includes('header'))));

        if (isHeaderOrNav && text.length < 50) { // arbitrary length check so we don't match the whole page
          if (text.includes('account')) {
            e.preventDefault();
            e.stopPropagation();
            openKamPortal('account');
            // manually fake push state for neatness
            history.pushState({}, '', '/account');
            return;
          } else if (text.includes('return') || text.includes('order')) {
            e.preventDefault();
            e.stopPropagation();
            openKamPortal('orders');
            history.pushState({}, '', '/orders');
            return;
          }
        }
      }
      el = el.parentElement;
    }
  }, true); // use capture phase to snatch it before React does

  // Close logic (if they want to hide it manually, though routing should handle most)
  function closeAndRoute() {
    modalOverlay.classList.remove('active');
    const path = window.location.pathname;
    if (path === '/orders' || path === '/account' || path === '/support') {
      window.location.href = '/';
    }
  }

  closeBtn.addEventListener('click', closeAndRoute);

  // Close on outside click
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      closeAndRoute();
    }
  });

  // Tab switching
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Remove active from all
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));

      // Add active to clicked
      btn.classList.add('active');
      const targetId = 'tab-' + btn.getAttribute('data-tab');
      document.getElementById(targetId).classList.add('active');
    });
  });

  // Upgrade to Premium Logic
  const btnUpgradeMax = document.getElementById('btnUpgradeMax');
  const userTier = document.getElementById('kamUserTier');

  if (localStorage.getItem('kam_max_power') === 'true') {
    document.body.classList.add('kam-max-power-active');
    document.documentElement.classList.add('kam-max-power-active');
    if (userTier) userTier.textContent = 'Premium Access';
    if (btnUpgradeMax) btnUpgradeMax.textContent = 'Subscribed (Manage)';
  }

  if (btnUpgradeMax) {
    btnUpgradeMax.addEventListener('click', () => {
      const isActive = document.body.classList.contains('kam-max-power-active');
      if (!isActive) {
        document.body.classList.add('kam-max-power-active');
        document.documentElement.classList.add('kam-max-power-active');
        localStorage.setItem('kam_max_power', 'true');
        if (userTier) userTier.textContent = 'Premium Access';
        btnUpgradeMax.textContent = 'Subscribed (Manage)';
        alert('Welcome to PREMIUM ACCESS. Your clearance has been updated.');
      } else {
        document.body.classList.remove('kam-max-power-active');
        document.documentElement.classList.remove('kam-max-power-active');
        localStorage.setItem('kam_max_power', 'false');
        if (userTier) userTier.textContent = 'Standard';
        btnUpgradeMax.textContent = 'Subscribe';
        alert('Premium subscription deactivated.');
      }
    });
  }

  // Handle return/cancel order logic
  document.addEventListener('click', (e) => {
    const returnBtn = e.target.closest('.kam-btn-return');
    if (returnBtn) {
      const orderCard = returnBtn.closest('.kam-order-card');
      if (orderCard) {
        const source = orderCard.getAttribute('data-source');
        if (confirm('Are you sure you want to cancel or remove this item?')) {
          window.kam_is_returning = true;

          let productName = orderCard.getAttribute('data-name');
          if (!productName) {
            const h3 = orderCard.querySelector('h3');
            if (h3) productName = h3.textContent.trim();
          }

          let deleted = false;
          if (source === 'kam_orders') {
            let history = [];
            try { history = JSON.parse(localStorage.getItem('kam_orders') || '[]'); } catch (err) { }
            const index = history.findIndex(i => {
              const p = i.name || i.title || 'KAM System Prototype Variation';
              return p.trim() === productName.trim() || productName.includes(p.trim());
            });
            if (index !== -1) {
              history.splice(index, 1);
              localStorage.setItem('kam_orders', JSON.stringify(history));
              deleted = true;
            } else {
              alert("Could not find exactly matching item in system log: " + productName);
            }
          } else if (source === 'cart') {
            let currentCart = [];
            try { currentCart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch (err) { }
            const index = currentCart.findIndex(i => {
              const p = i.name || i.title || 'KAM System Prototype Variation';
              return p.trim() === productName.trim() || productName.includes(p.trim());
            });
            if (index !== -1) {
              currentCart.splice(index, 1);
              localStorage.setItem('cart', JSON.stringify(currentCart));
              deleted = true;
            } else {
              alert("Could not find matching cart item: " + productName);
            }
          }

          if (deleted) {
            renderOrders();
            setTimeout(() => alert("Order successfully cancelled and removed from history!"), 200);
            // Dispatch events to try indicating to the React application that the cache mutated
            window.dispatchEvent(new Event('storage'));

            // Additionally, force a dispatch so React definitely updates
            const ev = new CustomEvent('kam_cart_removed', { detail: { name: productName } });
            window.dispatchEvent(ev);

            // Radical sync back to React just in case it's a cart item
            if (source === 'cart') {
              try {
                setTimeout(() => {
                  localStorage.setItem('cart', localStorage.getItem('cart'));
                  window.dispatchEvent(new Event('storage'));
                }, 100);
              } catch (e) { }
            }
          }

          setTimeout(() => { window.kam_is_returning = false; }, 500);
        }
      }
    } else if (e.target && e.target.classList.contains('kam-btn-track')) {
      alert("Fake Tracking API:\\nYour package is currently scanning through Neo-Sector 4 checkpoint. Estimated driver arrival in 2 minutes.");
    }
  });

  // Observer for Account Name replacement
  const observer = new MutationObserver(() => {
    const isLoggedIn = localStorage.getItem('kam_logged_in') === 'true';
    const userId = localStorage.getItem('kam_current_user');
    if (!isLoggedIn || !userId) return;

    const headerLinks = document.querySelectorAll('header a, nav a, header div, nav div, header button, nav button, header span, nav span');
    headerLinks.forEach(el => {
      Array.from(el.childNodes).forEach(node => {
        if (node.nodeType === Node.TEXT_NODE && node.nodeValue.trim().toLowerCase() === 'account') {
          node.nodeValue = ` ${userId} `;
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });

});
