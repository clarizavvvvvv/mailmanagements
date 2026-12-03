const ADMIN_CREDENTIALS = {
    username: 'admin',
    password: 'admin123'
};

function checkAuth() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    if (!isLoggedIn || isLoggedIn !== 'true') {
        if (!window.location.pathname.includes('login.html')) {
            window.location.href = 'pages/login.html';
        }
        return false;
    }
    return true;
}

function handleLogout() {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        sessionStorage.clear();
        localStorage.removeItem('userData');
        showToast('Anda telah logout', 'success');
        setTimeout(() => {
            window.location.href = 'pages/login.html';
        }, 500);
    }
}
// Tambahkan di js/auth.js
function updateNotificationBadge() {
    const stored = localStorage.getItem('notifications');
    let notifications = stored ? JSON.parse(stored) : [];
    const unread = notifications.filter(n => !n.read).length;
    
    const badge = document.getElementById('notifBadge');
    if (badge) {
        badge.textContent = unread;
        badge.style.display = unread > 0 ? 'inline' : 'none';
        badge.style.background = unread > 0 ? '#f5576c' : '#43e97b';
    }
}