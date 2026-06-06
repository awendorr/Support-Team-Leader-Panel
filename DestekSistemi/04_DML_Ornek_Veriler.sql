USE SiparisDestekDB;

INSERT INTO Destek_Ekibi (Ad_Soyad, Rol, Lider_ID) VALUES 
('Ahmet Yılmaz', 'Takım Lideri', NULL),
('Ayşe Kaya', 'Canlı Destek Uzmanı', 1),
('Mehmet Demir', 'Canlı Destek Uzmanı', 1);

INSERT INTO Kullanicilar (Ad_Soyad, Kullanici_Tipi, Telefon) VALUES 
('Ali Veli', 'Müşteri', '05551234567'),
('Fatma Şahin', 'Müşteri', '05559876543'),
('Kurye Hasan', 'Kurye', '05321112233');

INSERT INTO Destek_Oturumlari (Personel_ID, Kullanici_ID, Siparis_No, Baslangic_Zamani, Durum) VALUES 
(2, 1, 'SIP-1001', '2023-10-01 10:00:00', 'Aktif Sohbet'),
(3, 3, 'SIP-1002', '2023-10-01 10:15:00', 'Çözüldü');

INSERT INTO Sohbet_Mesajlari (Oturum_ID, Gonderen_Tipi, Mesaj_Metni, Gonderim_Zamani) VALUES 
(1, 'Kullanici', 'Siparişim 1 saattir gelmedi, tavuktan zehirlendim sandım beklemekten!', '2023-10-01 10:01:00'),
(1, 'Personel', 'Merhaba Ali Bey, çok üzgünüz hemen kontrol ediyorum.', '2023-10-01 10:02:30'),
(2, 'Kullanici', 'Müşteri adreste yok', '2023-10-01 10:15:30'),
(2, 'Personel', 'Müşteriyi arıyorum hemen.', '2023-10-01 10:16:00');

INSERT INTO Performans_Loglari (Personel_ID, Durum_Tipi, Zaman_Damgasi) VALUES
(2, 'Sisteme Giriş', '2023-10-01 08:00:00'),
(3, 'Sisteme Giriş', '2023-10-01 08:30:00');

INSERT INTO Anketler (Oturum_ID, Puan, Musteri_Yorumu) VALUES
(2, 5, 'Hızlıca çözüldü, teşekkürler.');
