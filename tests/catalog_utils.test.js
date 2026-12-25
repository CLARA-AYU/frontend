import { describe, it, expect, vi } from 'vitest';

// 1. Fungsi validasi tanaman (selaras dengan form index.html & storage_validator.js)
const validateTanamanPayload = ({ nama_tanaman, jenis, jumlah_pohon }) => {
    const nama = String(nama_tanaman || '').trim();
    const jenisTanaman = String(jenis || '').trim();
    const jumlah = Number(jumlah_pohon);

    if (nama.length < 4) {
        throw new Error('Nama tanaman minimal 4 karakter');
    }
    if (jenisTanaman.length < 4) {
        throw new Error('Jenis tanaman minimal 4 karakter');
    }
    if (Number.isNaN(jumlah) || jumlah < 1) {
        throw new Error('Jumlah pohon minimal 1');
    }

    return { nama_tanaman: nama, jenis: jenisTanaman, jumlah_pohon: jumlah };
};

// 2. Fungsi penentu peran admin vs user (selaras dengan auth.js)
const resolveUserRole = (username, jwtRoleClaim = null) => {
    if (jwtRoleClaim) {
        return String(jwtRoleClaim).trim().toLowerCase();
    }
    return String(username || '').toLowerCase().includes('admin') ? 'admin' : 'user';
};

// 3. Fungsi debounce pencarian real-time (jeda 400ms)
const debounce = (callbackFn, delayMs = 400) => {
    let timerId = null;
    return (...args) => {
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(() => callbackFn(...args), delayMs);
    };
};

// === 5 SKENARIO PENGUJIAN (TEST CASES) ===
describe('Unit Testing Logika Proyek Lahan & Tanaman', () => {
    // Tes 1: Positive case (input benar)
    it('menerima data tanaman valid dan merapikan spasi', () => {
        // Arrange & Act
        const result = validateTanamanPayload({
            nama_tanaman: '  Mangga Harum  ',
            jenis: '  Buah Tropis ',
            jumlah_pohon: '15'
        });

        // Assert
        expect(result).toEqual({
            nama_tanaman: 'Mangga Harum',
            jenis: 'Buah Tropis',
            jumlah_pohon: 15
        });
    });

    // Tes 2: Negative case (nama terlalu pendek)
    it('menolak nama tanaman kurang dari 4 karakter', () => {
        expect(() =>
            validateTanamanPayload({
                nama_tanaman: 'Ubi',
                jenis: 'Umbi-umbian',
                jumlah_pohon: 10
            })
        ).toThrow('Nama tanaman minimal 4 karakter');
    });

    // Tes 3: Negative case (jumlah pohon tidak valid)
    it('menolak jumlah pohon kurang dari 1', () => {
        expect(() =>
            validateTanamanPayload({
                nama_tanaman: 'Cabai Rawit',
                jenis: 'Sayuran',
                jumlah_pohon: 0
            })
        ).toThrow('Jumlah pohon minimal 1');
    });

    // Tes 4: Pengecekan peran admin vs user
    it('membedakan peran admin dan user dengan benar', () => {
        expect(resolveUserRole('staf', 'ADMIN')).toBe('admin');
        expect(resolveUserRole('admin_kebun', null)).toBe('admin');
        expect(resolveUserRole('petani1', null)).toBe('user');
    });

    // Tes 5: Mock timer debounce 400ms
    it('menjalankan debounce hanya 1 kali setelah jeda 400ms', () => {
        vi.useFakeTimers();
        const mockSearch = vi.fn();
        const debouncedSearch = debounce(mockSearch, 400);

        debouncedSearch('M');
        debouncedSearch('Ma');
        debouncedSearch('Mangga');

        expect(mockSearch).not.toHaveBeenCalled();

        vi.advanceTimersByTime(400);
        expect(mockSearch).toHaveBeenCalledTimes(1);
        expect(mockSearch).toHaveBeenCalledWith('Mangga');

        vi.useRealTimers();
    });
});