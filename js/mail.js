// ===== MAIL MANAGEMENT =====

function addMail(mail) {
    const data = getMailData();
    const tanggal = mail.tanggal || new Date().toISOString().split('T')[0];
    const year = new Date(tanggal).getFullYear();
    const newMail = {
        id: Date.now(),
        nomor: generateNomorSurat(tanggal),
        tanggal: tanggal,
        pengirim: mail.pengirim,
        perihal: mail.perihal,
        status: mail.status || 'belum dibaca',
        ttd: false,
        selesai: false,
        ttdDate: null,
        selesaiDate: null,
        isi: mail.isi || '',
        tujuan: mail.tujuan || '-',
        tipe: TIPE_SURAT[mail.tipe] ? mail.tipe : 'C',
        disposisiYear: year,
        disposisiSeq: nextDisposisiSeq(data, year),
        kodeArsip: mail.kodeArsip || '',
        lokasiArsip: mail.lokasiArsip || ''
    };

    data.incoming.unshift(newMail);
    saveMailData(data);
    addLog(newMail, 'Surat dibuat', `Tipe ${newMail.tipe} (${TIPE_SURAT[newMail.tipe].wilayah}), pengirim: ${newMail.pengirim}`);
    if (typeof renderIncomingMail === 'function') renderIncomingMail();
    if (typeof updateBadges === 'function') updateBadges();
    return newMail;
}

// ===== TANDA TANGANI SURAT =====
function tandaTanganiSurat(id) {
    showModal('Tanda Tangani Surat', 
        `<div style="text-align:center;padding:0.5rem 0;">
            <i class="fas fa-pen-fancy" style="font-size:3rem;color:#667eea;margin-bottom:1rem;"></i>
            <p style="color:var(--text-secondary);margin-bottom:1.5rem;">Anda akan menandatangani surat ini secara elektronik.</p>
            <div style="background:#f8faff;padding:1rem;border-radius:12px;border:2px dashed #667eea;margin-bottom:1rem;">
                <p style="font-weight:600;font-size:0.9rem;">Konfirmasi Tanda Tangan</p>
                <p style="font-size:0.8rem;color:var(--text-secondary);">Dengan menandatangani, Anda menyatakan bahwa surat ini telah diverifikasi.</p>
            </div>
            <div style="display:flex;gap:0.8rem;justify-content:center;flex-wrap:wrap;">
                <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
                <button class="btn btn-primary" id="ttdConfirmBtn" style="background:linear-gradient(135deg,#43e97b,#38f9d7);">
                    <i class="fas fa-pen"></i> Tanda Tangani
                </button>
            </div>
        </div>`,
        null
    );
    
    // Override confirm button
    setTimeout(() => {
        const confirmBtn = document.getElementById('ttdConfirmBtn');
        if (confirmBtn) {
            confirmBtn.onclick = function() {
                closeModal();
                prosesTandaTangani(id);
            };
        }
    }, 100);
}

function prosesTandaTangani(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (mail) {
        mail.ttd = true;
        mail.ttdDate = new Date().toISOString();
        mail.status = 'sudah dibaca';
        saveMailData(data);
        addLog(mail, 'Ditandatangani / didisposisikan', 'Tanda tangan elektronik');
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        if (typeof updateBadges === 'function') updateBadges();
        showToast('✅ Surat berhasil ditandatangani!', 'success');
        
        // Tambahkan notifikasi
        tambahNotifikasi('Tanda Tangan Elektronik', `Surat ${mail.nomor} telah ditandatangani secara elektronik oleh Admin`);
    }
}

// ===== TANDAI SELESAI =====
function tandaiSelesai(id) {
    showModal('Tandai Selesai', 
        `<div style="text-align:center;padding:0.5rem 0;">
            <i class="fas fa-check-circle" style="font-size:3rem;color:#43e97b;margin-bottom:1rem;"></i>
            <p style="color:var(--text-secondary);margin-bottom:1.5rem;">Apakah surat ini sudah selesai diproses?</p>
            <div style="background:#f0fdf4;padding:1rem;border-radius:12px;border:2px solid #43e97b;margin-bottom:1rem;">
                <p style="font-weight:600;font-size:0.9rem;color:#155724;">Surat akan ditandai sebagai SELESAI</p>
                <p style="font-size:0.8rem;color:#155724;">Status akan berubah menjadi "Selesai"</p>
            </div>
            <div style="display:flex;gap:0.8rem;justify-content:center;flex-wrap:wrap;">
                <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
                <button class="btn btn-primary" id="selesaiConfirmBtn" style="background:linear-gradient(135deg,#43e97b,#38f9d7);">
                    <i class="fas fa-check"></i> Tandai Selesai
                </button>
            </div>
        </div>`,
        null
    );
    
    setTimeout(() => {
        const confirmBtn = document.getElementById('selesaiConfirmBtn');
        if (confirmBtn) {
            confirmBtn.onclick = function() {
                closeModal();
                prosesTandaiSelesai(id);
            };
        }
    }, 100);
}

function prosesTandaiSelesai(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (mail) {
        mail.selesai = true;
        mail.selesaiDate = new Date().toISOString();
        mail.status = 'selesai';
        saveMailData(data);
        addLog(mail, 'Ditandai selesai', '');
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        if (typeof updateBadges === 'function') updateBadges();
        showToast('✅ Surat ditandai sebagai SELESAI!', 'success');
        
        tambahNotifikasi('Surat Selesai', `Surat ${mail.nomor} telah selesai diproses`);
    }
}

// ===== BATAL TTD =====
function batalTandaTangani(id) {
    showModal('Batalkan Tanda Tangan', 
        `<div style="text-align:center;padding:0.5rem 0;">
            <i class="fas fa-exclamation-triangle" style="font-size:3rem;color:#ffc107;margin-bottom:1rem;"></i>
            <p style="color:var(--text-secondary);margin-bottom:1rem;">Apakah Anda yakin ingin membatalkan tanda tangan surat ini?</p>
            <div style="display:flex;gap:0.8rem;justify-content:center;flex-wrap:wrap;">
                <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
                <button class="btn btn-danger" id="batalTtdConfirmBtn">Batalkan TTD</button>
            </div>
        </div>`,
        null
    );
    
    setTimeout(() => {
        const confirmBtn = document.getElementById('batalTtdConfirmBtn');
        if (confirmBtn) {
            confirmBtn.onclick = function() {
                closeModal();
                prosesBatalTandaTangani(id);
            };
        }
    }, 100);
}

function prosesBatalTandaTangani(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (mail) {
        mail.ttd = false;
        mail.ttdDate = null;
        if (mail.status === 'sudah dibaca') {
            mail.status = 'belum dibaca';
        }
        saveMailData(data);
        addLog(mail, 'Tanda tangan dibatalkan', '');
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        if (typeof updateBadges === 'function') updateBadges();
        showToast('❌ Tanda tangan dibatalkan', 'warning');
    }
}

// ===== BATAL SELESAI =====
function batalSelesai(id) {
    showModal('Batalkan Status Selesai', 
        `<div style="text-align:center;padding:0.5rem 0;">
            <i class="fas fa-undo" style="font-size:3rem;color:#ffc107;margin-bottom:1rem;"></i>
            <p style="color:var(--text-secondary);margin-bottom:1rem;">Kembalikan status surat menjadi "Sudah Dibaca"?</p>
            <div style="display:flex;gap:0.8rem;justify-content:center;flex-wrap:wrap;">
                <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
                <button class="btn btn-warning" id="batalSelesaiConfirmBtn">Kembalikan</button>
            </div>
        </div>`,
        null
    );
    
    setTimeout(() => {
        const confirmBtn = document.getElementById('batalSelesaiConfirmBtn');
        if (confirmBtn) {
            confirmBtn.onclick = function() {
                closeModal();
                prosesBatalSelesai(id);
            };
        }
    }, 100);
}

function prosesBatalSelesai(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (mail) {
        mail.selesai = false;
        mail.selesaiDate = null;
        mail.status = 'sudah dibaca';
        saveMailData(data);
        addLog(mail, 'Status selesai dibatalkan', '');
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        if (typeof updateBadges === 'function') updateBadges();
        showToast('Status selesai dibatalkan', 'info');
    }
}

// ===== NOTIFIKASI =====
function tambahNotifikasi(title, message) {
    let notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
    notifications.unshift({
        id: Date.now(),
        title: title,
        message: message,
        time: new Date().toISOString(),
        read: false,
        type: 'success'
    });
    localStorage.setItem('notifications', JSON.stringify(notifications));
    if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
}

// ===== ARSIPKAN (dengan kode arsip & lokasi simpan) =====
function archiveFormHtml(mail, withNote) {
    const data = getMailData();
    const all = [...data.incoming, ...data.archive];
    const kodeList = [...new Set(all.map(m => m.kodeArsip).filter(Boolean))];
    const lokList = [...new Set(all.map(m => m.lokasiArsip).filter(Boolean))];
    return `
        <p style="color:var(--text-secondary);margin-bottom:1rem;font-size:0.9rem;">
            ${withNote ? `Surat <strong>${esc(mail.nomor)}</strong> akan dipindahkan ke arsip. ` : ''}Tentukan kode arsip dan tempat penyimpanan surat fisik.
        </p>
        <div style="display:grid;gap:0.9rem;text-align:left;">
            <div>
                <label style="font-weight:600;font-size:0.85rem;">Kode Arsip <span style="color:#f5576c;">*</span></label>
                <input type="text" class="form-control" id="arsipKode" list="kodeArsipList" value="${esc(mail.kodeArsip)}" placeholder="Contoh: ARS-2026-001">
                <datalist id="kodeArsipList">${kodeList.map(k => `<option value="${esc(k)}">`).join('')}</datalist>
            </div>
            <div>
                <label style="font-weight:600;font-size:0.85rem;">Lokasi Simpan (rak / lemari / box)</label>
                <input type="text" class="form-control" id="arsipLokasi" list="lokasiArsipList" value="${esc(mail.lokasiArsip)}" placeholder="Contoh: Lemari 2 - Rak B - Map 5">
                <datalist id="lokasiArsipList">${lokList.map(k => `<option value="${esc(k)}">`).join('')}</datalist>
            </div>
        </div>`;
}

function archiveMail(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (!mail) return;
    showModal('Arsipkan Surat', archiveFormHtml(mail, true) + `
        <div style="display:flex;gap:0.8rem;justify-content:flex-end;margin-top:1.5rem;">
            <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
            <button class="btn btn-primary" id="arsipConfirmBtn"><i class="fas fa-archive"></i> Arsipkan</button>
        </div>`, null);
    document.getElementById('arsipConfirmBtn').onclick = function () {
        const kode = document.getElementById('arsipKode').value.trim();
        const lokasi = document.getElementById('arsipLokasi').value.trim();
        if (!kode) {
            showToast('Kode arsip wajib diisi', 'error');
            document.getElementById('arsipKode').style.borderColor = '#f5576c';
            return;
        }
        const d = getMailData();
        const idx = d.incoming.findIndex(m => m.id === id);
        if (idx === -1) return;
        const item = d.incoming.splice(idx, 1)[0];
        item.kodeArsip = kode;
        item.lokasiArsip = lokasi;
        item.archiveDate = new Date().toISOString().split('T')[0];
        d.archive.unshift(item);
        saveMailData(d);
        addLog(item, 'Diarsipkan', `Kode arsip: ${kode}${lokasi ? ' · Lokasi: ' + lokasi : ''}`);
        closeModal();
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        showToast('Surat dipindahkan ke arsip 📦', 'success');
    };
}

// Ubah kode arsip / lokasi simpan tanpa memindahkan surat
function editInfoArsip(id) {
    const data = getMailData();
    const list = data.incoming.find(m => m.id === id) ? 'incoming' : 'archive';
    const mail = data[list].find(m => m.id === id);
    if (!mail) return;
    showModal('Kode Arsip & Lokasi', archiveFormHtml(mail, false) + `
        <div style="display:flex;gap:0.8rem;justify-content:flex-end;margin-top:1.5rem;">
            <button class="btn btn-secondary" onclick="closeModal()">Batal</button>
            <button class="btn btn-primary" id="arsipSaveBtn"><i class="fas fa-save"></i> Simpan</button>
        </div>`, null);
    document.getElementById('arsipSaveBtn').onclick = function () {
        const d = getMailData();
        const m = d[list].find(x => x.id === id);
        if (!m) return;
        m.kodeArsip = document.getElementById('arsipKode').value.trim();
        m.lokasiArsip = document.getElementById('arsipLokasi').value.trim();
        saveMailData(d);
        addLog(m, 'Kode arsip diperbarui', `Kode: ${m.kodeArsip || '-'} · Lokasi: ${m.lokasiArsip || '-'}`);
        closeModal();
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        if (typeof renderArchive === 'function') renderArchive();
        showToast('Info arsip disimpan', 'success');
    };
}

// ===== HAPUS =====
function deleteMail(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (!mail) return;
    showModal('Hapus Surat', `<p>⚠️ Hapus surat <strong>${esc(mail.nomor)}</strong>? Riwayatnya tetap tersimpan di log.</p>`, () => {
        const d = getMailData();
        d.incoming = d.incoming.filter(m => m.id !== id);
        saveMailData(d);
        addLog(mail, 'Surat dihapus', '');
        if (typeof renderIncomingMail === 'function') renderIncomingMail();
        showToast('Surat dihapus 🗑️', 'success');
    });
}
