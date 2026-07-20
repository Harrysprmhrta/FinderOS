class Store {
        constructor() {
            const defaultProducts = [
                { sku: "M-01", name: "Premium Arabica Coffee Bean 1kg", price: "Rp 120.000", category: "Kopi & Teh", icon: "coffee", aisle: "A1", shelf: "Rak 3", imageColor: "#f5e0c3" },
                { sku: "M-02", name: "Sariwangi Jasmine Tea 25s", price: "Rp 12.500", category: "Kopi & Teh", icon: "emoji_food_beverage", aisle: "A1", shelf: "Rak 1", imageColor: "#ccfbf1" },
                { sku: "M-03", name: "Indomie Goreng Original Dus", price: "Rp 115.000", category: "Makanan Pokok", icon: "ramen_dining", aisle: "A2", shelf: "Rak 4", imageColor: "#ffe4e6" },
                { sku: "M-04", name: "Beras Pandan Wangi Premium 5kg", price: "Rp 74.000", category: "Makanan Pokok", icon: "rice_bowl", aisle: "A2", shelf: "Rak 2", imageColor: "#fffbeb" },
                { sku: "M-05", name: "Chiki Balls Keju Snack 100g", price: "Rp 8.200", category: "Makanan Ringan", icon: "bakery_dining", aisle: "B1", shelf: "Rak 2", imageColor: "#ffe4e6" },
                { sku: "M-06", name: "Lays Seaweed Snack Potato 120g", price: "Rp 14.500", category: "Makanan Ringan", icon: "cookie", aisle: "B1", shelf: "Rak 4", imageColor: "#ccfbf1" },
                { sku: "M-07", name: "Coca Cola Zero Sugar Can 330ml", price: "Rp 7.000", category: "Minuman Segar", icon: "local_bar", aisle: "B2", shelf: "Rak 1", imageColor: "#e0f2fe" },
                { sku: "M-08", name: "Pocari Sweat Isotonic Bottle 500ml", price: "Rp 8.500", category: "Minuman Segar", icon: "local_drink", aisle: "B2", shelf: "Rak 3", imageColor: "#e0f2fe" },
                { sku: "M-09", name: "Minyak Goreng Filma Reffil 2L", price: "Rp 38.000", category: "Bahan Dapur", icon: "oil_barrel", aisle: "C1", shelf: "Rak 2", imageColor: "#fffbeb" },
                { sku: "M-10", name: "Gula Pasir Rose Brand 1kg", price: "Rp 16.500", category: "Bahan Dapur", icon: "soup_kitchen", aisle: "C1", shelf: "Rak 1", imageColor: "#ccfbf1" }
            ];

            const defaultPromos = [
                { id: 1, title: "Diskon Kopi Susu Aren - Potongan 30%!", desc: "Segarkan harimu dengan biji kopi arabica murni kami.", badge: "Coffeedeal" },
                { id: 2, title: "Tebus Murah Bahan Pokok Minyak Goreng!", desc: "Belanja Rp 100.000, tebus minyak goreng Filma Rp 15.000.", badge: "Bahan Dapur" },
                { id: 3, title: "Snack Time Festival - Beli 2 Gratis 1!", desc: "Berlaku untuk semua item snack merek Lays & Chiki.", badge: "Promo Snack" }
            ];

            this.state = {
                products: defaultProducts,
                promos: defaultPromos,
                selectedProduct: null,
                searchQuery: "",
                activeCategory: "Semua",
                currentPromoIndex: 0
            };

            this.listeners = [];
        }

        getState() {
            return this.state;
        }

        setState(newState) {
            this.state = { ...this.state, ...newState };
            this.notify();
        }

        subscribe(listener) {
            this.listeners.push(listener);
            return () => {
                this.listeners = this.listeners.filter(l => l !== listener);
            };
        }

        notify() {
            this.listeners.forEach(listener => listener(this.state));
        }
    }

    const appStore = new Store();

    /**
     * ==========================================
     * 2. UI CONTROLLER (DOM HANDLERS)
     * ==========================================
     */
    const attractLoopScreen = document.getElementById('attract-loop');
    const keyboardOverlay = document.getElementById('virtual-keyboard');
    const searchInput = document.getElementById('kiosk-search-input');
    const productsGrid = document.getElementById('products-catalog-grid');
    const categoriesContainer = document.getElementById('category-sidebar-btns');
    const storeMap = document.getElementById('kiosk-store-map');
    const cameraModal = document.getElementById('camera-modal');
    const systemToast = document.getElementById('system-toast');
    const demoScanSelect = document.getElementById('demo-scan-item');
    const promoTrack = document.getElementById('promo-slider-track');

    let cameraStream = null;
    let promoSliderInterval = null;

    document.addEventListener('DOMContentLoaded', () => {
        initAttractLoop();
        initKioskKeyboard();
        initPromoTimer();

        // Subscribe ke store untuk update otomatis
        appStore.subscribe(renderCategories);
        appStore.subscribe(renderProducts);
        appStore.subscribe(renderMiniMapLayout);
        appStore.subscribe(renderSelectedProductCard);
        appStore.subscribe(renderPromoSlider);

        appStore.notify(); // Triger render awal
    });

    // 1. Attract Loop Controller
    function initAttractLoop() {
        attractLoopScreen.addEventListener('click', () => {
            attractLoopScreen.classList.add('hidden');
            showToast("Selamat Datang!", "Silakan sentuh katalog untuk mencari lorong barang.", "travel_explore");
        });
    }

    window.resetToAttractScreen = function() {
        attractLoopScreen.classList.remove('hidden');
        clearSearchInput();
        appStore.setState({ selectedProduct: null, activeCategory: "Semua" });
        closeKeyboard();
    }

    // 2. Promo Slider Carousel
    function initPromoTimer() {
        promoSliderInterval = setInterval(() => {
            const state = appStore.getState();
            let nextIndex = state.currentPromoIndex + 1;
            if (nextIndex >= state.promos.length) nextIndex = 0;
            
            appStore.setState({ currentPromoIndex: nextIndex });
        }, 5000); // Geser banner promo setiap 5 detik
    }

    function renderPromoSlider(state) {
        promoTrack.innerHTML = state.promos.map(promo => `
            <div class="promo-slide">
                <div class="promo-content">
                    <h3>${promo.title}</h3>
                    <p>${promo.desc}</p>
                </div>
                <div class="promo-badge">${promo.badge}</div>
            </div>
        `).join('');

        const offset = -100 * state.currentPromoIndex;
        promoTrack.style.transform = `translateX(${offset}%)`;
    }

    // 3. Virtual Keyboard Controllers
    function initKioskKeyboard() {
        searchInput.addEventListener('click', () => {
            keyboardOverlay.classList.add('open');
        });
    }

    window.closeKeyboard = function() {
        keyboardOverlay.classList.remove('open');
    }

    window.typeChar = function(char) {
        const state = appStore.getState();
        const newQuery = state.searchQuery + char;
        appStore.setState({ searchQuery: newQuery });
        searchInput.value = newQuery;
        filterAndSelectOnTyping(newQuery);
    }

    window.typeBackspace = function() {
        const state = appStore.getState();
        if (state.searchQuery.length > 0) {
            const newQuery = state.searchQuery.slice(0, -1);
            appStore.setState({ searchQuery: newQuery });
            searchInput.value = newQuery;
            filterAndSelectOnTyping(newQuery);
        }
    }

    window.clearSearchInput = function() {
        appStore.setState({ searchQuery: "" });
        searchInput.value = "";
        appStore.notify();
    }

    function filterAndSelectOnTyping(query) {
        const state = appStore.getState();
        const cleanQuery = query.toLowerCase().trim();
        if (cleanQuery === "") return;

        const matched = state.products.find(p => p.name.toLowerCase().includes(cleanQuery));
        if (matched) {
            appStore.setState({ selectedProduct: matched });
        }
    }

    // 4. Categories Sidebar Rendering
    function renderCategories(state) {
        // Dapatkan kategori unik
        const categories = ["Semua", ...new Set(state.products.map(p => p.category))];
        
        categoriesContainer.innerHTML = categories.map(cat => `
            <button class="category-btn ${state.activeCategory === cat ? 'active' : ''}" onclick="selectCategory('${cat}')">
                <span class="material-icons-round text-base">
                    ${cat === 'Semua' ? 'layers' : cat === 'Kopi & Teh' ? 'coffee' : cat === 'Makanan Pokok' ? 'ramen_dining' : cat === 'Makanan Ringan' ? 'cookie' : cat === 'Minuman Segar' ? 'local_drink' : 'soup_kitchen'}
                </span>
                <span>${cat}</span>
            </button>
        `).join('');
    }

    window.selectCategory = function(cat) {
        appStore.setState({ activeCategory: cat, searchQuery: "" });
        searchInput.value = "";
    }

    // 5. Products Catalog Grid Rendering
    function renderProducts(state) {
        const filteredProducts = state.products.filter(p => {
            const matchesCategory = state.activeCategory === "Semua" || p.category === state.activeCategory;
            const matchesSearch = p.name.toLowerCase().includes(state.searchQuery.toLowerCase().trim());
            return matchesCategory && matchesSearch;
        });

        if (filteredProducts.length === 0) {
            productsGrid.innerHTML = `
                <div style="grid-column: span 3; text-align:center; padding: 48px; color: #94a3b8; font-weight: 700;">
                    <span class="material-icons-round text-4xl block mb-2">sentiment_dissatisfied</span>
                    Produk tidak ditemukan. Silakan ketik nama lainnya.
                </div>
            `;
            return;
        }

        productsGrid.innerHTML = filteredProducts.map(p => `
            <div class="product-card ${state.selectedProduct?.sku === p.sku ? 'selected' : ''}" onclick="selectProduct('${p.sku}')">
                <div class="product-image" style="background-color: ${p.imageColor}">
                    <span class="material-icons-round text-3xl" style="color: #64748b;">${p.icon}</span>
                </div>
                <div class="product-info">
                    <h4>${p.name}</h4>
                    <div class="product-meta">
                        <span class="price">${p.price}</span>
                        <span class="location-tag">${p.aisle}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    window.selectProduct = function(sku) {
        const state = appStore.getState();
        const item = state.products.find(p => p.sku === sku);
        if (item) {
            appStore.setState({ selectedProduct: item });
            showToast("Lokasi Ditemukan!", `Produk "${item.name}" berada di Lorong ${item.aisle}`, "place");
        }
    }

    // 6. Interactive Minimap Rendering (Denah Lorong)
    function renderMiniMapLayout(state) {
        // Daftar blok Lorong Toko Megamart (A1, A2, B1, B2, C1)
        const aisles = ["A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2", "E1", "E2", "F1", "F2"];
        const selectedAisle = state.selectedProduct ? state.selectedProduct.aisle : null;

        storeMap.innerHTML = `
            <div class="map-exit">KASIR / PINTU KELUAR</div>
            ${aisles.map(aisle => `
                <div class="map-aisle ${selectedAisle === aisle ? 'highlight' : ''}" id="aisle-block-${aisle}">
                    ${aisle}
                </div>
            `).join('')}
        `;
    }

    // 7. Selected Product Locator Info Card (Kios Detail)
    function renderSelectedProductCard(state) {
        const infoName = document.getElementById('locator-info-name');
        const infoCategory = document.getElementById('locator-info-category');
        const infoAisle = document.getElementById('locator-info-aisle');
        const infoShelf = document.getElementById('locator-info-shelf');
        const infoIcon = document.getElementById('locator-info-icon');

        if (state.selectedProduct) {
            infoName.textContent = state.selectedProduct.name;
            infoCategory.textContent = state.selectedProduct.category;
            infoAisle.textContent = state.selectedProduct.aisle;
            infoShelf.textContent = state.selectedProduct.shelf;
            infoIcon.textContent = state.selectedProduct.icon;
            infoIcon.style.color = "var(--color-teal)";
        } else {
            infoName.textContent = "Pilih Barang";
            infoCategory.textContent = "Silakan pilih barang untuk melacak lokasi";
            infoAisle.textContent = "-";
            infoShelf.textContent = "-";
            infoIcon.textContent = "place";
            infoIcon.style.color = "var(--color-accent)";
        }
    }

    // 8. Custom Toast Dialog Controller
    function showToast(title, message, iconName = "notifications") {
        const toastIcon = document.getElementById('toast-icon');
        const toastMsg = document.getElementById('toast-message');

        toastIcon.textContent = iconName;
        toastMsg.innerHTML = `<strong>${title}</strong>: ${message}`;
        
        systemToast.classList.add('active');
        setTimeout(() => {
            systemToast.classList.remove('active');
        }, 4000);
    }

    // 9. Call Staff Simulation
    window.triggerCallStaff = function() {
        const state = appStore.getState();
        if (state.selectedProduct) {
            showToast(
                "Panggilan Dikirim", 
                `Asisten toko terdekat sedang menuju Lorong ${state.selectedProduct.aisle} untuk membantu Anda.`, 
                "record_voice_over"
            );
        } else {
            showToast(
                "Asisten Toko Dipanggil", 
                "Asisten toko sedang menuju layar kios ini untuk membantu Anda.", 
                "support_agent"
            );
        }
    }

    /**
     * ==========================================
     * 3. CAMERA PEMINDAI GAMBAR (SCANNER SYSTEM)
     * ==========================================
     */
    window.openCameraScanner = function() {
        cameraModal.classList.add('active');
        const videoElement = document.getElementById('camera-video');
        const fallbackElement = document.getElementById('camera-fallback');

        // Render Demo Matchers Selector inside scanner
        const state = appStore.getState();
        demoScanSelect.innerHTML = state.products.map(p => `
            <option value="${p.sku}">${p.name} (Aisle ${p.aisle})</option>
        `).join('');

        // Membuka kamera fisik perangkat (WebRTC getUserMedia)
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
                .then(stream => {
                    cameraStream = stream;
                    videoElement.srcObject = stream;
                    fallbackElement.style.display = 'none';
                })
                .catch(err => {
                    console.warn("Camera access denied or unavaible, using simulation mode.");
                    fallbackElement.innerHTML = `
                        <span class="material-icons-round text-3xl block mb-2 text-amber-500">videocam_off</span>
                        Sistem Kamera Terkunci / Emulator Aktif
                    `;
                });
        }
    }

    window.closeCameraScanner = function() {
        cameraModal.classList.remove('active');
        if (cameraStream) {
            cameraStream.getTracks().forEach(track => track.stop());
            cameraStream = null;
        }
    }

    window.executeFakeScan = function() {
        const selectedSku = demoScanSelect.value;
        const state = appStore.getState();
        const matchedProduct = state.products.find(p => p.sku === selectedSku);

        if (matchedProduct) {
            closeCameraScanner();
            appStore.setState({ selectedProduct: matchedProduct });
            
            // Masukkan nama barang di input pencarian untuk simulasi penuh
            searchInput.value = matchedProduct.name;
            appStore.setState({ searchQuery: matchedProduct.name });

            showToast(
                "Pindai Sukses!", 
                `Gambar dikenali! "${matchedProduct.name}" terdaftar di Lorong ${matchedProduct.aisle}`, 
                "center_focus_strong"
            );
        }
    }