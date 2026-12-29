// ============================================
// UTILIDADES DE SEGURIDAD Y RED (COMPARTIDAS)
// ============================================

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sanitizeImageUrl(url, fallback = 'logo.png') {
    if (typeof url !== 'string') return fallback;
    const trimmed = url.trim();
    if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;

    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            return (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : fallback;
        } catch {
            return fallback;
        }
    }

    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith('//')) {
        return fallback;
    }

    return trimmed;
}

function sanitizeWhatsAppUrl(url) {
    if (typeof url !== 'string') return '#';
    try {
        const parsed = new URL(url.trim());
        if (parsed.protocol === 'https:' && parsed.hostname === 'wa.me') {
            return parsed.href;
        }
    } catch {
        // Ignorar URL inválida
    }
    return '#';
}

function getApiUrl(endpoint) {
    if (window.location.protocol === 'file:') {
        return `http://localhost:3000${endpoint}`;
    }
    return endpoint;
}

window.escapeHtml = escapeHtml;
window.sanitizeImageUrl = sanitizeImageUrl;
window.getApiUrl = getApiUrl;

// ============================================
// SISTEMA DE AUTENTICACIÓN (FRONTEND)
// ============================================

class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.token = localStorage.getItem('authToken');
        this.init();
    }

    init() {
        this.checkSession();
        this.setupEventListeners();
        this.updateUI();
        if (this.token) {
            this.validateSession();
        }
    }

    checkSession() {
        const session = localStorage.getItem('authSession');
        if (session && this.token) {
            try {
                const parsed = JSON.parse(session);
                if (parsed && typeof parsed === 'object') {
                    this.currentUser = parsed;
                    return;
                }
            } catch (err) {
                console.warn('Sesión almacenada corrupta, limpiando:', err);
            }
        }
        this.clearLocalSession();
    }

    clearLocalSession() {
        this.currentUser = null;
        this.token = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('authSession');
    }

    saveSession(token, user) {
        this.token = token;
        this.currentUser = user;
        localStorage.setItem('authToken', token);
        localStorage.setItem('authSession', JSON.stringify(user));
    }

    async validateSession() {
        if (!this.token) return;
        try {
            const response = await fetch(getApiUrl('/api/auth/profile'), {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (response.status === 401 || response.status === 403) {
                this.clearLocalSession();
                this.updateUI();
                if (window.cartSystem) {
                    window.cartSystem.resetLocalCart();
                }
                return;
            }

            const data = await response.json();
            if (data.success && data.user) {
                this.saveSession(this.token, data.user);
                this.updateUI();
            }
        } catch (error) {
            console.error('Error al validar sesión:', error);
        }
    }

    handleUnauthorized() {
        this.clearLocalSession();
        this.updateUI();
        if (window.cartSystem) {
            window.cartSystem.resetLocalCart();
        }
        this.showNotification('Tu sesión expiró. Inicia sesión nuevamente.', 'error');
        this.showLoginModal();
    }

    animateModalIn(modal) {
        const content = modal?.querySelector('.auth-content');
        if (content && typeof gsap !== 'undefined') {
            gsap.fromTo(content,
                { opacity: 0, scale: 0.9, y: -50 },
                { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "back.out(1.7)" }
            );
        }
    }

    closeMobileNav() {
        document.querySelector('.nav-menu')?.classList.remove('active');
    }

    setupEventListeners() {
        document.getElementById('loginBtn')?.addEventListener('click', () => this.showLoginModal());
        document.getElementById('registerBtn')?.addEventListener('click', () => this.showRegisterModal());
        document.getElementById('logoutBtn')?.addEventListener('click', () => this.logout());

        document.getElementById('mobileLoginBtn')?.addEventListener('click', () => {
            this.closeMobileNav();
            this.showLoginModal();
        });
        document.getElementById('mobileRegisterBtn')?.addEventListener('click', () => {
            this.closeMobileNav();
            this.showRegisterModal();
        });
        document.getElementById('mobileLogoutBtn')?.addEventListener('click', () => {
            this.closeMobileNav();
            this.logout();
        });

        const triggerVerify = () => {
            this.closeMobileNav();
            if (this.currentUser?.email) {
                this.showVerificationModal(this.currentUser.email);
            }
        };
        document.getElementById('verifyAccountBtn')?.addEventListener('click', triggerVerify);
        document.getElementById('mobileVerifyAccountBtn')?.addEventListener('click', triggerVerify);

        const triggerOrders = () => {
            this.closeMobileNav();
            this.showOrdersModal();
        };
        document.getElementById('myOrdersBtn')?.addEventListener('click', triggerOrders);
        document.getElementById('mobileMyOrdersBtn')?.addEventListener('click', triggerOrders);

        document.getElementById('closeLogin')?.addEventListener('click', () => this.hideLoginModal());
        document.getElementById('closeRegister')?.addEventListener('click', () => this.hideRegisterModal());
        document.getElementById('closeForgot')?.addEventListener('click', () => this.hideForgotModal());
        document.getElementById('closeOrders')?.addEventListener('click', () => this.hideOrdersModal());

        document.getElementById('switchToRegister')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.hideLoginModal();
            this.showRegisterModal();
        });

        document.getElementById('switchToLogin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.hideRegisterModal();
            this.showLoginModal();
        });

        document.getElementById('openForgotPassword')?.addEventListener('click', (e) => {
            e.preventDefault();
            const prefillEmail = document.getElementById('loginEmail')?.value || '';
            this.hideLoginModal();
            this.showForgotModal(prefillEmail);
        });

        document.getElementById('backToLoginFromForgot')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.hideForgotModal();
            this.showLoginModal();
        });

        document.getElementById('goToResetStep')?.addEventListener('click', (e) => {
            e.preventDefault();
            const emailVal = document.getElementById('forgotEmail')?.value || '';
            this.showResetStep(emailVal);
        });

        document.getElementById('backToForgotStep')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showForgotStep();
        });

        document.getElementById('loginForm')?.addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('registerForm')?.addEventListener('submit', (e) => this.handleRegister(e));
        document.getElementById('forgotPasswordForm')?.addEventListener('submit', (e) => this.handleForgotPassword(e));
        document.getElementById('resetPasswordForm')?.addEventListener('submit', (e) => this.handleResetPassword(e));

        document.getElementById('loginModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'loginModal') this.hideLoginModal();
        });
        document.getElementById('registerModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'registerModal') this.hideRegisterModal();
        });
        document.getElementById('forgotPasswordModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'forgotPasswordModal') this.hideForgotModal();
        });
        document.getElementById('ordersModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'ordersModal') this.hideOrdersModal();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideLoginModal();
                this.hideRegisterModal();
                this.hideForgotModal();
                this.hideOrdersModal();
                document.getElementById('verificationModal')?.remove();
            }
        });
    }

    showLoginModal() {
        const modal = document.getElementById('loginModal');
        if (!modal) return;
        modal.classList.add('active');
        this.animateModalIn(modal);
    }

    hideLoginModal() {
        document.getElementById('loginModal')?.classList.remove('active');
    }

    showRegisterModal() {
        const modal = document.getElementById('registerModal');
        if (!modal) return;
        modal.classList.add('active');
        this.animateModalIn(modal);
    }

    hideRegisterModal() {
        document.getElementById('registerModal')?.classList.remove('active');
    }

    showForgotModal(prefillEmail = '') {
        const modal = document.getElementById('forgotPasswordModal');
        if (!modal) return;
        this.showForgotStep();
        if (prefillEmail) {
            const forgotEmail = document.getElementById('forgotEmail');
            const resetEmail = document.getElementById('resetEmail');
            if (forgotEmail) forgotEmail.value = prefillEmail;
            if (resetEmail) resetEmail.value = prefillEmail;
        }
        modal.classList.add('active');
        this.animateModalIn(modal);
    }

    hideForgotModal() {
        document.getElementById('forgotPasswordModal')?.classList.remove('active');
    }

    showForgotStep() {
        const title = document.getElementById('forgotModalTitle');
        const step1 = document.getElementById('forgotPasswordForm');
        const step2 = document.getElementById('resetPasswordForm');
        if (title) title.textContent = 'Recuperar Contraseña';
        if (step1) step1.style.display = 'flex';
        if (step2) step2.style.display = 'none';
    }

    showResetStep(email = '') {
        const title = document.getElementById('forgotModalTitle');
        const step1 = document.getElementById('forgotPasswordForm');
        const step2 = document.getElementById('resetPasswordForm');
        const resetEmail = document.getElementById('resetEmail');
        if (title) title.textContent = 'Restablecer Contraseña';
        if (step1) step1.style.display = 'none';
        if (step2) step2.style.display = 'flex';
        if (email && resetEmail) resetEmail.value = email;
    }

    async showOrdersModal() {
        if (!this.isAuthenticated()) {
            this.showNotification('Debes iniciar sesión para ver tus pedidos', 'error');
            this.showLoginModal();
            return;
        }
        const modal = document.getElementById('ordersModal');
        if (!modal) return;
        modal.classList.add('active');
        this.animateModalIn(modal);
        await this.loadUserOrders();
    }

    hideOrdersModal() {
        document.getElementById('ordersModal')?.classList.remove('active');
    }

    async loadUserOrders() {
        const ordersList = document.getElementById('ordersList');
        if (!ordersList) return;
        ordersList.innerHTML = '<p class="orders-empty-text">Cargando tus pedidos...</p>';

        try {
            const response = await fetch(getApiUrl('/api/orders/orders'), {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (response.status === 401) {
                this.hideOrdersModal();
                this.handleUnauthorized();
                return;
            }

            const data = await response.json();
            if (!data.success) {
                ordersList.innerHTML = `<p class="orders-empty-text">${escapeHtml(data.message || 'No se pudieron cargar los pedidos')}</p>`;
                return;
            }

            const orders = Array.isArray(data.orders) ? data.orders : [];
            if (orders.length === 0) {
                ordersList.innerHTML = '<p class="orders-empty-text">Aún no realizaste ningún pedido.</p>';
                return;
            }

            const statusLabels = {
                pending: 'Pendiente',
                confirmed: 'Confirmado',
                preparing: 'En preparación',
                delivered: 'Entregado',
                cancelled: 'Cancelado'
            };

            ordersList.innerHTML = orders.map(order => {
                const items = Array.isArray(order.items) ? order.items : [];
                const itemsHtml = items.map(item => `
                    <div class="order-history-item">
                        <span>${escapeHtml(item.name)} &times; ${Number(item.quantity) || 0}</span>
                        <span>$${((Number(item.price) || 0) * (Number(item.quantity) || 0)).toFixed(2)}</span>
                    </div>
                `).join('');

                const statusKey = escapeHtml(order.status || 'pending');
                const statusLabel = escapeHtml(statusLabels[order.status] || order.status || 'Pendiente');
                const createdStr = order.created_at ? new Date(order.created_at).toLocaleString('es-AR') : '';
                const shippingNum = Number(order.shipping_cost) || 0;

                return `
                    <div class="order-history-card">
                        <div class="order-history-header">
                            <div>
                                <strong>Pedido #${Number(order.id)}</strong>
                                <div class="order-history-date">${escapeHtml(createdStr)}</div>
                            </div>
                            <span class="order-status-badge status-${statusKey}">${statusLabel}</span>
                        </div>
                        <div class="order-history-items">${itemsHtml}</div>
                        <div class="order-history-footer">
                            <span>Envío: ${shippingNum === 0 ? '¡GRATIS!' : '$' + shippingNum.toFixed(2)}</span>
                            <strong>Total: $${(Number(order.total) || 0).toFixed(2)}</strong>
                        </div>
                    </div>
                `;
            }).join('');
        } catch (error) {
            console.error('Error al cargar pedidos:', error);
            ordersList.innerHTML = '<p class="orders-empty-text">Error de conexión al cargar pedidos.</p>';
        }
    }

    async handleLogin(e) {
        e.preventDefault();

        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await fetch(getApiUrl('/api/auth/login'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success) {
                this.saveSession(data.token, data.user);
                this.hideLoginModal();
                this.updateUI();
                this.showNotification('¡Bienvenido de nuevo, ' + data.user.name + '!');
                document.getElementById('loginForm').reset();

                if (window.cartSystem) {
                    window.cartSystem.loadCartFromServer();
                }

                if (!data.user.verified) {
                    this.showNotification('Tu email aún no está verificado. Verifícalo para poder comprar.', 'error');
                    this.showVerificationModal(data.user.email);
                }
            } else {
                this.showNotification(data.message || 'Error al iniciar sesión', 'error');
            }
        } catch (error) {
            console.error('Error en login:', error);
            this.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();

        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('registerConfirmPassword').value;

        if (password !== confirmPassword) {
            this.showNotification('Las contraseñas no coinciden', 'error');
            return;
        }

        if (password.length < 6) {
            this.showNotification('La contraseña debe tener al menos 6 caracteres', 'error');
            return;
        }

        try {
            const response = await fetch(getApiUrl('/api/auth/register'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (data.success) {
                this.showNotification('¡Cuenta creada exitosamente! Revisa tu email para el código de verificación.');
                this.showVerificationModal(email);
                document.getElementById('registerForm').reset();
                this.hideRegisterModal();
            } else {
                this.showNotification(data.message || 'Error al registrar', 'error');
            }
        } catch (error) {
            console.error('Error en registro:', error);
            this.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    async handleForgotPassword(e) {
        e.preventDefault();
        const email = document.getElementById('forgotEmail').value.trim();

        try {
            const response = await fetch(getApiUrl('/api/auth/forgot-password'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();
            if (data.success) {
                this.showNotification(data.message || 'Si el email existe, recibirás un código de recuperación.');
                this.showResetStep(email);
            } else {
                this.showNotification(data.message || 'Error al solicitar recuperación', 'error');
            }
        } catch (error) {
            console.error('Error en forgot-password:', error);
            this.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    async handleResetPassword(e) {
        e.preventDefault();
        const email = document.getElementById('resetEmail').value.trim();
        const code = document.getElementById('resetCode').value.trim();
        const newPassword = document.getElementById('resetNewPassword').value;
        const confirmPassword = document.getElementById('resetConfirmPassword').value;

        if (newPassword !== confirmPassword) {
            this.showNotification('Las contraseñas no coinciden', 'error');
            return;
        }

        if (newPassword.length < 6) {
            this.showNotification('La contraseña debe tener al menos 6 caracteres', 'error');
            return;
        }

        try {
            const response = await fetch(getApiUrl('/api/auth/reset-password'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, code, newPassword })
            });

            const data = await response.json();
            if (data.success) {
                this.showNotification('¡Contraseña restablecida exitosamente! Ahora puedes iniciar sesión.');
                document.getElementById('resetPasswordForm')?.reset();
                document.getElementById('forgotPasswordForm')?.reset();
                this.hideForgotModal();
                this.showLoginModal();
            } else {
                this.showNotification(data.message || 'Error al restablecer contraseña', 'error');
            }
        } catch (error) {
            console.error('Error en reset-password:', error);
            this.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    showVerificationModal(email) {
        document.getElementById('verificationModal')?.remove();

        const modal = document.createElement('div');
        modal.className = 'auth-modal active';
        modal.id = 'verificationModal';
        modal.innerHTML = `
            <div class="auth-content">
                <div class="auth-header">
                    <h2>Verificar Email</h2>
                    <button class="close-auth" id="closeVerification">&times;</button>
                </div>
                <form class="auth-form" id="verificationForm">
                    <div class="form-group">
                        <label for="verificationEmail">Email</label>
                        <input type="email" id="verificationEmail" value="${escapeHtml(email)}" readonly>
                    </div>
                    <div class="form-group">
                        <label for="verificationCode">Código de Verificación</label>
                        <input type="text" id="verificationCode" required placeholder="Ingresa el código de 6 caracteres" maxlength="6" style="text-transform: uppercase; letter-spacing: 2px;">
                    </div>
                    <button type="submit" class="btn btn-primary btn-lg">Verificar Email</button>
                    <p class="auth-switch">
                        ¿No recibiste el código? <a href="#" id="resendCode">Reenviar código</a>
                    </p>
                </form>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('closeVerification')?.addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target.id === 'verificationModal') modal.remove();
        });

        document.getElementById('verificationForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const code = document.getElementById('verificationCode')?.value.trim() || '';
            this.verifyEmail(email, code);
        });

        document.getElementById('resendCode')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.resendVerificationCode(email);
        });

        this.animateModalIn(modal);
    }

    async verifyEmail(email, code) {
        try {
            const response = await fetch(getApiUrl('/api/auth/verify-email'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, code })
            });

            const data = await response.json();

            if (data.success) {
                if (data.token && data.user) {
                    this.saveSession(data.token, data.user);
                    this.updateUI();
                    if (window.cartSystem) {
                        window.cartSystem.loadCartFromServer();
                    }
                    this.showNotification('¡Email verificado exitosamente! Ya puedes realizar compras.');
                    document.getElementById('verificationModal')?.remove();
                } else {
                    if (this.currentUser) {
                        this.currentUser.verified = 1;
                        localStorage.setItem('authSession', JSON.stringify(this.currentUser));
                        this.updateUI();
                    }
                    this.showNotification('¡Email verificado exitosamente! Ahora puedes iniciar sesión.');
                    document.getElementById('verificationModal')?.remove();
                    if (!this.isAuthenticated()) {
                        this.showLoginModal();
                    }
                }
            } else {
                this.showNotification(data.message || 'Error al verificar email', 'error');
            }
        } catch (error) {
            console.error('Error en verificación:', error);
            this.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    async resendVerificationCode(email) {
        try {
            const response = await fetch(getApiUrl('/api/auth/resend-verification'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (data.success) {
                this.showNotification(data.message || 'Nuevo código enviado. Revisa tu email.');
            } else {
                this.showNotification(data.message || 'Error al reenviar código', 'error');
            }
        } catch (error) {
            console.error('Error al reenviar código:', error);
            this.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    logout() {
        this.clearLocalSession();
        this.updateUI();
        this.showNotification('Has cerrado sesión correctamente');

        // Solo limpiar estado local en UI: el carrito permanece persistido en la DB
        if (window.cartSystem) {
            window.cartSystem.resetLocalCart();
        }
    }

    updateUI() {
        const authButtons = document.getElementById('authButtons');
        const userInfo = document.getElementById('userInfo');
        const userName = document.getElementById('userName');
        const adminLink = document.getElementById('adminLink');
        const verifyAccountBtn = document.getElementById('verifyAccountBtn');

        const mobileAuthButtons = document.getElementById('mobileAuthButtons');
        const mobileUserInfo = document.getElementById('mobileUserInfo');
        const mobileUserName = document.getElementById('mobileUserName');
        const mobileAdminLink = document.getElementById('mobileAdminLink');
        const mobileVerifyAccountBtn = document.getElementById('mobileVerifyAccountBtn');

        if (this.currentUser) {
            if (authButtons) authButtons.style.display = 'none';
            if (userInfo) userInfo.style.display = 'flex';
            if (userName) userName.textContent = this.currentUser.name;
            if (adminLink) adminLink.style.display = this.currentUser.is_admin ? 'inline-block' : 'none';
            if (verifyAccountBtn) verifyAccountBtn.style.display = this.currentUser.verified ? 'none' : 'inline-block';

            if (mobileAuthButtons) mobileAuthButtons.style.display = 'none';
            if (mobileUserInfo) mobileUserInfo.style.display = 'flex';
            if (mobileUserName) mobileUserName.textContent = this.currentUser.name;
            if (mobileAdminLink) mobileAdminLink.style.display = this.currentUser.is_admin ? 'inline-block' : 'none';
            if (mobileVerifyAccountBtn) mobileVerifyAccountBtn.style.display = this.currentUser.verified ? 'none' : 'inline-block';
        } else {
            if (authButtons) authButtons.style.display = 'flex';
            if (userInfo) userInfo.style.display = 'none';
            if (adminLink) adminLink.style.display = 'none';
            if (verifyAccountBtn) verifyAccountBtn.style.display = 'none';

            if (mobileAuthButtons) mobileAuthButtons.style.display = 'flex';
            if (mobileUserInfo) mobileUserInfo.style.display = 'none';
            if (mobileAdminLink) mobileAdminLink.style.display = 'none';
            if (mobileVerifyAccountBtn) mobileVerifyAccountBtn.style.display = 'none';
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = 'notification';

        const bgColor = type === 'error' ? '#ff4444' : 'var(--accent-color)';
        const textColor = type === 'error' ? '#ffffff' : 'var(--bg-primary)';

        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background-color: ${bgColor};
            color: ${textColor};
            padding: 1rem 2rem;
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-lg);
            z-index: 5000;
            opacity: 0;
            transform: translateX(100px);
            font-family: 'Inter', sans-serif;
            font-weight: 600;
            max-width: 320px;
        `;

        notification.textContent = message;
        document.body.appendChild(notification);

        if (typeof gsap !== 'undefined') {
            gsap.to(notification, {
                opacity: 1,
                x: 0,
                duration: 0.5,
                ease: "power3.out"
            });

            setTimeout(() => {
                gsap.to(notification, {
                    opacity: 0,
                    x: 100,
                    duration: 0.3,
                    ease: "power3.in",
                    onComplete: () => notification.remove()
                });
            }, 3000);
        } else {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
            setTimeout(() => notification.remove(), 3000);
        }
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isAuthenticated() {
        return this.currentUser !== null && this.token !== null;
    }

    getToken() {
        return this.token;
    }
}

// ============================================
// SISTEMA DE CARRITO (FRONTEND)
// ============================================

class CartSystem {
    constructor(authSystem) {
        this.authSystem = authSystem;
        this.cart = [];
        this.summary = { subtotal: 0, itemsCount: 0, shippingCost: 0, total: 0 };
        this.config = { shippingThreshold: 2, shippingCost: 2000 };
        this.init();
    }

    init() {
        this.loadConfig();
        this.loadCartFromServer();
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('continueShoppingBtn')?.addEventListener('click', () => {
            this.resetCheckoutView();
            const cartModal = document.getElementById('cartModal');
            if (cartModal) cartModal.classList.remove('active');
        });
    }

    async loadConfig() {
        try {
            const response = await fetch(getApiUrl('/api/config'));
            const data = await response.json();
            if (data.success && data.config) {
                this.config = {
                    shippingThreshold: Number(data.config.shippingThreshold) || 2,
                    shippingCost: Number(data.config.shippingCost) || 2000
                };
                const banner = document.getElementById('cartShippingBanner');
                if (banner) {
                    banner.innerHTML = `<span>🚚</span> ¡Envío gratis llevando más de ${this.config.shippingThreshold} productos!`;
                }
                this.updateCartUI();
            }
        } catch (error) {
            console.warn('No se pudo cargar configuración de envío:', error);
        }
    }

    resetLocalCart() {
        this.cart = [];
        this.summary = { subtotal: 0, itemsCount: 0, shippingCost: 0, total: 0 };
        this.resetCheckoutView();
        this.updateCartUI();
    }

    resetCheckoutView() {
        const bodyView = document.getElementById('cartBodyView');
        const successView = document.getElementById('cartCheckoutSuccess');
        const title = document.getElementById('cartModalTitle');
        if (bodyView) bodyView.style.display = 'block';
        if (successView) successView.style.display = 'none';
        if (title) title.textContent = 'Tu Carrito';
    }

    async loadCartFromServer() {
        if (!this.authSystem.isAuthenticated()) {
            this.resetLocalCart();
            return;
        }

        try {
            const response = await fetch(getApiUrl('/api/orders/cart'), {
                headers: {
                    'Authorization': `Bearer ${this.authSystem.getToken()}`
                }
            });

            if (response.status === 401) {
                this.authSystem.handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (data.success) {
                this.cart = (data.cart || []).map(item => ({
                    id: item.product_id,
                    name: item.name,
                    price: Number(item.price) || 0,
                    image: item.image,
                    quantity: Number(item.quantity) || 0
                }));
                this.summary = data.summary || this.computeFallbackSummary();
                this.updateCartUI();
            }
        } catch (error) {
            console.error('Error al cargar carrito:', error);
        }
    }

    computeFallbackSummary() {
        const subtotal = this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const itemsCount = this.cart.reduce((total, item) => total + item.quantity, 0);
        const shippingCost = itemsCount === 0
            ? 0
            : (itemsCount > this.config.shippingThreshold ? 0 : this.config.shippingCost);
        return {
            subtotal,
            itemsCount,
            shippingCost,
            total: subtotal + shippingCost
        };
    }

    async addToCart(productId, quantity = 1) {
        const qty = Math.max(1, parseInt(quantity, 10) || 1);

        if (!this.authSystem.isAuthenticated()) {
            this.authSystem.showNotification('Debes iniciar sesión para agregar productos', 'error');
            this.authSystem.showLoginModal();
            return false;
        }

        if (!this.authSystem.currentUser?.verified) {
            this.authSystem.showNotification('Debes verificar tu email para agregar productos', 'error');
            if (this.authSystem.currentUser?.email) {
                this.authSystem.showVerificationModal(this.authSystem.currentUser.email);
            }
            return false;
        }

        try {
            const response = await fetch(getApiUrl('/api/orders/cart'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authSystem.getToken()}`
                },
                body: JSON.stringify({ productId, quantity: qty })
            });

            if (response.status === 401) {
                this.authSystem.handleUnauthorized();
                return false;
            }

            const data = await response.json();

            if (data.success) {
                await this.loadCartFromServer();
                this.showNotification(qty > 1 ? `Se agregaron ${qty} unidades al carrito` : 'Producto agregado al carrito');
                return true;
            } else {
                this.authSystem.showNotification(data.message || 'Error al agregar producto', 'error');
                return false;
            }
        } catch (error) {
            console.error('Error al agregar al carrito:', error);
            this.authSystem.showNotification('Error de conexión con el servidor', 'error');
            return false;
        }
    }

    async removeFromCart(productId) {
        try {
            const response = await fetch(getApiUrl(`/api/orders/cart/${productId}`), {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.authSystem.getToken()}`
                }
            });

            if (response.status === 401) {
                this.authSystem.handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (data.success) {
                await this.loadCartFromServer();
                this.showNotification('Producto eliminado del carrito');
            } else {
                this.authSystem.showNotification(data.message || 'Error al eliminar producto', 'error');
            }
        } catch (error) {
            console.error('Error al eliminar del carrito:', error);
            this.authSystem.showNotification('Error de conexión con el servidor', 'error');
        }
    }

    async updateQuantity(productId, change) {
        const item = this.cart.find(item => item.id === productId);
        if (!item) return;

        const newQuantity = item.quantity + change;

        if (newQuantity <= 0) {
            await this.removeFromCart(productId);
        } else {
            try {
                const response = await fetch(getApiUrl(`/api/orders/cart/${productId}`), {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.authSystem.getToken()}`
                    },
                    body: JSON.stringify({ quantity: newQuantity })
                });

                if (response.status === 401) {
                    this.authSystem.handleUnauthorized();
                    return;
                }

                const data = await response.json();

                if (data.success) {
                    await this.loadCartFromServer();
                } else {
                    this.authSystem.showNotification(data.message || 'Error al actualizar cantidad', 'error');
                }
            } catch (error) {
                console.error('Error al actualizar cantidad:', error);
                this.authSystem.showNotification('Error de conexión con el servidor', 'error');
            }
        }
    }

    getTotal() {
        return this.summary?.total ?? this.computeFallbackSummary().total;
    }

    getTotalItems() {
        return this.cart.reduce((total, item) => total + item.quantity, 0);
    }

    async clearCart() {
        try {
            const response = await fetch(getApiUrl('/api/orders/cart'), {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${this.authSystem.getToken()}`
                }
            });

            const data = await response.json();
            if (data.success) {
                this.resetLocalCart();
            }
        } catch (error) {
            console.error('Error al vaciar carrito:', error);
        }
    }

    updateCartUI() {
        const cartCount = document.getElementById('cartCount');
        const cartItems = document.getElementById('cartItems');
        const cartSubtotal = document.getElementById('cartSubtotal');
        const cartShipping = document.getElementById('cartShipping');
        const cartShippingHint = document.getElementById('cartShippingHint');
        const cartTotal = document.getElementById('cartTotal');

        const summary = this.cart.length > 0 && this.summary
            ? this.summary
            : this.computeFallbackSummary();

        if (cartCount) {
            cartCount.textContent = this.getTotalItems();
        }

        if (cartItems) {
            cartItems.innerHTML = '';

            if (this.cart.length === 0) {
                cartItems.innerHTML = '<p style="text-align: center; color: var(--text-tertiary); padding: 2rem;">Tu carrito está vacío</p>';
            } else {
                this.cart.forEach(item => {
                    const safeId = Number(item.id);
                    const cartItem = document.createElement('div');
                    cartItem.className = 'cart-item';
                    cartItem.innerHTML = `
                        <div class="cart-item-info">
                            <div class="cart-item-name">${escapeHtml(item.name)}</div>
                            <div class="cart-item-price">$${(Number(item.price) || 0).toFixed(2)}</div>
                        </div>
                        <div class="cart-item-quantity">
                            <button class="quantity-btn" data-id="${safeId}" data-action="decrease">-</button>
                            <span>${Number(item.quantity) || 0}</span>
                            <button class="quantity-btn" data-id="${safeId}" data-action="increase">+</button>
                        </div>
                        <button class="remove-item" data-id="${safeId}">&times;</button>
                    `;
                    cartItems.appendChild(cartItem);
                });

                cartItems.querySelectorAll('.quantity-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const productId = parseInt(e.target.dataset.id, 10);
                        const action = e.target.dataset.action;
                        this.updateQuantity(productId, action === 'increase' ? 1 : -1);
                    });
                });

                cartItems.querySelectorAll('.remove-item').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const productId = parseInt(e.target.dataset.id, 10);
                        this.removeFromCart(productId);
                    });
                });
            }
        }

        if (cartSubtotal) {
            cartSubtotal.textContent = `$${(Number(summary.subtotal) || 0).toFixed(2)}`;
        }
        if (cartShipping) {
            if (this.cart.length === 0) {
                cartShipping.textContent = '$0.00';
            } else {
                cartShipping.textContent = summary.shippingCost === 0
                    ? '¡GRATIS!'
                    : `$${(Number(summary.shippingCost) || 0).toFixed(2)}`;
            }
        }
        if (cartShippingHint) {
            if (this.cart.length === 0) {
                cartShippingHint.textContent = '';
            } else {
                const remaining = (this.config.shippingThreshold + 1) - (summary.itemsCount || 0);
                cartShippingHint.textContent = remaining > 0
                    ? `Agrega ${remaining} ${remaining === 1 ? 'producto más' : 'productos más'} para obtener envío gratis`
                    : '¡Tu pedido califica para envío gratis!';
            }
        }
        if (cartTotal) {
            cartTotal.textContent = `$${(Number(summary.total) || 0).toFixed(2)}`;
        }
    }

    showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: var(--accent-color);
            color: var(--bg-primary);
            padding: 1rem 2rem;
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-lg);
            z-index: 4000;
            opacity: 0;
            transform: translateX(100px);
            font-family: 'Inter', sans-serif;
            font-weight: 600;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        if (typeof gsap !== 'undefined') {
            gsap.to(notification, {
                opacity: 1,
                x: 0,
                duration: 0.5,
                ease: "power3.out"
            });

            setTimeout(() => {
                gsap.to(notification, {
                    opacity: 0,
                    x: 100,
                    duration: 0.3,
                    ease: "power3.in",
                    onComplete: () => notification.remove()
                });
            }, 3000);
        } else {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
            setTimeout(() => notification.remove(), 3000);
        }
    }

    async checkout() {
        if (!this.authSystem.isAuthenticated()) {
            this.authSystem.showNotification('Debes iniciar sesión para completar tu compra', 'error');
            this.authSystem.showLoginModal();
            return;
        }

        if (!this.authSystem.currentUser?.verified) {
            this.authSystem.showNotification('Debes verificar tu email para completar tu compra', 'error');
            if (this.authSystem.currentUser?.email) {
                this.authSystem.showVerificationModal(this.authSystem.currentUser.email);
            }
            return;
        }

        if (this.cart.length === 0) {
            this.showNotification('Tu carrito está vacío');
            return;
        }

        const checkoutBtn = document.getElementById('checkoutBtn');
        if (checkoutBtn) {
            checkoutBtn.disabled = true;
            checkoutBtn.textContent = 'Procesando...';
        }

        try {
            const response = await fetch(getApiUrl('/api/orders/checkout'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.authSystem.getToken()}`
                }
            });

            if (response.status === 401) {
                this.authSystem.handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (data.success) {
                const order = data.order;
                const user = this.authSystem.getCurrentUser();
                const safeUrl = sanitizeWhatsAppUrl(order.whatsappUrl);
                const shippingText = order.shippingCost === 0
                    ? '¡GRATIS!'
                    : `$${(Number(order.shippingCost) || 0).toFixed(2)}`;

                const userEl = document.getElementById('confirmedUserName');
                const orderIdEl = document.getElementById('confirmedOrderId');
                const subEl = document.getElementById('confirmedSubtotal');
                const shipEl = document.getElementById('confirmedShipping');
                const totEl = document.getElementById('confirmedTotal');
                const linkEl = document.getElementById('whatsappOrderLink');
                const bodyView = document.getElementById('cartBodyView');
                const successView = document.getElementById('cartCheckoutSuccess');
                const modalTitle = document.getElementById('cartModalTitle');

                if (userEl) userEl.textContent = user?.name || '';
                if (orderIdEl) orderIdEl.textContent = order.id;
                if (subEl) subEl.textContent = `$${(Number(order.subtotal) || 0).toFixed(2)}`;
                if (shipEl) shipEl.textContent = shippingText;
                if (totEl) totEl.textContent = `$${(Number(order.total) || 0).toFixed(2)}`;
                if (linkEl) linkEl.href = safeUrl;

                if (bodyView) bodyView.style.display = 'none';
                if (successView) successView.style.display = 'block';
                if (modalTitle) modalTitle.textContent = 'Pedido Realizado';

                this.cart = [];
                this.summary = { subtotal: 0, itemsCount: 0, shippingCost: 0, total: 0 };
                this.updateCartUI();

                if (safeUrl !== '#') {
                    window.open(safeUrl, '_blank', 'noopener,noreferrer');
                }
            } else {
                this.authSystem.showNotification(data.message || 'Error al procesar la orden', 'error');
            }
        } catch (error) {
            console.error('Error en checkout:', error);
            this.authSystem.showNotification('Error de conexión con el servidor', 'error');
        } finally {
            if (checkoutBtn) {
                checkoutBtn.disabled = false;
                checkoutBtn.textContent = 'Proceder al Pago';
            }
        }
    }
}

// ============================================
// INICIALIZAR SISTEMAS
// ============================================

let authSystem;
let cartSystem;

document.addEventListener('DOMContentLoaded', () => {
    authSystem = new AuthSystem();
    cartSystem = new CartSystem(authSystem);

    window.authSystem = authSystem;
    window.cartSystem = cartSystem;
});
