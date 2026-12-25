// Modul Komponen UI States dengan Standar ARIA Live Regions (WCAG 2.1 AA)

export const renderLoadingState = (tbodyElement, colspan = 6) => {
    tbodyElement.innerHTML = `
        <tr>
            <td colspan="${colspan}">
                <div class="state-box loading-state" role="status" aria-live="polite">
                    <div class="spinner" aria-hidden="true"></div>
                    <p><strong>Memuat data dari server...</strong></p>
                </div>
            </td>
        </tr>
    `;
};

export const renderEmptyState = (
    tbodyElement,
    searchQuery = '',
    onResetCallback = null,
    colspan = 6
) => {
    const pesan = searchQuery
        ? `Tidak ditemukan data dengan kata kunci "<strong>${searchQuery}</strong>".`
        : 'Belum ada data tanaman yang tersimpan di dalam katalog.';

    tbodyElement.innerHTML = `
        <tr>
            <td colspan="${colspan}">
                <div class="state-box empty-state" role="status" aria-live="polite">
                    <p><strong>Katalog Kosong</strong></p>
                    <p>${pesan}</p>
                    ${
                        searchQuery
                            ? '<button type="button" id="btn-empty-reset" class="btn-secondary">Reset Pencarian</button>'
                            : ''
                    }
                </div>
            </td>
        </tr>
    `;

    if (searchQuery && typeof onResetCallback === 'function') {
        document.getElementById('btn-empty-reset')?.addEventListener('click', onResetCallback);
    }
};

export const renderErrorState = (
    tbodyElement,
    errorMessage,
    onRetryCallback = null,
    colspan = 6
) => {
    tbodyElement.innerHTML = `
        <tr>
            <td colspan="${colspan}">
                <div class="state-box error-state" role="alert" aria-live="assertive">
                    <p><strong>Gagal Mengambil Data dari Server!</strong></p>
                    <p>${errorMessage}</p>
                    <button type="button" id="btn-retry-fetch" class="btn-retry">
                        Coba Lagi (Retry)
                    </button>
                </div>
            </td>
        </tr>
    `;

    const retryBtn = document.getElementById('btn-retry-fetch');
    if (retryBtn && typeof onRetryCallback === 'function') {
        retryBtn.addEventListener('click', onRetryCallback);
    }
};