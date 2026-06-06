new Vue({
    el: "#app",
    data: {
        loading: true,
        loadError: "",
        pengirimanList: [],
        paket: [],
        stok: [],
        tracking: [],
        nomorDipilih: "",
        pesanForm: "",
        errors: [],
        form: {
            nim: "",
            nama: "",
            pengirimanKode: "",
            paketKode: "",
            tanggalKirim: new Date().toISOString().slice(0, 10)
        }
    },
    computed: {
        nomorDOBerikutnya: function () {
            const tahun = new Date().getFullYear();
            const nomorTahunIni = this.tracking
                .map(function (item) {
                    return item.nomorDO;
                })
                .filter(function (nomor) {
                    return nomor.indexOf("DO" + tahun + "-") === 0;
                })
                .map(function (nomor) {
                    return Number(nomor.split("-")[1]);
                });

            const urutan = nomorTahunIni.length ? Math.max.apply(null, nomorTahunIni) + 1 : 1;
            return "DO" + tahun + "-" + String(urutan).padStart(4, "0");
        },
        paketTerpilih: function () {
            return this.paket.find(function (item) {
                return item.kode === this.form.paketKode;
            }, this);
        },
        pengirimanTerpilih: function () {
            return this.pengirimanList.find(function (item) {
                return item.kode === this.form.pengirimanKode;
            }, this);
        },
        trackingTerpilih: function () {
            return this.tracking.find(function (item) {
                return item.nomorDO === this.nomorDipilih;
            }, this);
        }
    },
    watch: {
        "form.paketKode": function () {
            if (this.paketTerpilih) {
                this.pesanForm = "Paket " + this.paketTerpilih.nama + " dipilih.";
            }
        },
        nomorDipilih: function (nomorBaru) {
            if (nomorBaru) this.pesanForm = "Tracking " + nomorBaru + " sedang ditampilkan.";
        }
    },
    mounted: function () {
        loadBahanAjarData()
            .then(function (data) {
                this.pengirimanList = data.pengirimanList;
                this.paket = data.paket;
                this.stok = data.stok;
                this.tracking = data.tracking;
                this.nomorDipilih = this.tracking.length ? this.tracking[0].nomorDO : "";
            }.bind(this))
            .catch(function () {
                this.loadError = "Gagal memuat dataBahanAjar.json. Jalankan melalui server lokal agar fetch dapat membaca JSON.";
            }.bind(this))
            .finally(function () {
                this.loading = false;
            }.bind(this));
    },
    methods: {
        tambahTracking: function () {
            this.errors = this.validasiForm();
            if (this.errors.length) return;

            const dataBaru = {
                nomorDO: this.nomorDOBerikutnya,
                nim: this.form.nim,
                nama: this.form.nama,
                ekspedisi: this.pengirimanTerpilih.nama,
                paketKode: this.paketTerpilih.kode,
                tanggalKirim: this.form.tanggalKirim,
                status: "Diproses",
                total: this.paketTerpilih.harga,
                perjalanan: [
                    {
                        waktu: this.formatWaktuSekarang(),
                        keterangan: "Delivery Order dibuat oleh petugas UT"
                    },
                    {
                        waktu: this.form.tanggalKirim + " 09:00:00",
                        keterangan: "Paket dijadwalkan melalui " + this.pengirimanTerpilih.nama
                    }
                ]
            };

            this.tracking.push(dataBaru);
            this.nomorDipilih = dataBaru.nomorDO;
            this.resetForm();
            this.pesanForm = "Data tracking " + dataBaru.nomorDO + " berhasil disimpan.";
        },
        validasiForm: function () {
            const errors = [];
            if (!this.form.nim) errors.push("NIM wajib diisi.");
            if (!/^[0-9]{6,12}$/.test(this.form.nim)) errors.push("NIM berisi 6 sampai 12 digit angka.");
            if (!this.form.nama) errors.push("Nama wajib diisi.");
            if (!this.form.pengirimanKode) errors.push("Pengiriman wajib dipilih.");
            if (!this.form.paketKode) errors.push("Paket bahan ajar wajib dipilih.");
            if (!this.form.tanggalKirim) errors.push("Tanggal kirim wajib diisi.");
            return errors;
        },
        resetForm: function () {
            this.form = {
                nim: "",
                nama: "",
                pengirimanKode: "",
                paketKode: "",
                tanggalKirim: new Date().toISOString().slice(0, 10)
            };
            this.errors = [];
        },
        judulBahanAjar: function (kode) {
            const item = this.stok.find(function (stokItem) {
                return stokItem.kode === kode;
            });
            return item ? item.judul : "Judul belum tersedia";
        },
        formatRupiah: function (angka) {
            return new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0
            }).format(Number(angka) || 0);
        },
        formatWaktuSekarang: function () {
            const sekarang = new Date();
            const tanggal = sekarang.toISOString().slice(0, 10);
            const jam = String(sekarang.getHours()).padStart(2, "0");
            const menit = String(sekarang.getMinutes()).padStart(2, "0");
            const detik = String(sekarang.getSeconds()).padStart(2, "0");
            return tanggal + " " + jam + ":" + menit + ":" + detik;
        }
    }
});
