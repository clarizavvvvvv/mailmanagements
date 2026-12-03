// ===== HALAMAN SURAT MASUK =====
// (dipindah dari incoming-mail.html agar tidak error saat halaman dibuka berulang)

var currentFilter = 'all';
var currentTipe = 'all';
var currentTahun = 'all';

function matchSearch(mail, term) {
    if (!term) return true;
    const t = TIPE_SURAT[mail.tipe] || TIPE_SURAT.C;
    const haystack = [
        mail.nomor, formatDisposisi(mail), mail.pengirim, mail.perihal, mail.tujuan, mail.isi,
        mail.kodeArsip, mail.lokasiArsip, t.label, t.wilayah, mail.status
    ].join(' ').toLowerCase();
    // Semua kata kunci harus cocok
    return term.split(/\s+/).every(w => haystack.includes(w));
}

function renderIncomingMail() {
    const tbody = document.getElementById('incomingMailList');
    if (!tbody) return; // halaman lain sedang aktif

    const data = getMailData();
    const allMails = data.incoming || [];

    // Dropdown tahun (diperbarui tiap render, berdasarkan tahun surat)
    const tahunSel = document.getElementById('tahunFilter');
    if (tahunSel) {
        const years = allMails.map(mailYear);
        if (currentTahun !== 'all' && !years.includes(parseInt(currentTahun, 10))) currentTahun = 'all';
        tahunSel.innerHTML = yearOptionsHtml(years, currentTahun);
    }
    const mails = currentTahun === 'all' ? allMails : allMails.filter(m => String(mailYear(m)) === String(currentTahun));

    document.getElementById('totalMailStat').textContent = mails.length;
    document.getElementById('unreadMailStat').textContent = mails.filter(m => m.status === 'belum dibaca').length;
    document.getElementById('ttdMailStat').textContent = mails.filter(m => m.ttd).length;
    document.getElementById('selesaiMailStat').textContent = mails.filter(m => m.selesai).length;

    // Dropdown tipe (isi sekali)
    const tipeSel = document.getElementById('tipeFilter');
    if (tipeSel) {
        if (!tipeSel.options.length) tipeSel.innerHTML = tipeOptionsHtml(currentTipe, true);
        tipeSel.value = currentTipe;
    }

    const input = document.getElementById('searchMail');
    const term = input ? input.value.toLowerCase().trim() : '';

    let filtered = [...mails];
    if (currentFilter === 'belum') {
        filtered = filtered.filter(m => m.status === 'belum dibaca');
    } else if (currentFilter === 'ttd') {
        filtered = filtered.filter(m => m.ttd === true);
    } else if (currentFilter === 'selesai') {
        filtered = filtered.filter(m => m.selesai === true);
    }
    if (currentTipe !== 'all') filtered = filtered.filter(m => m.tipe === currentTipe);
    filtered = filtered.filter(m => matchSearch(m, term));

    updateFilterButtons();

    if (filtered.length === 0) {
        const icon = term ? 'fa-search' : 'fa-inbox';
        tbody.innerHTML = `<tr><td colspan="11" class="empty-state"><i class="fas ${icon}"></i><p>${term ? 'Tidak ditemukan' : 'Tidak ada surat'}</p></td></tr>`;
        return;
    }

    let html = '';
    filtered.forEach((mail, i) => {
        let statusClass = mail.status === 'belum dibaca' ? 'belum' : mail.status === 'selesai' ? 'selesai' : 'sudah';
        if (mail.ttd && mail.status !== 'selesai') statusClass = 'ttd';

        const ttdClass = mail.ttd ? 'done' : 'pending';
        const selesaiClass = mail.selesai ? 'done' : 'pending';

        html += `<tr>
            <td>${i + 1}</td>
            <td><span class="disposisi-code">${esc(formatDisposisi(mail))}</span></td>
            <td><strong>${esc(mail.nomor)}</strong></td>
            <td>${formatDate(mail.tanggal)}</td>
            <td>${esc(mail.pengirim)}</td>
            <td>${esc(mail.perihal)}</td>
            <td>${tipeBadge(mail.tipe)}</td>
            <td>${mail.kodeArsip ? `<span class="arsip-code">${esc(mail.kodeArsip)}</span>` : '<span style="color:var(--text-light);">-</span>'}</td>
            <td><span class="status-badge ${statusClass}">${mail.status === 'selesai' ? 'Selesai' : esc(mail.status)}</span></td>
            <td>
                <span class="ttd-indicator ${ttdClass}">
                    <i class="fas ${mail.ttd ? 'fa-check-circle' : 'fa-circle'}"></i>
                    ${mail.ttd ? '✓' : '✗'}
                </span>
                <br>
                <span class="selesai-indicator ${selesaiClass}">
                    <i class="fas ${mail.selesai ? 'fa-flag-checkered' : 'fa-clock'}"></i>
                    ${mail.selesai ? '✅ Selesai' : 'Pending'}
                </span>
            </td>
            <td>
                <div style="display:flex;gap:0.3rem;flex-wrap:wrap;">
                    <button class="btn btn-sm btn-secondary" onclick="viewMail(${mail.id})" title="Detail & Riwayat">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${!mail.ttd && !mail.selesai ? `
                        <button class="btn btn-sm btn-ttd" onclick="tandaTanganiSurat(${mail.id})" title="Tanda Tangani">
                            <i class="fas fa-pen"></i> TTD
                        </button>` : ''}
                    ${mail.ttd && !mail.selesai ? `
                        <button class="btn btn-sm btn-selesai" onclick="tandaiSelesai(${mail.id})" title="Tandai Selesai">
                            <i class="fas fa-flag-checkered"></i> Selesai
                        </button>
                        <button class="btn btn-sm btn-batal-ttd" onclick="batalTandaTangani(${mail.id})" title="Batalkan TTD">
                            <i class="fas fa-undo"></i>
                        </button>` : ''}
                    ${mail.selesai ? `
                        <button class="btn btn-sm btn-batal-selesai" onclick="batalSelesai(${mail.id})" title="Batalkan Selesai">
                            <i class="fas fa-undo"></i> Batal
                        </button>` : ''}
                    ${mail.ttd ? `
                        <button class="btn btn-sm btn-secondary" onclick="cetakLembarDisposisi(${mail.id})" title="Cetak Lembar Disposisi">
                            <i class="fas fa-print"></i>
                        </button>` : ''}
                    <button class="btn btn-sm btn-secondary" onclick="archiveMail(${mail.id})" title="Arsipkan">
                        <i class="fas fa-archive"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteMail(${mail.id})" title="Hapus">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function filterMail(filter) {
    currentFilter = filter;
    renderIncomingMail();
}

function setTahunFilter(tahun) {
    currentTahun = tahun;
    renderIncomingMail();
}

function setTipeFilter(tipe) {
    currentTipe = tipe;
    renderIncomingMail();
}

function searchIncomingMail() {
    renderIncomingMail();
}

function updateFilterButtons() {
    const map = { all: 'filterAll', belum: 'filterBelum', ttd: 'filterTtd', selesai: 'filterSelesai' };
    Object.values(map).forEach(id => {
        const btn = document.getElementById(id);
        if (btn) { btn.classList.remove('btn-primary', 'btn-success'); btn.classList.add('btn-secondary'); }
    });
    const active = document.getElementById(map[currentFilter]);
    if (active) { active.classList.remove('btn-secondary'); active.classList.add('btn-primary'); }
}

// ===== DETAIL SURAT + RIWAYAT =====
function viewMail(id) {
    const data = getMailData();
    const mail = data.incoming.find(m => m.id === id);
    if (!mail) return;

    const ttdStatus = mail.ttd ? '✅ Sudah ditandatangani' : '❌ Belum ditandatangani';
    const selesaiStatus = mail.selesai ? '✅ Selesai' : '⏳ Dalam proses';
    const statusClass = mail.selesai ? 'selesai' : (mail.ttd ? 'ttd' : (mail.status === 'belum dibaca' ? 'belum' : 'sudah'));

    showModal('Detail Surat', `
        <div style="display:grid;gap:0.8rem;">
            <div><strong>No. Disposisi:</strong> <span class="disposisi-code">${esc(formatDisposisi(mail))}</span></div>
            <div><strong>Nomor Surat:</strong> ${esc(mail.nomor)}</div>
            <div><strong>Tipe Surat:</strong> ${tipeBadge(mail.tipe)}</div>
            <div><strong>Tanggal:</strong> ${formatDate(mail.tanggal)}</div>
            <div><strong>Pengirim:</strong> ${esc(mail.pengirim)}</div>
            <div><strong>Perihal:</strong> ${esc(mail.perihal)}</div>
            <div><strong>Status:</strong> <span class="status-badge ${statusClass}">${esc(statusLabel(mail))}</span></div>
            <div><strong>TTD:</strong> ${ttdStatus} ${mail.ttdDate ? `<br><small style="color:var(--text-secondary);">TTD: ${esc(formatDateTime(mail.ttdDate))}</small>` : ''}</div>
            <div><strong>Selesai:</strong> ${selesaiStatus} ${mail.selesaiDate ? `<br><small style="color:var(--text-secondary);">Selesai: ${esc(formatDateTime(mail.selesaiDate))}</small>` : ''}</div>
            <div><strong>Kode Arsip:</strong> ${mail.kodeArsip ? `<span class="arsip-code">${esc(mail.kodeArsip)}</span>` : '-'}
                 &nbsp; <strong>Lokasi:</strong> ${esc(mail.lokasiArsip) || '-'}
                 <button class="btn btn-sm btn-secondary" style="margin-left:0.4rem;" onclick="closeModal();editInfoArsip(${mail.id})"><i class="fas fa-pen"></i> Ubah</button></div>
            ${mail.isi ? `<div><strong>Isi Surat:</strong><br>${esc(mail.isi)}</div>` : ''}
            ${mail.tujuan && mail.tujuan !== '-' ? `<div><strong>Tujuan:</strong> ${esc(mail.tujuan)}</div>` : ''}
            <div><strong>Riwayat:</strong>${logTimelineHtml(mail.id)}</div>
        </div>
        <div style="display:flex;gap:0.8rem;margin-top:1rem;flex-wrap:wrap;justify-content:center;">
            ${!mail.ttd && !mail.selesai ? `<button class="btn btn-ttd" onclick="closeModal();tandaTanganiSurat(${mail.id})"><i class="fas fa-pen"></i> Tanda Tangani</button>` : ''}
            ${mail.ttd && !mail.selesai ? `<button class="btn btn-selesai" onclick="closeModal();tandaiSelesai(${mail.id})"><i class="fas fa-flag-checkered"></i> Tandai Selesai</button>` : ''}
            ${mail.selesai ? `<button class="btn btn-secondary" onclick="closeModal();batalSelesai(${mail.id})"><i class="fas fa-undo"></i> Batalkan Selesai</button>` : ''}
            ${mail.ttd ? `<button class="btn btn-secondary" onclick="closeModal();cetakLembarDisposisi(${mail.id})"><i class="fas fa-print"></i> Cetak Lembar Disposisi</button>` : ''}
        </div>
    `);
}
