// ===== HALAMAN ARSIP =====
var arsipData = [];
var tahunArsip = 'all';

function renderArchive() {
    const tbody = document.getElementById('archiveList');
    if (!tbody) return;

    const data = getMailData();
    arsipData = data.archive || [];
    document.getElementById('arsipTotal').textContent = arsipData.length;

    const now = new Date();
    document.getElementById('arsipBulanIni').textContent = arsipData.filter(m => {
        const d = new Date(m.archiveDate);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    if (arsipData.length > 0) {
        const last = [...arsipData].sort((a, b) => new Date(b.archiveDate) - new Date(a.archiveDate))[0];
        document.getElementById('arsipTerakhir').textContent = formatDate(last.archiveDate);
    } else {
        document.getElementById('arsipTerakhir').textContent = '-';
    }

    const input = document.getElementById('searchArsip');
    const term = input ? input.value.toLowerCase().trim() : '';
    const sel = document.getElementById('tahunArsip');
    if (sel) {
        const years = arsipData.map(mailYear);
        if (tahunArsip !== 'all' && !years.includes(parseInt(tahunArsip, 10))) tahunArsip = 'all';
        sel.innerHTML = yearOptionsHtml(years, tahunArsip);
    }
    const list = arsipData
        .filter(m => tahunArsip === 'all' || String(mailYear(m)) === String(tahunArsip))
        .filter(m => matchSearch(m, term));

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="12" class="empty-state"><i class="fas ${term ? 'fa-search' : 'fa-archive'}"></i><p>${term ? 'Tidak ditemukan' : 'Arsip kosong'}</p></td></tr>`;
        return;
    }

    tbody.innerHTML = list.map((mail, i) => `<tr>
        <td>${i + 1}</td>
        <td><span class="disposisi-code">${esc(formatDisposisi(mail))}</span></td>
        <td><strong>${esc(mail.nomor)}</strong></td>
        <td>${formatDate(mail.tanggal)}</td>
        <td>${esc(mail.pengirim)}</td>
        <td>${esc(mail.perihal)}</td>
        <td>${tipeBadge(mail.tipe)}</td>
        <td>${mail.kodeArsip ? `<span class="arsip-code">${esc(mail.kodeArsip)}</span>` : '-'}</td>
        <td>${esc(mail.lokasiArsip) || '-'}</td>
        <td>${mail.ttd ? '✓' : '✗'}</td>
        <td>${formatDate(mail.archiveDate)}</td>
        <td>
            <div style="display:flex;gap:0.3rem;">
                <button class="btn btn-sm btn-secondary" onclick="editInfoArsip(${mail.id})" title="Ubah kode arsip / lokasi"><i class="fas fa-pen"></i></button>
                <button class="btn btn-sm btn-success" onclick="restoreMail(${mail.id})" title="Kembalikan"><i class="fas fa-undo"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteArsipPermanent(${mail.id})" title="Hapus permanen"><i class="fas fa-trash"></i></button>
            </div>
        </td>
    </tr>`).join('');
}

function setTahunArsip(t) {
    tahunArsip = t;
    renderArchive();
}

function searchArsip() {
    renderArchive();
}

function restoreMail(id) {
    showModal('Kembalikan Surat', '<p>Kembalikan surat ini dari arsip?</p>', () => {
        const data = getMailData();
        const index = data.archive.findIndex(m => m.id === id);
        if (index !== -1) {
            const mail = data.archive.splice(index, 1)[0];
            delete mail.archiveDate;
            data.incoming.unshift(mail);
            saveMailData(data);
            addLog(mail, 'Dikembalikan dari arsip', '');
            renderArchive();
            showToast('Surat dikembalikan dari arsip 📤', 'success');
        }
    });
}

function clearArchive() {
    const data = getMailData();
    if (!data.archive || data.archive.length === 0) {
        showToast('Arsip sudah kosong', 'warning');
        return;
    }
    showModal('Kosongkan Arsip', `<p>⚠️ Hapus semua ${data.archive.length} arsip?</p>`, () => {
        const d = getMailData();
        d.archive.forEach(m => addLog(m, 'Arsip dihapus permanen', ''));
        d.archive = [];
        saveMailData(d);
        renderArchive();
        showToast('Semua arsip dihapus 🗑️', 'success');
    });
}

function deleteArsipPermanent(id) {
    showModal('Hapus Permanen', '<p>⚠️ Surat akan dihapus permanen!</p>', () => {
        const data = getMailData();
        const mail = data.archive.find(m => m.id === id);
        data.archive = data.archive.filter(m => m.id !== id);
        saveMailData(data);
        if (mail) addLog(mail, 'Arsip dihapus permanen', '');
        renderArchive();
        showToast('Surat dihapus permanen 🗑️', 'success');
    });
}
