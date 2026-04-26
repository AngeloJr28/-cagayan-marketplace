// 1. YOUR UNIQUE FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyAOBnCICYYOIFVg89kdHtFrGmHEzV5BCFI",
  authDomain: "cagayan-a2f60.firebaseapp.com",
  projectId: "cagayan-a2f60",
  storageBucket: "cagayan-a2f60.firebasestorage.app",
  messagingSenderId: "150542322690",
  appId: "1:150542322690:web:3575d07b4b8440d5466b1b",
  measurementId: "G-Z5GTE293RZ"
};

// 2. INITIALIZE FIREBASE & FIRESTORE
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ----------------------------------------------------
// CAGAYAN VALLEY - E-COMMERCE LOGIC
// ----------------------------------------------------
const app = {
  users: [],       
  currentUser: null, 
  cart: [],
  allOrders: [],   
  applications: [], 
  allProducts: [], 
  currentModalProduct: null,
  modalQty: 1,

  adminCreds: { username: 'admin@cagayan.com', password: 'admin123' },
  
  districtData: {
    '1': { 
      name: 'District 1', 
      municipalities: ['Aparri', 'Camalaniugan', 'Buguey', 'Santa Teresita', 'Gonzaga', 'Santa Ana', 'Lal-lo', 'Gattaran', 'Alcala', 'Baggao'] 
    },
    '2': { 
      name: 'District 2', 
      municipalities: ['Santa Praxedes', 'Claveria', 'Sanchez Mira', 'Pamplona', 'Abulug', 'Ballesteros', 'Allacapan', 'Lasam', 'Santo Niño', 'Rizal', 'Piat', 'Calayan'] 
    },
    '3': { 
      name: 'District 3', 
      municipalities: ['Amulung', 'Iguig', 'Solana', 'Tuao', 'Tuguegarao City', 'Enrile', 'Peñablanca'] 
    }
  },

  init() {
    this.loadState(); // Only loads local cart now
    this.setupEventListeners();
    
    // 🌟 CLOUD LISTENER: PRODUCTS 🌟
    db.collection("products").onSnapshot((snapshot) => {
      this.allProducts = []; 
      snapshot.forEach((doc) => {
        this.allProducts.push({ id: doc.id, ...doc.data() }); 
      });
      
      if (!document.getElementById('page-seller-products').classList.contains('hidden')) {
        this.renderSellerProducts();
      }
      if (!document.getElementById('page-home').classList.contains('hidden')) {
        const currentTitle = document.getElementById('list-title').textContent;
        if (currentTitle.includes('All Cagayan')) this.renderProducts('all', 'All Cagayan');
      }
    });

    // 🌟 CLOUD LISTENER: ORDERS 🌟
    db.collection("orders").onSnapshot((snapshot) => {
      this.allOrders = [];
      snapshot.forEach((doc) => {
        this.allOrders.push({ firestoreId: doc.id, ...doc.data() }); 
      });
      
      if (!document.getElementById('page-tracking').classList.contains('hidden')) this.renderBuyerOrders();
      if (!document.getElementById('page-seller-dash').classList.contains('hidden')) this.renderSellerDashboard();
      if (!document.getElementById('page-admin-dash').classList.contains('hidden')) this.renderAdminDashboard();
    });

    // 🌟 CLOUD LISTENER: APPLICATIONS 🌟
    db.collection("applications").onSnapshot((snapshot) => {
      this.applications = [];
      snapshot.forEach((doc) => {
        this.applications.push({ id: doc.id, ...doc.data() }); 
      });
      
      if (!document.getElementById('page-admin-dash').classList.contains('hidden')) {
        this.renderAdminDashboard();
      }
    });

    if (this.currentUser) this.routeUserHome();
    else this.navigate('login');
  },

  loadState() {
    const savedUser = localStorage.getItem('cv_user');
    const savedCart = localStorage.getItem('cv_cart');
    if (savedUser) this.currentUser = JSON.parse(savedUser);
    if (savedCart) this.cart = JSON.parse(savedCart);
  },

  saveState() {
    if(this.currentUser) localStorage.setItem('cv_user', JSON.stringify(this.currentUser));
    localStorage.setItem('cv_cart', JSON.stringify(this.cart));
  },

  routeUserHome() {
    if (this.currentUser.role === 'admin') this.navigate('admin-dash');
    else if (this.currentUser.role === 'seller') this.navigate('seller-dash');
    else this.navigate('home');
  },

  navigate(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
    const nav = document.getElementById('main-nav');
    
    if (pageId === 'login') nav.classList.add('hidden');
    else {
      if (!this.currentUser) return this.navigate('login');
      this.buildNavigation();
      nav.classList.remove('hidden');
    }

    document.getElementById(`page-${pageId}`).classList.remove('hidden');

    if (pageId === 'home') this.renderProducts('all', 'All Cagayan');
    if (pageId === 'cart') this.renderCart();
    if (pageId === 'checkout') this.renderCheckout();
    if (pageId === 'tracking') this.renderBuyerOrders();
    if (pageId === 'profile') this.renderProfile();
    if (pageId === 'seller-dash') this.renderSellerDashboard();
    if (pageId === 'seller-products') this.renderSellerProducts();
    if (pageId === 'admin-dash') this.renderAdminDashboard();
    
    window.scrollTo(0, 0);
  },

  buildNavigation() {
    const navUl = document.getElementById('dynamic-nav-links');
    const role = this.currentUser.role;
    const cartCount = this.cart.reduce((sum, i) => sum + i.qty, 0);
    
    if (role === 'admin') {
      navUl.innerHTML = `<li><a onclick="app.navigate('admin-dash')">Dashboard</a></li><li><a onclick="app.logout()">Sign Out</a></li>`;
    } else if (role === 'seller') {
      navUl.innerHTML = `<li><a onclick="app.navigate('seller-dash')">Orders</a></li><li><a onclick="app.navigate('seller-products')">My Catalog</a></li><li><a onclick="app.navigate('profile')">Settings</a></li>`;
    } else {
      navUl.innerHTML = `<li><a onclick="app.navigate('home')">Explore</a></li><li><a onclick="app.navigate('cart')">Cart (${cartCount})</a></li><li><a onclick="app.navigate('profile')">Profile</a></li>`;
    }
  },

  login(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    
    if (username === this.adminCreds.username && pass === this.adminCreds.password) {
      this.currentUser = { username: 'admin', name: 'System Admin', role: 'admin' };
      localStorage.setItem('cv_user', JSON.stringify(this.currentUser));
      return this.routeUserHome();
    }

    // 🌟 CLOUD LOGIN 🌟
    db.collection("users").doc(username).get().then((doc) => {
      if (doc.exists) {
        const dbUser = doc.data();
        if (dbUser.password !== pass) return alert("Incorrect password!");
        this.currentUser = dbUser;
        localStorage.setItem('cv_user', JSON.stringify(this.currentUser));
        this.routeUserHome();
      } else {
        const newUser = { username: username, password: pass, name: username, role: 'buyer', sellerStatus: 'none', muni: '', phone: '' };
        db.collection("users").doc(username).set(newUser).then(() => {
          this.currentUser = newUser;
          localStorage.setItem('cv_user', JSON.stringify(this.currentUser));
          this.routeUserHome();
        });
      }
    }).catch((error) => {
      console.error("Error getting user:", error);
      alert("Error logging in. Check your connection.");
    });
  },

  logout() {
    this.currentUser = null;
    localStorage.removeItem('cv_user');
    this.cart = []; 
    this.saveState();
    document.getElementById('login-form').reset();
    this.navigate('login');
  },

  renderProfile() {
    document.getElementById('profile-name').value = this.currentUser.name || '';
    document.getElementById('profile-phone').value = this.currentUser.phone || '';

    const appArea = document.getElementById('artisan-application-area');
    if (this.currentUser.role === 'buyer') {
      appArea.classList.remove('hidden');
      document.getElementById('application-status-none').classList.add('hidden');
      document.getElementById('application-status-pending').classList.add('hidden');
      document.getElementById('application-form').classList.add('hidden');

      if (this.currentUser.sellerStatus === 'none') document.getElementById('application-status-none').classList.remove('hidden');
      else if (this.currentUser.sellerStatus === 'pending') document.getElementById('application-status-pending').classList.remove('hidden');
    } else {
      appArea.classList.add('hidden');
    }
  },

  saveProfile() {
    this.currentUser.name = document.getElementById('profile-name').value;
    this.currentUser.phone = document.getElementById('profile-phone').value;
    
    db.collection("users").doc(this.currentUser.username).update({
      name: this.currentUser.name,
      phone: this.currentUser.phone
    }).then(() => {
      this.saveState();
      alert('Settings Saved to Cloud.');
    }).catch(error => {
      console.error("Error saving profile:", error);
      alert("Failed to save profile.");
    });
  },

  showApplicationForm() {
    document.getElementById('application-status-none').classList.add('hidden');
    document.getElementById('application-form').classList.remove('hidden');

    const distSelect = document.getElementById('app-district');
    if (distSelect.options.length <= 1) {
      for (const [id, data] of Object.entries(this.districtData)) {
        distSelect.innerHTML += `<option value="${id}">${data.name}</option>`;
      }
    }
    document.getElementById('app-district').value = "";
    document.getElementById('app-muni').innerHTML = '<option value="" disabled selected>Select District first...</option>';
    document.getElementById('app-muni').disabled = true;
    document.getElementById('app-product').value = "";
  },

  updateAppMunicipalities() {
    const distSelect = document.getElementById('app-district');
    const muniSelect = document.getElementById('app-muni');
    const distId = distSelect.value;
    muniSelect.innerHTML = '<option value="" disabled selected>Select your town...</option>';

    if (distId && this.districtData[distId]) {
      const towns = [...this.districtData[distId].municipalities].sort();
      towns.forEach(town => muniSelect.innerHTML += `<option value="${town}">${town}</option>`);
      muniSelect.disabled = false;
    } else {
      muniSelect.disabled = true;
    }
  },

  hideApplicationForm() {
    document.getElementById('application-form').classList.add('hidden');
    document.getElementById('application-status-none').classList.remove('hidden');
  },

  submitApplication(e) {
    e.preventDefault();
    const distSelect = document.getElementById('app-district');
    const muniSelect = document.getElementById('app-muni');
    const product = document.getElementById('app-product').value;

    const districtName = this.districtData[distSelect.value].name;
    const muni = muniSelect.value;

    const newApp = { username: this.currentUser.username, name: this.currentUser.name, district: districtName, muni: muni, product: product, status: 'pending' };

    db.collection("applications").doc(this.currentUser.username).set(newApp)
      .then(() => db.collection("users").doc(this.currentUser.username).update({ sellerStatus: 'pending', muni: muni }))
      .then(() => {
        this.currentUser.sellerStatus = 'pending';
        this.currentUser.muni = muni; 
        localStorage.setItem('cv_user', JSON.stringify(this.currentUser));
        this.hideApplicationForm();
        this.renderProfile();
        alert("Application submitted to Admin for review!");
      })
      .catch(error => { console.error("Error submitting application:", error); alert("Failed to submit."); });
  },

  renderAdminDashboard() {
    const appContainer = document.getElementById('admin-applications-container');
    const pendingApps = this.applications.filter(a => a.status === 'pending');

    if (pendingApps.length === 0) appContainer.innerHTML = `<div class="empty-state">No pending applications.</div>`;
    else {
      appContainer.innerHTML = '';
      pendingApps.forEach(app => {
        appContainer.innerHTML += `
          <div class="admin-row flex-between">
            <div><strong class="title-minimal">${app.name}</strong><br><span class="subtitle-minimal">Wants to sell: <b>${app.product}</b> in <b>${app.muni}</b></span></div>
            <div class="flex gap-1">
              <button class="btn-outline btn-sm" onclick="app.processApplication('${app.username}', 'approved')">Approve</button>
              <button class="btn-outline btn-sm" style="color:red;" onclick="app.processApplication('${app.username}', 'rejected')">Reject</button>
            </div>
          </div>
        `;
      });
    }

    const orderContainer = document.getElementById('admin-orders-container');
    if (this.allOrders.length === 0) orderContainer.innerHTML = `<div class="empty-state">No orders placed.</div>`;
    else {
      orderContainer.innerHTML = '';
      this.allOrders.forEach(order => {
        orderContainer.innerHTML += `<div class="admin-row flex-between"><div><strong>${order.id}</strong> - ₱${order.total}<br><span class="subtitle-minimal">Buyer: ${order.buyerName}</span></div><span class="status-badge status-approved">${order.status}</span></div>`;
      });
    }
  },

  processApplication(username, decision) {
    db.collection("applications").doc(username).update({ status: decision })
    .then(() => {
      const userUpdate = { sellerStatus: decision };
      if (decision === 'approved') userUpdate.role = 'seller';
      return db.collection("users").doc(username).update(userUpdate);
    })
    .then(() => alert(`Application ${decision} successfully!`))
    .catch(error => { console.error("Error processing application:", error); alert("Failed to process."); });
  },

  setupEventListeners() {
    document.getElementById('login-form').addEventListener('submit', (e) => this.login(e));
    const mapPaths = document.querySelectorAll('#interactive-map path.district-shape');
    const tooltip = document.getElementById('smart-tooltip');

    mapPaths.forEach(path => {
      path.addEventListener('mouseenter', (e) => { tooltip.textContent = path.dataset.name; tooltip.style.opacity = 1; });
      path.addEventListener('mousemove', (e) => { tooltip.style.left = e.pageX + 'px'; tooltip.style.top = e.pageY + 'px'; });
      path.addEventListener('mouseleave', () => tooltip.style.opacity = 0);

      path.addEventListener('click', () => {
        const districtId = path.dataset.district;
        const data = this.districtData[districtId];
        if(!data) return;

        mapPaths.forEach(p => {
          p.classList.toggle('district-active', p.dataset.district === districtId);
          p.classList.toggle('district-inactive', p.dataset.district !== districtId);
        });

        document.getElementById('muni-panel').classList.add('visible');
        document.getElementById('muni-panel-title').textContent = data.name;
        
        const grid = document.getElementById('muni-grid');
        grid.innerHTML = '';
        data.municipalities.forEach(town => {
          const btn = document.createElement('button');
          btn.className = 'muni-btn'; 
          btn.textContent = town;
          btn.onclick = () => this.selectMunicipality(town, btn, districtId);
          grid.appendChild(btn);
        });

        const normalize = (str) => (str || '').toLowerCase().replace(/[-\s]/g, '');
        const districtProducts = this.allProducts.filter(p => data.municipalities.some(muni => normalize(muni) === normalize(p.origin)));
        this.renderProducts(districtProducts, data.name);
      });
    });
  },

  resetMap() {
    document.querySelectorAll('#interactive-map path.district-shape').forEach(p => p.classList.remove('district-active', 'district-inactive'));
    document.getElementById('muni-panel').classList.remove('visible');
    this.renderProducts('all', 'All Cagayan');
  },

  selectMunicipality(townName, buttonElement, districtId) {
    const isAlreadySelected = buttonElement.classList.contains('selected');
    document.querySelectorAll('.muni-btn').forEach(b => b.classList.remove('selected'));
    const normalize = (str) => (str || '').toLowerCase().replace(/[-\s]/g, '');

    if (isAlreadySelected) {
      const data = this.districtData[districtId];
      const districtProducts = this.allProducts.filter(p => data.municipalities.some(muni => normalize(muni) === normalize(p.origin)));
      this.renderProducts(districtProducts, data.name);
    } else {
      buttonElement.classList.add('selected');
      const items = this.allProducts.filter(p => normalize(p.origin) === normalize(townName));
      this.renderProducts(items, townName);
    }
  },

  renderProducts(items, filterName) {
    const grid = document.getElementById('product-grid');
    if (items === 'all') { items = this.allProducts; filterName = 'All Cagayan'; }
    document.getElementById('list-title').textContent = `${filterName} Products`;
    
    if (items.length === 0) { grid.innerHTML = `<div class="empty-state">No products found for ${filterName}.</div>`; return; }
    
    grid.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'product-row';
      card.onclick = () => this.openProductModal(item);
      card.innerHTML = `
        <img class="product-img" src="${item.image}" alt="${item.name}">
        <div class="product-info w-100">
          <div class="flex-between mb-sm">
            <h4 class="title-minimal">${item.name}</h4>
            <span class="title-minimal text-highlight">₱${item.price}</span>
          </div>
          <span class="status-badge" style="background:#e2e8f0; color:#475569; margin-bottom:0.5rem;">${item.origin}</span>
          <p class="subtitle-minimal" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${item.desc}</p>
        </div>`;
      grid.appendChild(card);
    });
  },

  openProductModal(product) {
    this.currentModalProduct = product; this.modalQty = 1;
    document.getElementById('modal-img').src = product.image;
    document.getElementById('modal-title').textContent = product.name;
    document.getElementById('modal-origin').textContent = product.origin;
    document.getElementById('modal-desc').textContent = product.desc;
    document.getElementById('modal-price').textContent = product.price;
    document.getElementById('modal-qty').textContent = this.modalQty;
    document.getElementById('product-modal').classList.remove('hidden');
  },
  
  closeModal() { document.getElementById('product-modal').classList.add('hidden'); },
  
  updateModalQty(change) { 
    const newQty = this.modalQty + change;
    if (newQty > 0 && newQty <= parseInt(this.currentModalProduct.stock)) { 
      this.modalQty = newQty; document.getElementById('modal-qty').textContent = this.modalQty; 
    } 
  },

  addToCartFromModal() { this.addToCart(this.currentModalProduct, this.modalQty); this.closeModal(); alert('Added to Cart!'); },
  orderNowFromModal() { this.addToCart(this.currentModalProduct, this.modalQty); this.closeModal(); this.navigate('cart'); },

  addToCart(product, qty) {
    const existing = this.cart.find(item => item.id === product.id);
    if (existing) {
      if(existing.qty + qty <= parseInt(product.stock)) existing.qty += qty;
      else alert("Cannot exceed available stock!");
    } else { this.cart.push({ ...product, qty: qty }); }
    this.saveState(); this.buildNavigation();
  },
  
  updateCartQty(productId, change) {
    const item = this.cart.find(i => i.id === productId);
    if (item) { 
      const newQty = item.qty + change;
      if (newQty > 0 && newQty <= parseInt(item.stock)) item.qty = newQty; 
      else if (newQty <= 0) this.cart = this.cart.filter(i => i.id !== productId); 
      this.saveState(); this.buildNavigation(); this.renderCart(); 
    }
  },

  renderCart() {
    const container = document.getElementById('cart-items-container');
    let total = 0;
    if (this.cart.length === 0) { container.innerHTML = `<div class="empty-state">Your cart is empty.</div>`; document.getElementById('cart-total').textContent = "0.00"; return; }
    container.innerHTML = '';
    this.cart.forEach(item => {
      const itemTotal = item.price * item.qty; total += itemTotal;
      container.innerHTML += `
        <div class="product-row" style="cursor: default; flex-direction: row; align-items: center;">
          <img class="product-img" src="${item.image}" alt="${item.name}" style="width: 60px; height: 60px;">
          <div class="w-100 flex-between">
            <div><h4 class="title-minimal">${item.name}</h4><p class="subtitle-minimal">₱${item.price} each</p></div>
            <div class="flex gap-1 align-center">
              <div class="quantity-selector">
                <button onclick="app.updateCartQty('${item.id}', -1)">-</button>
                <span style="font-weight: 600; padding: 0 0.5rem;">${item.qty}</span>
                <button onclick="app.updateCartQty('${item.id}', 1)">+</button>
              </div>
              <strong class="title-minimal" style="width: 80px; text-align:right;">₱${itemTotal}</strong>
            </div>
          </div>
        </div>`;
    });
    document.getElementById('cart-total').textContent = total.toFixed(2);
  },

  renderCheckout() {
    if (this.cart.length === 0) return this.navigate('cart');
    const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    document.getElementById('checkout-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('checkout-final-total').textContent = (subtotal + 50).toFixed(2);
  },

  placeOrder() {
    const address = document.getElementById('checkout-address').value;
    if (!address) return alert('Enter delivery address.');
    
    const newOrder = {
      id: 'ORD-' + Math.random().toString(36).substr(2, 6).toUpperCase(), 
      buyerId: this.currentUser.username, 
      buyerName: this.currentUser.name, 
      address: address,
      date: new Date().toLocaleDateString(), 
      items: [...this.cart], 
      total: document.getElementById('checkout-final-total').textContent, 
      payment: document.querySelector('input[name="payment"]:checked').value, 
      status: 'Processing'
    };
    
    db.collection("orders").add(newOrder)
      .then(() => {
        this.cart.forEach(cartItem => {
          const dbProduct = this.allProducts.find(p => p.id === cartItem.id);
          if (dbProduct) {
             db.collection("products").doc(dbProduct.id).update({
                stock: parseInt(dbProduct.stock) - cartItem.qty
             });
          }
        });
        this.cart = []; this.saveState(); 
        document.getElementById('checkout-address').value = '';
        alert('Order Placed Successfully!'); 
        this.navigate('tracking');
      })
      .catch((error) => { console.error("Error adding order: ", error); alert("Failed to place order."); });
  },

  renderBuyerOrders() {
    const container = document.getElementById('orders-container');
    const myOrders = this.allOrders.filter(o => o.buyerId === this.currentUser.username);
    if (myOrders.length === 0) { container.innerHTML = `<div class="empty-state">No order history.</div>`; return; }
    
    container.innerHTML = '';
    myOrders.forEach(order => {
      let itemsHtml = order.items.map(i => `${i.qty}x ${i.name}`).join(', ');
      let badgeClass = 'status-pending';
      if (order.status === 'Preparing') badgeClass = 'status-preparing';
      if (order.status === 'Shipped') badgeClass = 'status-approved';

      container.innerHTML += `
        <div class="order-card admin-row">
          <div class="flex-between mb-sm border-bottom pb-sm">
            <strong class="title-minimal">${order.id}</strong>
            <span class="status-badge ${badgeClass}">${order.status}</span>
          </div>
          <p class="subtitle-minimal mb-sm">${order.date} • Paid via ${order.payment}</p>
          <p class="mb-sm subtitle-minimal">${itemsHtml}</p>
          <div class="flex-between mt-md pt-sm border-top">
            <span class="subtitle-minimal">Total:</span>
            <strong class="title-minimal text-highlight">₱${order.total}</strong>
          </div>
        </div>`;
    });
  },

  renderSellerDashboard() {
    const muniStr = this.currentUser.muni || 'Cagayan';
    document.getElementById('seller-muni-name').textContent = muniStr;

    let totalRevenue = 0; let relevantOrders = [];
    this.allOrders.forEach(order => {
      const myItems = order.items.filter(item => item.sellerId === this.currentUser.username);
      if (myItems.length > 0) { 
        relevantOrders.push({ ...order, items: myItems }); 
        myItems.forEach(item => { totalRevenue += (item.price * item.qty); }); 
      }
    });

    document.getElementById('stat-revenue').textContent = `₱${totalRevenue.toFixed(2)}`;
    document.getElementById('stat-orders').textContent = relevantOrders.filter(o => o.status !== 'Shipped').length;
    
    const container = document.getElementById('seller-orders-container');
    if (relevantOrders.length === 0) { container.innerHTML = `<div class="empty-state">No incoming orders yet.</div>`; return; }
    
    container.innerHTML = '';
    relevantOrders.forEach(order => {
      let itemsHtml = order.items.map(i => `${i.qty}x ${i.name}`).join(', ');
      let badgeClass = 'status-pending';
      if (order.status === 'Preparing') badgeClass = 'status-preparing';
      if (order.status === 'Shipped') badgeClass = 'status-approved';

      let actionButtons = '';
      if (order.status === 'Processing') actionButtons = `<button class="btn-outline btn-sm" onclick="app.updateOrderStatus('${order.firestoreId}', 'Preparing')">Mark as Preparing</button>`;
      else if (order.status === 'Preparing') actionButtons = `<button class="btn-primary btn-sm" onclick="app.updateOrderStatus('${order.firestoreId}', 'Shipped')">Mark as Shipped</button>`;
      else actionButtons = `<span class="subtitle-minimal" style="color: #16a34a; font-weight: 600;">✓ Fulfillment Complete</span>`;

      container.innerHTML += `
        <div class="order-card admin-row">
          <div class="flex-between mb-sm border-bottom pb-sm">
            <strong class="title-minimal">${order.id}</strong>
            <span class="status-badge ${badgeClass}">${order.status}</span>
          </div>
          <p class="subtitle-minimal mb-sm">Buyer: <b>${order.buyerName}</b><br>Address: ${order.address}</p>
          <p class="mb-sm subtitle-minimal">Items: ${itemsHtml}</p>
          <div class="flex gap-1 mt-md border-top pt-sm">
            ${actionButtons}
          </div>
        </div>`;
    });
  },

  updateOrderStatus(firestoreId, newStatus) {
    db.collection("orders").doc(firestoreId).update({ status: newStatus })
      .catch(error => console.error("Error updating order:", error));
  },

  renderSellerProducts() {
    const container = document.getElementById('seller-products-list');
    const myProducts = this.allProducts.filter(p => p.sellerId === this.currentUser.username);

    if (myProducts.length === 0) { container.innerHTML = `<div class="empty-state">You haven't listed any products yet.</div>`; return; }
    
    container.innerHTML = '';
    myProducts.forEach(item => {
      container.innerHTML += `
        <div class="admin-row flex-between">
          <div class="flex gap-1 align-center">
            <img src="${item.image}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;">
            <div>
              <strong class="title-minimal">${item.name}</strong><br>
              <span class="subtitle-minimal">₱${item.price} • Stock: ${item.stock}</span>
            </div>
          </div>
        </div>`;
    });
  },

  showAddProductModal() { document.getElementById('add-product-modal').classList.remove('hidden'); },
  hideAddProductModal() { document.getElementById('add-product-modal').classList.add('hidden'); },

  submitNewProduct(e) {
    e.preventDefault();
    const name = document.getElementById('new-prod-name').value;
    const price = document.getElementById('new-prod-price').value;
    const stock = document.getElementById('new-prod-stock').value;
    const desc = document.getElementById('new-prod-desc').value;
    const fileInput = document.getElementById('new-prod-img');
    
    if (fileInput.files && fileInput.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = event.target.result;
        const newProduct = { sellerId: this.currentUser.username, origin: this.currentUser.muni, name: name, price: parseFloat(price), stock: parseInt(stock), desc: desc, image: base64String };

        // 🌟 SEND TO FIREBASE FIRESTORE 🌟
        db.collection("products").add(newProduct)
          .then(() => {
            e.target.reset();
            this.hideAddProductModal();
            alert('Product Uploaded to the Cloud!');
          })
          .catch((error) => { console.error("Error adding product: ", error); alert("Error uploading to cloud. Check console."); });
      }; 
      reader.readAsDataURL(fileInput.files[0]);
    }
  }
};

window.onload = () => app.init();