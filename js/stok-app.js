new Vue({
    el: "#app",
    data: {
        loading: true,
        loadError: "",
        upbjjList: [],
        kategoriList: [],
        stok: [],
        filter: {
            upbjj: "",
            kategori: "",
            hanyaReorder: false
        },
        sortBy: "judul",
        pesanFilter: "",
        errors: [],
        form: {
            kode: "",
            judul: "",
            kategori: "",
            upbjj: "",
            lokasiRak: "",
            harga: 0,
            qty: 0,
            safety: 0,
            catatanHTML: ""
        }
    },
    computed: {
        kategoriTersedia: function () {
            if (!this.filter.upbjj) return this.kategoriList;

            const kategoriSet = this.stok
                .filter(function (item) {
                    return item.upbjj === this.filter.upbjj;
                }, this)
                .map(function (item) {
                    return item.kategori;
                });

            return this.kategoriList.filter(function (kategori) {
                return kategoriSet.indexOf(kategori) !== -1;
            });
        },
        stokTersaring: function () {
            const hasil = this.stok.filter(function (item) {
                const cocokUpbjj = !this.filter.upbjj || item.upbjj === this.filter.upbjj;
                const cocokKategori = !this.filter.kategori || item.kategori === this.filter.kategori;
                const qty = Number(item.qty) || 0;
                const safety = Number(item.safety) || 0;
                const cocokReorder = !this.filter.hanyaReorder || qty === 0 || qty < safety;
                return cocokUpbjj && cocokKategori && cocokReorder;
            }, this);

            return hasil.slice().sort(function (a, b) {
                if (this.sortBy === "judul") return a.judul.localeCompare(b.judul);
                return Number(a[this.sortBy]) - Number(b[this.sortBy]);
            }.bind(this));
        },
        jumlahReorder: function () {
            return this.stok.filter(function (item) {
                const qty = Number(item.qty) || 0;
                const safety = Number(item.safety) || 0;
                return qty === 0 || qty < safety;
            }).length;
        },
        totalNilaiStok: function () {
            return this.stok.reduce(function (total, item) {
                return total + Number(item.harga) * Number(item.qty);
            }, 0);
        }
    },
    watch: {
        "filter.upbjj": function () {
            if (this.filter.kategori && this.kategoriTersedia.indexOf(this.filter.kategori) === -1) {
                this.filter.kategori = "";
            }
        },
        filter: {
            deep: true,
            handler: function () {
                this.pesanFilter = "Filter diperbarui. Data tampil: " + this.stokTersaring.length + " bahan ajar.";
            }
        },
        sortBy: function (nilaiBaru) {
            this.pesanFilter = "Data diurutkan berdasarkan " + nilaiBaru + ".";
        }
    },
    mounted: function () {
        loadBahanAjarData()
            .then(function (data) {
                this.upbjjList = data.upbjjList;
                this.kategoriList = data.kategoriList;
                this.stok = data.stok;
            }.bind(this))
            .catch(function () {
                this.loadError = "Gagal memuat dataBahanAjar.json. Jalankan melalui server lokal agar fetch dapat membaca JSON.";
            }.bind(this))
            .finally(function () {
                this.loading = false;
            }.bind(this));
    },
    methods: {
        tambahStok: function () {
            this.errors = this.validasiForm();
            if (this.errors.length) return;

            this.stok.push(this.buatItemStokBaru());
            this.resetForm();
            this.pesanFilter = "Data bahan ajar baru berhasil ditambahkan.";
        },
        validasiForm: function () {
            const errors = [];
            const kodeSudahAda = this.stok.some(function (item) {
                return item.kode.toUpperCase() === this.form.kode.toUpperCase();
            }, this);

            if (!this.form.kode) errors.push("Kode bahan ajar wajib diisi.");
            if (kodeSudahAda) errors.push("Kode bahan ajar sudah digunakan.");
            if (!this.form.judul) errors.push("Judul bahan ajar wajib diisi.");
            if (!this.form.kategori) errors.push("Kategori wajib dipilih.");
            if (!this.form.upbjj) errors.push("UT Daerah wajib dipilih.");
            if (!this.form.lokasiRak) errors.push("Lokasi rak wajib diisi.");
            if (this.form.harga <= 0) errors.push("Harga harus lebih dari 0.");
            if (this.form.qty < 0) errors.push("Stok tidak boleh kurang dari 0.");
            if (this.form.safety < 0) errors.push("Safety stock tidak boleh kurang dari 0.");

            return errors;
        },
        buatItemStokBaru: function () {
            return {
                editing: false,
                kode: this.form.kode.toUpperCase(),
                judul: this.form.judul,
                kategori: this.form.kategori,
                upbjj: this.form.upbjj,
                lokasiRak: this.form.lokasiRak,
                harga: Number(this.form.harga),
                qty: Number(this.form.qty),
                safety: Number(this.form.safety),
                catatanHTML: this.form.catatanHTML
            };
        },
        resetForm: function () {
            this.form = {
                kode: "",
                judul: "",
                kategori: "",
                upbjj: "",
                lokasiRak: "",
                harga: 0,
                qty: 0,
                safety: 0,
                catatanHTML: ""
            };
            this.errors = [];
        },
        resetFilter: function () {
            this.filter = {
                upbjj: "",
                kategori: "",
                hanyaReorder: false
            };
            this.sortBy = "judul";
            this.pesanFilter = "Filter dikembalikan ke kondisi awal.";
        },
        toggleEdit: function (item) {
            this.normalisasiAngkaStok(item);
            item.editing = !item.editing;
        },
        normalisasiAngkaStok: function (item) {
            item.qty = Math.max(0, Number(item.qty) || 0);
            item.safety = Math.max(0, Number(item.safety) || 0);
        },
        statusText: function (item) {
            const qty = Number(item.qty) || 0;
            const safety = Number(item.safety) || 0;

            if (qty === 0) return "Stok Habis";
            if (qty < safety) return "Perlu Reorder";
            return "Aman";
        },
        statusClass: function (item) {
            const qty = Number(item.qty) || 0;
            const safety = Number(item.safety) || 0;

            if (qty === 0) return "empty";
            if (qty < safety) return "warning";
            return "safe";
        },
        formatRupiah: function (angka) {
            return new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0
            }).format(Number(angka) || 0);
        }
    }
});
