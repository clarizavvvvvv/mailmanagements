// ===== RIWAYAT, REKAP & INFO APLIKASI =====

// ----- Riwayat -----
var tahunRiwayat = 'all';
function setTahunRiwayat(t) { tahunRiwayat = t; renderRiwayat(); }

function renderRiwayat() {
    const tbody = document.getElementById('riwayatList');
    if (!tbody) return;
    const log = getMailLog();

    const sel = document.getElementById('aksiRiwayat');
    if (sel && !sel.options.length) {
        const aksi = [...new Set(log.map(l => l.aksi))];
        sel.innerHTML = `<option value="all">Semua Aksi</option>` + aksi.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('');
    }
    const aksiVal = sel ? sel.value : 'all';
    const tSel = document.getElementById('tahunRiwayat');
    if (tSel) {
        const years = log.map(logYear);
        if (tahunRiwayat !== 'all' && !years.includes(parseInt(tahunRiwayat, 10))) tahunRiwayat = 'all';
        tSel.innerHTML = yearOptionsHtml(years, tahunRiwayat);
    }
    const term = (document.getElementById('searchRiwayat')?.value || '').toLowerCase().trim();

    const rows = log.filter(l => {
        if (aksiVal !== 'all' && l.aksi !== aksiVal) return false;
        if (tahunRiwayat !== 'all' && String(logYear(l)) !== String(tahunRiwayat)) return false;
        if (!term) return true;
        const hay = [l.aksi, l.nomor, l.disposisi, l.keterangan, l.oleh].join(' ').toLowerCase();
        return term.split(/\s+/).every(w => hay.includes(w));
    });

    if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-history"></i><p>${log.length ? 'Tidak ditemukan' : 'Belum ada riwayat'}</p></td></tr>`;
        return;
    }
    tbody.innerHTML = rows.slice(0, 500).map(l => `<tr>
        <td style="white-space:nowrap;">${esc(formatDateTime(l.waktu))}</td>
        <td><strong>${esc(l.aksi)}</strong></td>
        <td><span class="disposisi-code">${esc(l.disposisi)}</span></td>
        <td>${esc(l.nomor)}</td>
        <td>${esc(l.keterangan) || '-'}</td>
        <td>${esc(l.oleh)}</td>
    </tr>`).join('');
}

// ----- Rekap -----
function allMailsForRekap() {
    const data = getMailData();
    const arsip = document.getElementById('rekapArsip');
    return [...(data.incoming || []), ...((arsip && !arsip.checked) ? [] : (data.archive || []))];
}

function initRekap() {
    const sel = document.getElementById('rekapTahun');
    if (!sel) return;
    const data = getMailData();
    const years = [...new Set([...data.incoming, ...data.archive].map(m => m.disposisiYear))].sort((a, b) => b - a);
    const thisYear = new Date().getFullYear();
    if (!years.includes(thisYear)) years.unshift(thisYear);
    sel.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
    document.getElementById('rekapTipe').innerHTML = tipeOptionsHtml('all', true);
    onRekapTahunChange();
}

function onRekapTahunChange() {
    const tahun = parseInt(document.getElementById('rekapTahun').value, 10);
    const seqs = allMailsForRekap().filter(m => m.disposisiYear === tahun).map(m => m.disposisiSeq);
    document.getElementById('rekapDari').value = seqs.length ? Math.min(...seqs) : '';
    document.getElementById('rekapSampai').value = seqs.length ? Math.max(...seqs) : '';
    renderRekap();
}

function getRekapRows() {
    const tahun = parseInt(document.getElementById('rekapTahun').value, 10);
    const dari = parseInt(document.getElementById('rekapDari').value, 10);
    const sampai = parseInt(document.getElementById('rekapSampai').value, 10);
    const tipe = document.getElementById('rekapTipe').value;
    const hanyaTtd = document.getElementById('rekapHanyaTtd').checked;

    return allMailsForRekap()
        .filter(m => m.disposisiYear === tahun)
        .filter(m => isNaN(dari) || m.disposisiSeq >= dari)
        .filter(m => isNaN(sampai) || m.disposisiSeq <= sampai)
        .filter(m => tipe === 'all' || m.tipe === tipe)
        .filter(m => !hanyaTtd || m.ttd)
        .sort((a, b) => a.disposisiSeq - b.disposisiSeq);
}

function rekapTableHtml(rows) {
    if (!rows.length) {
        return `<table class="print-table"><tbody><tr><td style="text-align:center;padding:1.5rem;">Tidak ada data untuk filter ini</td></tr></tbody></table>`;
    }
    return `<table class="print-table">
        <thead><tr>
            <th style="width:36px;">No</th><th>No. Disposisi</th><th>Nomor Surat</th><th>Tanggal</th><th>Tipe</th>
            <th>Pengirim</th><th>Perihal</th><th>Status</th><th>Kode Arsip / Lokasi</th>
        </tr></thead>
        <tbody>${rows.map((m, i) => {
            const t = TIPE_SURAT[m.tipe] || TIPE_SURAT.C;
            return `<tr>
                <td style="text-align:center;">${i + 1}</td>
                <td style="white-space:nowrap;">${esc(formatDisposisi(m))}</td>
                <td style="white-space:nowrap;">${esc(m.nomor)}</td>
                <td style="white-space:nowrap;">${esc(formatDate(m.tanggal))}</td>
                <td>${m.tipe} - ${t.wilayah}</td>
                <td>${esc(m.pengirim)}</td>
                <td>${esc(m.perihal)}</td>
                <td>${esc(statusLabel(m))}${m.archiveDate ? ' (Arsip)' : ''}</td>
                <td>${esc(m.kodeArsip) || '-'}${m.lokasiArsip ? '<br><small>' + esc(m.lokasiArsip) + '</small>' : ''}</td>
            </tr>`;
        }).join('')}</tbody></table>`;
}

function renderRekap() {
    const box = document.getElementById('rekapPreview');
    if (!box) return;
    const rows = getRekapRows();
    box.innerHTML = rekapTableHtml(rows);
    const c = document.getElementById('rekapCount');
    if (c) c.textContent = `${rows.length} surat akan dicetak`;
}

function cetakRekap() {
    const rows = getRekapRows();
    if (!rows.length) { showToast('Tidak ada data untuk dicetak', 'warning'); return; }
    const tahun = document.getElementById('rekapTahun').value;
    const tipe = document.getElementById('rekapTipe').value;
    const first = rows[0].disposisiSeq, last = rows[rows.length - 1].disposisiSeq;
    const pad = n => String(n).padStart(4, '0');
    printHtml(`
        <div class="print-doc">
            <style>@page { size: A4 landscape; margin: 12mm; }</style>
            <h2 class="print-title">REKAP DISPOSISI SURAT MASUK TAHUN ${esc(tahun)}</h2>
            <p class="print-sub">Nomor disposisi ${pad(first)} s/d ${pad(last)} · ${tipe === 'all' ? 'Semua tipe surat' : esc(TIPE_SURAT[tipe].label + ' - ' + TIPE_SURAT[tipe].wilayah)} · Total ${rows.length} surat</p>
            ${rekapTableHtml(rows)}
            <div class="print-sign">
                <div>Dicetak: ${esc(formatDateTime(new Date().toISOString()))}<br>Oleh: ${esc(currentUserName())}</div>
                <div>Mengetahui,<br><br><br><br>( ____________________ )</div>
            </div>
        </div>`);
}

// ----- Info Aplikasi -----
function renderInfo() {
    const el = document.getElementById('infoNama');
    if (!el) return;
    const data = getMailData();
    el.textContent = APP_INFO.name;
    document.getElementById('infoFull').textContent = APP_INFO.fullName;
    document.getElementById('infoVersi').textContent = `Versi ${APP_INFO.version} · Diperbarui ${APP_INFO.updated}`;
    document.getElementById('infoMasuk').textContent = data.incoming.length;
    document.getElementById('infoArsip').textContent = data.archive.length;
    document.getElementById('infoLog').textContent = getMailLog().length;
    const bytes = (localStorage.getItem('mailData') || '').length + (localStorage.getItem('mailLog') || '').length;
    document.getElementById('infoSize').textContent = bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' KB';
    document.getElementById('infoTipe').innerHTML = Object.keys(TIPE_SURAT).map(k =>
        `<span style="display:inline-flex;align-items:center;gap:0.5rem;">${tipeBadge(k)} <small style="color:var(--text-secondary);">${TIPE_SURAT[k].label}</small></span>`).join('');
}
