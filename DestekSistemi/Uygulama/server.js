const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


const db = mysql.createConnection({
  host: 'localhost',
  user: 'root', 
  password: '', 
  database: 'SiparisDestekDB'
});

db.connect((err) => {
  if (err) {
    console.error('Veritabanına bağlanılamadı. MySQL servisinizin çalıştığından emin olun.', err);
  } else {
    console.log('MySQL Veritabanına başarıyla bağlanıldı.');
  }
});

// 1. API: Tüm Kullanıcıları Getir. (Giriş ekranı için)
app.get('/api/kullanicilar', (req, res) => {
  db.query('SELECT * FROM Kullanicilar', (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// 2. API: Tüm Personelleri Getir. (Giriş ekranı için)
app.get('/api/personeller', (req, res) => {
  db.query('SELECT * FROM Destek_Ekibi', (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// 3. API: Müşteri/Kurye İçin Yeni Oturum Oluştur
app.post('/api/oturum_baslat', (req, res) => {
  const { kullaniciId, siparisNo } = req.body;
  db.query("INSERT INTO Destek_Oturumlari (Personel_ID, Kullanici_ID, Siparis_No, Durum) VALUES (NULL, ?, ?, 'Bekliyor')",
    [kullaniciId, siparisNo || 'SIP-YENI'], (err2, result2) => {
      if (err2) return res.status(500).json(err2);
      res.json({ Oturum_ID: result2.insertId, Personel_ID: null, Kullanici_ID: kullaniciId, Siparis_No: siparisNo, Durum: 'Bekliyor' });
    });
});

// 3.1 API: Müşterinin Tüm Geçmiş Oturumlarını Gösteriyoruz.
app.get('/api/kullanici_oturumlari/:kullaniciId', (req, res) => {
  db.query("SELECT * FROM Destek_Oturumlari WHERE Kullanici_ID = ? ORDER BY Baslangic_Zamani DESC", [req.params.kullaniciId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// 3.2 API: Oturum Durumunu Sorgulama (Anket tetiklemek için)
app.get('/api/oturum_durumu/:oturumId', (req, res) => {
  db.query("SELECT Durum FROM Destek_Oturumlari WHERE Oturum_ID = ?", [req.params.oturumId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results[0]);
  });
});

// 4. API: Mesajları Getir
app.get('/api/mesajlar/:oturumId', (req, res) => {
  db.query('SELECT * FROM Sohbet_Mesajlari WHERE Oturum_ID = ? ORDER BY Gonderim_Zamani ASC', [req.params.oturumId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// 5. API: Mesaj Gönder
app.post('/api/mesaj_gonder', (req, res) => {
  const { oturumId, gonderenTipi, mesajMetni } = req.body;
  db.query("INSERT INTO Sohbet_Mesajlari (Oturum_ID, Gonderen_Tipi, Mesaj_Metni) VALUES (?, ?, ?)",
    [oturumId, gonderenTipi, mesajMetni], (err, results) => {
      if (err) return res.status(500).json(err);
      res.json({ success: true, insertId: results.insertId });
    });
});

// 6. API: Personelin Aktif Oturumlarını Getiriyoruz.
app.get('/api/personel_oturumlari/:personelId', (req, res) => {
  db.query("SELECT do.*, k.Ad_Soyad as Kullanici_Adi FROM Destek_Oturumlari do JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID WHERE do.Personel_ID = ? AND do.Durum != 'Çözüldü'",
    [req.params.personelId], (err, results) => {
      if (err) return res.status(500).json(err);
      res.json(results);
    });
});

// 6.1 API: Bekleyen (Havuzdaki) Oturumları Getiren Sistem.
app.get('/api/bekleyen_oturumlari', (req, res) => {
  db.query("SELECT do.*, k.Ad_Soyad as Kullanici_Adi FROM Destek_Oturumlari do JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID WHERE do.Personel_ID IS NULL AND do.Durum = 'Bekliyor'",
    (err, results) => {
      if (err) return res.status(500).json(err);
      res.json(results);
    });
});

// 6.2 API: Personelin Havuzdan Oturumu Alması için olan sistem.
app.post('/api/oturumu_al', (req, res) => {
  const { oturumId, personelId } = req.body;
  db.query("UPDATE Destek_Oturumlari SET Personel_ID = ?, Durum = 'Aktif Sohbet' WHERE Oturum_ID = ? AND Personel_ID IS NULL", [personelId, oturumId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json({ success: true });
  });
});

// 7. API: Oturumu Çözüldü Olarak İşaretliyoruz.
app.post('/api/oturum_kapat', (req, res) => {
  const { oturumId } = req.body;
  db.query("UPDATE Destek_Oturumlari SET Durum = 'Çözüldü', Bitis_Zamani = NOW() WHERE Oturum_ID = ?", [oturumId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json({ success: true });
  });
});

// 8. API: Lider Paneli Tamamen.
app.get('/api/lider_verileri', (req, res) => {
  const veriler = {};
  db.query("SELECT do.*, k.Ad_Soyad as Kullanici_Adi, de.Ad_Soyad as Personel_Adi FROM Destek_Oturumlari do JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID LEFT JOIN Destek_Ekibi de ON do.Personel_ID = de.Personel_ID WHERE do.Durum = 'Lider İncelemesi Bekliyor'", (err1, incelemeResults) => {
    if (err1) return res.status(500).json(err1);
    veriler.incelemeBekleyenler = incelemeResults;

    db.query("SELECT * FROM vw_Personel_Performans", (err2, perfResults) => {
      if (err2) return res.status(500).json(err2);
      veriler.performans = perfResults;

      db.query("SELECT do.*, k.Ad_Soyad as Kullanici_Adi, de.Ad_Soyad as Personel_Adi FROM Destek_Oturumlari do JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID LEFT JOIN Destek_Ekibi de ON do.Personel_ID = de.Personel_ID ORDER BY do.Baslangic_Zamani DESC", (err3, tumResults) => {
        if (err3) return res.status(500).json(err3);
        veriler.tumOturumlar = tumResults;

        db.query("SELECT a.*, do.Siparis_No, k.Ad_Soyad as Kullanici_Adi, de.Ad_Soyad as Personel_Adi FROM Anketler a JOIN Destek_Oturumlari do ON a.Oturum_ID = do.Oturum_ID JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID LEFT JOIN Destek_Ekibi de ON do.Personel_ID = de.Personel_ID ORDER BY a.Anket_ID DESC", (err4, anketResults) => {
          if (err4) return res.status(500).json(err4);
          veriler.anketler = anketResults;

          db.query("SELECT do.*, k.Ad_Soyad as Kullanici_Adi, de.Ad_Soyad as Personel_Adi FROM Destek_Oturumlari do JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID LEFT JOIN Destek_Ekibi de ON do.Personel_ID = de.Personel_ID WHERE do.Durum = 'Sorunlu' ORDER BY do.Oturum_ID DESC", (err5, sorunluResults) => {
            if (err5) return res.status(500).json(err5);
            veriler.sorunluOturumlar = sorunluResults;

            db.query("SELECT de.Personel_ID, de.Ad_Soyad, p.Durum_Tipi, p.Zaman_Damgasi FROM Destek_Ekibi de LEFT JOIN Performans_Loglari p ON de.Personel_ID = p.Personel_ID AND p.Zaman_Damgasi = (SELECT MAX(Zaman_Damgasi) FROM Performans_Loglari WHERE Personel_ID = de.Personel_ID) WHERE de.Rol = 'Canlı Destek Uzmanı'", (err6, canliResults) => {
              if (err6) return res.status(500).json(err6);
              veriler.canliDurum = canliResults;

              res.json(veriler);
            });
          });
        });
      });
    });
  });
});

app.post('/api/lider_karari', (req, res) => {
  const { oturumId, karar } = req.body;
  const yeniDurum = karar === 'Sorunlu' ? 'Sorunlu' : 'Çözüldü';
  db.query("UPDATE Destek_Oturumlari SET Durum = ? WHERE Oturum_ID = ?", [yeniDurum, oturumId], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ success: true });
  });
});

// 9. API: Anket Kaydetmek İçin.
app.post('/api/anket_gonder', (req, res) => {
  const { oturumId, puan, yorum } = req.body;
  db.query("INSERT INTO Anketler (Oturum_ID, Puan, Musteri_Yorumu) VALUES (?, ?, ?)", [oturumId, puan, yorum], (err, results) => {
    if (err) return res.status(500).json(err);

    if (puan <= 2) {
      db.query("UPDATE Destek_Oturumlari SET Durum = 'Lider İncelemesi Bekliyor' WHERE Oturum_ID = ?", [oturumId]);
    }

    res.json({ success: true });
  });
});

// Transaction kontrolü var burda mola durumları için.
app.post('/api/personel_durum_guncelle', (req, res) => {
  const { personelId, durumTipi } = req.body;

  db.beginTransaction(err => {
    if (err) return res.status(500).json(err);

    db.query("INSERT INTO Performans_Loglari (Personel_ID, Durum_Tipi) VALUES (?, ?)", [personelId, durumTipi], (err1) => {
      if (err1) {
        return db.rollback(() => res.status(500).json(err1));
      }

      if (durumTipi === 'Molada' || durumTipi === 'Sistemden Çıkış') {
        db.query("UPDATE Destek_Oturumlari SET Durum = 'Lider İncelemesi Bekliyor' WHERE Personel_ID = ? AND Durum = 'Aktif Sohbet'", [personelId], (err2) => {
          if (err2) {
            return db.rollback(() => res.status(500).json(err2));
          }
          db.commit(err3 => {
            if (err3) return db.rollback(() => res.status(500).json(err3));
            res.json({ success: true, message: 'Transaction başarılı, oturumlar devredildi.' });
          });
        });
      } else {
        db.commit(err3 => {
          if (err3) return db.rollback(() => res.status(500).json(err3));
          res.json({ success: true, message: 'Durum güncellendi.' });
        });
      }
    });
  });
});

// 10.1 API: Personel Logları Geçmişini Görüntülüyoruz.
app.get('/api/personel_loglari/:personelId', (req, res) => {
  db.query("SELECT * FROM Performans_Loglari WHERE Personel_ID = ? ORDER BY Zaman_Damgasi DESC", [req.params.personelId], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/api/personel_aylik_performans', (req, res) => {
  const { personelId, ay, yil } = req.body;
  db.query("CALL sp_PersonelAylikPerformans(?, ?, ?)", [personelId, ay, yil], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results[0][0] || { ToplamCagriSayisi: 0, OrtalamaSureSaniye: 0, OrtalamaPuan: 0, SorunluVakaSayisi: 0 }); 
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
