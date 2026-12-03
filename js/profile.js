// Render profil
function renderProfile() {
  const profileHTML = `
    <div class="card">
      <div class="card-title"><i class="fas fa-user-circle"></i> Profil Admin</div>
      <div class="profile-container">
        <div class="profile-avatar">
          <img src="assets/images/avatar-default.png" alt="Avatar" id="avatarPreview">
          <button onclick="uploadAvatar()" class="btn btn-secondary">
            <i class="fas fa-camera"></i> Ganti Foto
          </button>
        </div>
        <div class="profile-info">
          <div class="form-group">
            <label>Username</label>
            <input type="text" value="admin" disabled>
          </div>
          <div class="form-group">
            <label>Nama Lengkap</label>
            <input type="text" id="fullName" value="Administrator" 
                   onchange="updateProfile('fullName', this.value)">
          </div>
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="email" value="admin@mailflow.com"
                   onchange="updateProfile('email', this.value)">
          </div>
          <div class="form-group">
            <label>Role</label>
            <input type="text" value="Super Admin" disabled>
          </div>
          <button onclick="changePassword()" class="btn btn-warning">
            <i class="fas fa-key"></i> Ganti Password
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.getElementById('profile').innerHTML = profileHTML;
}

// Update profil
function updateProfile(field, value) {
  const profile = JSON.parse(localStorage.getItem('adminProfile') || '{}');
  profile[field] = value;
  localStorage.setItem('adminProfile', JSON.stringify(profile));
  showNotification('Profil berhasil diperbarui!');
}

// Upload avatar
function uploadAvatar() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = function(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        document.getElementById('avatarPreview').src = e.target.result;
        localStorage.setItem('adminAvatar', e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };
  input.click();
}