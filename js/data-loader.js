function loadBahanAjarData() {
    return fetch("dataBahanAjar.json")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Data JSON tidak dapat dibaca.");
            }
            return response.json();
        })
        .then(function (data) {
            return {
                upbjjList: data.upbjjList || [],
                kategoriList: data.kategoriList || [],
                pengirimanList: data.pengirimanList || [],
                paket: data.paket || [],
                stok: (data.stok || []).map(function (item) {
                    return Object.assign({ editing: false }, item);
                }),
                tracking: normalisasiTracking(data.tracking || [])
            };
        });
}

function normalisasiTracking(trackingRaw) {
    return trackingRaw.map(function (entry) {
        const nomorDO = Object.keys(entry)[0];
        const detail = entry[nomorDO] || {};

        return {
            nomorDO: nomorDO,
            nim: detail.nim || "",
            nama: detail.nama || "",
            status: detail.status || "Diproses",
            ekspedisi: detail.ekspedisi || "",
            tanggalKirim: detail.tanggalKirim || "",
            paketKode: detail.paket || "",
            total: Number(detail.total) || 0,
            perjalanan: detail.perjalanan || []
        };
    }).filter(function (item, index, list) {
        return list.findIndex(function (candidate) {
            return candidate.nomorDO === item.nomorDO;
        }) === index;
    });
}
