// ===== FITUR TAMBAHAN: tipe surat, nomor disposisi, kode arsip, log riwayat, cetak =====

const APP_INFO = {
    name: 'MailFlow',
    fullName: 'Sistem Manajemen Surat & Disposisi',
    version: '1.1.0',
    updated: 'November 2026'
};

// Tingkatan wilayah / tipe surat
const TIPE_SURAT = {
    A: { label: 'Tipe A', wilayah: 'Provinsi' },
    B: { label: 'Tipe B', wilayah: 'Kota' },
    C: { label: 'Tipe C', wilayah: 'Lokal' }
};

// ===== UTIL =====
function esc(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function tipeBadge(tipe) {
    const t = TIPE_SURAT[tipe] || TIPE_SURAT.C;
    const key = TIPE_SURAT[tipe] ? tipe : 'C';
    return `<span class="tipe-badge tipe-${key}" title="${t.label} - ${t.wilayah}">${key} · ${t.wilayah}</span>`;
}

function tipeOptionsHtml(selected, withAll) {
    let html = withAll ? `<option value="all">Semua Tipe</option>` : '';
    Object.keys(TIPE_SURAT).forEach(k => {
        html += `<option value="${k}" ${k === selected ? 'selected' : ''}>${TIPE_SURAT[k].label} - ${TIPE_SURAT[k].wilayah}</option>`;
    });
    return html;
}

function currentUserName() {
    const u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    return (u && (u.name || u.username)) || 'Admin';
}

function mailYear(mail) {
    const d = new Date(mail.tanggal);
    return isNaN(d) ? new Date().getFullYear() : d.getFullYear();
}

// ===== NOMOR DISPOSISI =====
function formatDisposisi(mail) {
    if (!mail || !mail.disposisiSeq) return '-';
    return `DSP-${String(mail.disposisiSeq).padStart(4, '0')}/${mail.disposisiYear}`;
}

function nextDisposisiSeq(data, year) {
    const all = [...(data.incoming || []), ...(data.archive || [])];
    let max = 0;
    all.forEach(m => {
        if (m.disposisiYear === year && m.disposisiSeq > max) max = m.disposisiSeq;
    });
    return max + 1;
}

// ===== NOMOR SURAT =====
function generateNomorSurat(tanggal) {
    const data = getMailData();
    let now = tanggal ? new Date(tanggal) : new Date();
    if (isNaN(now)) now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const all = [...(data.incoming || []), ...(data.archive || [])];
    const re = new RegExp(`^(\\d+)/SM-\\d+/${year}$`);
    let max = 0;
    all.forEach(m => {
        const r = re.exec(m.nomor || '');
        if (r) max = Math.max(max, parseInt(r[1], 10));
    });
    return `${String(max + 1).padStart(3, '0')}/SM-${month}/${year}`;
}

// ===== FILTER TAHUN =====
function yearOptionsHtml(years, selected) {
    const list = [...new Set(years)].sort((a, b) => b - a);
    return `<option value="all">Semua Tahun</option>` +
        list.map(y => `<option value="${y}" ${String(y) === String(selected) ? 'selected' : ''}>${y}</option>`).join('');
}

function logYear(l) {
    const m = /\/(\d{4})$/.exec(l.disposisi || '');
    return m ? parseInt(m[1], 10) : new Date(l.waktu).getFullYear();
}

// ===== LOG RIWAYAT =====
function getMailLog() {
    try { return JSON.parse(localStorage.getItem('mailLog') || '[]'); }
    catch (e) { return []; }
}

function saveMailLog(log) {
    localStorage.setItem('mailLog', JSON.stringify(log.slice(0, 2000)));
}

function addLog(mail, aksi, keterangan, waktu) {
    const log = getMailLog();
    log.unshift({
        id: Date.now() + Math.random().toString(36).slice(2, 6),
        mailId: mail.id,
        nomor: mail.nomor,
        disposisi: formatDisposisi(mail),
        aksi: aksi,
        keterangan: keterangan || '',
        oleh: currentUserName(),
        waktu: waktu || new Date().toISOString()
    });
    saveMailLog(log);
}

function getLogForMail(mailId) {
    return getMailLog().filter(l => l.mailId === mailId);
}

function logTimelineHtml(mailId) {
    const items = getLogForMail(mailId);
    if (!items.length) return `<p style="color:var(--text-secondary);font-size:0.85rem;">Belum ada riwayat.</p>`;
    return `<ul class="timeline">` + items.map(l => `
        <li>
            <span class="timeline-aksi">${esc(l.aksi)}</span>
            <span class="timeline-time">${esc(formatDateTime(l.waktu))} · ${esc(l.oleh)}</span>
            ${l.keterangan ? `<span class="timeline-ket">${esc(l.keterangan)}</span>` : ''}
        </li>`).join('') + `</ul>`;
}

// ===== MIGRASI DATA LAMA =====
// Melengkapi surat lama dengan field baru (tipe, nomor disposisi, kode arsip) tanpa menghapus data.
function migrateMailData(data) {
    let changed = false;
    if (!data.incoming) { data.incoming = []; changed = true; }
    if (!data.archive) { data.archive = []; changed = true; }

    const all = [...data.incoming, ...data.archive];
    const pending = all.filter(m => !m.disposisiSeq)
        .sort((a, b) => (new Date(a.tanggal) - new Date(b.tanggal)) || (a.id - b.id));

    pending.forEach(m => {
        m.disposisiYear = mailYear(m);
        m.disposisiSeq = nextDisposisiSeq(data, m.disposisiYear);
        changed = true;
        // Catat riwayat awal untuk surat lama
        addLog(m, 'Surat tercatat', 'Data lama diimpor ke sistem', new Date(m.tanggal).toString() !== 'Invalid Date' ? new Date(m.tanggal).toISOString() : undefined);
        if (m.ttdDate) addLog(m, 'Ditandatangani / didisposisikan', '', m.ttdDate);
        if (m.selesaiDate) addLog(m, 'Ditandai selesai', '', m.selesaiDate);
    });

    all.forEach(m => {
        if (!TIPE_SURAT[m.tipe]) { m.tipe = 'C'; changed = true; }
        if (m.kodeArsip === undefined) { m.kodeArsip = ''; changed = true; }
        if (m.lokasiArsip === undefined) { m.lokasiArsip = ''; changed = true; }
    });
    return changed;
}

// ===== CETAK =====
// Isi dicetak lewat #printRoot; CSS @media print menyembunyikan semua elemen lain.
function printHtml(html) {
    let root = document.getElementById('printRoot');
    if (!root) {
        root = document.createElement('div');
        root.id = 'printRoot';
        document.body.appendChild(root);
    }
    root.innerHTML = html;
    document.body.classList.add('printing');
    setTimeout(() => window.print(), 150);
}

window.addEventListener('afterprint', function () {
    document.body.classList.remove('printing');
    const root = document.getElementById('printRoot');
    if (root) root.innerHTML = '';
});

function statusLabel(m) {
    if (m.selesai) return 'Selesai';
    if (m.ttd) return 'Sudah TTD';
    return m.status === 'sudah dibaca' ? 'Sudah dibaca' : 'Belum dibaca';
}

// Lembar disposisi untuk satu surat
function cetakLembarDisposisi(id) {
    const data = getMailData();
    const mail = [...data.incoming, ...data.archive].find(m => m.id === id);
    if (!mail) return;
    const row = (k, v) => `<tr><th>${k}</th><td>${esc(v) || '-'}</td></tr>`;
    printHtml(`
        <div class="print-doc">
            <style>@page { size: A4 portrait; margin: 15mm; }</style>
            <h2 class="print-title">LEMBAR DISPOSISI SURAT MASUK</h2>
            <p class="print-sub">${esc(APP_INFO.name)} - ${esc(APP_INFO.fullName)}</p>
            <table class="print-table print-kv">
                ${row('No. Disposisi', formatDisposisi(mail))}
                ${row('Nomor Surat', mail.nomor)}
                ${row('Tanggal Surat', formatDate(mail.tanggal))}
                ${row('Tipe Surat', `${(TIPE_SURAT[mail.tipe] || TIPE_SURAT.C).label} - ${(TIPE_SURAT[mail.tipe] || TIPE_SURAT.C).wilayah}`)}
                ${row('Pengirim', mail.pengirim)}
                ${row('Perihal', mail.perihal)}
                ${row('Tujuan', mail.tujuan && mail.tujuan !== '-' ? mail.tujuan : '')}
                ${row('Isi Ringkas', mail.isi)}
                ${row('Status', statusLabel(mail))}
                ${row('Tanggal TTD', mail.ttdDate ? formatDateTime(mail.ttdDate) : '')}
                ${row('Kode Arsip', mail.kodeArsip)}
                ${row('Lokasi Simpan', mail.lokasiArsip)}
            </table>
            <div class="print-sign">
                <div>Dicetak: ${esc(formatDateTime(new Date().toISOString()))}<br>Oleh: ${esc(currentUserName())}</div>
                <div>Mengetahui,<br><br><br><br>( ____________________ )</div>
            </div>
        </div>`);
}
