// ===== PAGE CONFIGURATION =====
const pages = {
    dashboard: { title: 'Dashboard', file: 'dashboard.html' },
    incoming: { title: 'Surat Masuk', file: 'incoming-mail.html' },
    archive: { title: 'Arsip', file: 'archive.html' },
    riwayat: { title: 'Riwayat Disposisi', file: 'riwayat.html' },
    rekap: { title: 'Rekap Disposisi', file: 'rekap.html' },
    info: { title: 'Info Aplikasi', file: 'info.html' },
    about: { title: 'About Aplikasi', file: 'about.html' },
    profile: { title: 'Profil', file: 'profile.html' },
    'surat-baru': { title: 'Surat Baru', file: 'surat-baru.html' },
    'edit-profile': { title: 'Edit Profil', file: 'edit-profile.html' },
    'ganti-password': { title: 'Ganti Password', file: 'ganti-password.html' }
};

let currentPage = 'dashboard';

// ===== INIT =====
document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    const page = getUrlParam('page') || 'dashboard';
    navigateTo(page);
    updateUserInfo();
    updateBadges();
});

// ===== NAVIGATE =====
function navigateTo(page) {
    if (!pages[page]) page = 'dashboard';
    currentPage = page;
    
    const url = new URL(window.location);
    url.searchParams.set('page', page);
    window.history.pushState({}, '', url);
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });
    
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = pages[page].title;
    
    loadPage(page);
    closeSidebar();
}

// ===== LOAD PAGE =====
function loadPage(page) {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
        <div style="text-align:center;padding:3rem;">
            <i class="fas fa-spinner fa-spin" style="font-size:2rem;color:#667eea;"></i>
            <p style="margin-top:1rem;color:#6c7a8a;">Memuat ${pages[page].title}...</p>
        </div>
    `;
    
    fetch(`pages/${pages[page].file}`)
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.text();
        })
        .then(html => {
            content.innerHTML = html;
            
            // Execute scripts
            const scripts = content.querySelectorAll('script');
            scripts.forEach(script => {
                const newScript = document.createElement('script');
                newScript.textContent = script.textContent;
                document.body.appendChild(newScript);
                script.remove();
            });
            
            updateBadges();
            
            // Call page-specific functions
            setTimeout(() => {
                switch(page) {
                    case 'dashboard':
                        if (typeof renderDashboard === 'function') renderDashboard();
                        break;
                    case 'incoming':
                        if (typeof renderIncomingMail === 'function') renderIncomingMail();
                        break;
                    case 'archive':
                        if (typeof renderArchive === 'function') renderArchive();
                        break;
                    case 'riwayat':
                        if (typeof renderRiwayat === 'function') renderRiwayat();
                        break;
                    case 'rekap':
                        if (typeof initRekap === 'function') initRekap();
                        break;
                    case 'info':
                        if (typeof renderInfo === 'function') renderInfo();
                        break;
                    case 'profile':
                        if (typeof renderProfile === 'function') renderProfile();
                        break;
                    case 'surat-baru':
                        if (typeof initSuratBaru === 'function') initSuratBaru();
                        break;
                    case 'edit-profile':
                        if (typeof initEditProfile === 'function') initEditProfile();
                        break;
                    case 'ganti-password':
                        if (typeof initGantiPassword === 'function') initGantiPassword();
                        break;
                }
            }, 200);
        })
        .catch(error => {
            content.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Gagal Memuat Halaman</h3>
                    <p>${error.message}</p>
                    <button class="btn btn-primary" onclick="navigateTo('dashboard')" style="margin-top:1rem;">
                        <i class="fas fa-home"></i> Kembali ke Dashboard
                    </button>
                </div>
            `;
        });
}

// ===== SIDEBAR =====
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    let overlay = document.querySelector('.sidebar-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        overlay.onclick = closeSidebar;
        document.body.appendChild(overlay);
    }
    overlay.classList.toggle('show');
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) overlay.classList.remove('show');
}

// ===== BADGES =====
function updateBadges() {
    const data = getMailData();
    const mb = document.getElementById('mailBadge');
    if (mb) {
        mb.textContent = data.incoming?.length || 0;
        mb.style.display = data.incoming?.length > 0 ? 'inline' : 'none';
    }
    const ab = document.getElementById('archiveBadge');
    if (ab) {
        ab.textContent = data.archive?.length || 0;
        ab.style.display = data.archive?.length > 0 ? 'inline' : 'none';
    }
}

// ===== TOAST =====
function showToast(message, type = 'info') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i><span>${message}</span>`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ===== MODAL =====
function showModal(title, content, onConfirm) {
    const overlay = document.getElementById('modalOverlay');
    const container = document.getElementById('modalContainer');
    
    container.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-title">
                    <i class="fas fa-exclamation-triangle" style="color:#ffc107;"></i>
                    <span>${title}</span>
                </div>
                <button class="modal-close" onclick="closeModal()">&times;</button>
            </div>
            <div>${content}</div>
            ${onConfirm ? `
                <div style="display:flex;gap:0.8rem;justify-content:flex-end;margin-top:1.5rem;padding-top:1.5rem;border-top:1px solid #e9edf4;">
                    <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
                    <button class="btn btn-primary" id="modalConfirmBtn">Konfirmasi</button>
                </div>
            ` : ''}
        </div>
    `;
    
    overlay.classList.add('show');
    container.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    if (onConfirm) {
        document.getElementById('modalConfirmBtn').onclick = () => {
            onConfirm();
            closeModal();
        };
    }
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
    document.getElementById('modalContainer').classList.remove('show');
    document.body.style.overflow = '';
}

// ===== UTILITY =====
function getUrlParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}

function formatDate(dateString) {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function getMailData() {
    let data;
    try {
        const stored = localStorage.getItem('mailData');
        data = stored ? JSON.parse(stored) : { incoming: [], archive: [] };
    } catch (e) {
        data = { incoming: [], archive: [] };
    }
    // Lengkapi data lama dengan field baru (tipe, nomor disposisi, kode arsip) sekali saja
    if (typeof migrateMailData === 'function' && migrateMailData(data)) {
        localStorage.setItem('mailData', JSON.stringify(data));
    }
    return data;
}

function saveMailData(data) {
    localStorage.setItem('mailData', JSON.stringify(data));
    updateBadges();
}

function getCurrentUser() {
    const stored = localStorage.getItem('userData');
    return stored ? JSON.parse(stored) : null;
}

function updateUserInfo() {
    const user = getCurrentUser();
    const nameEl = document.getElementById('sidebarName');
    const roleEl = document.getElementById('sidebarRole');
    if (user) {
        if (nameEl) nameEl.textContent = user.name || user.username || 'User';
        if (roleEl) roleEl.textContent = user.isAdmin ? 'Admin' : 'User';
    }
}

// ===== HANDLE BROWSER BACK =====
window.addEventListener('popstate', function() {
    navigateTo(getUrlParam('page') || 'dashboard');
});
// Tambahkan fungsi ini di js/app.js
function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}