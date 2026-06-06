CREATE DATABASE IF NOT EXISTS SiparisDestekDB;
USE SiparisDestekDB;

CREATE TABLE Destek_Ekibi (
    Personel_ID INT AUTO_INCREMENT PRIMARY KEY,
    Ad_Soyad VARCHAR(100) NOT NULL,
    Rol VARCHAR(50) NOT NULL COMMENT 'Canlı Destek Uzmanı veya Takım Lideri',
    Lider_ID INT,
    FOREIGN KEY (Lider_ID) REFERENCES Destek_Ekibi(Personel_ID) ON DELETE SET NULL
);

CREATE TABLE Kullanicilar (
    Kullanici_ID INT AUTO_INCREMENT PRIMARY KEY,
    Ad_Soyad VARCHAR(100) NOT NULL,
    Kullanici_Tipi VARCHAR(50) NOT NULL COMMENT 'Müşteri veya Kurye',
    Telefon VARCHAR(20)
);

CREATE TABLE Destek_Oturumlari (
    Oturum_ID INT AUTO_INCREMENT PRIMARY KEY,
    Personel_ID INT,
    Kullanici_ID INT,
    Siparis_No VARCHAR(50),
    Baslangic_Zamani DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Bitis_Zamani DATETIME,
    Durum VARCHAR(50) NOT NULL DEFAULT 'Aktif Sohbet' COMMENT 'Aktif Sohbet, Çözüldü, Lider İncelemesi Bekliyor',
    FOREIGN KEY (Personel_ID) REFERENCES Destek_Ekibi(Personel_ID) ON DELETE SET NULL,
    FOREIGN KEY (Kullanici_ID) REFERENCES Kullanicilar(Kullanici_ID) ON DELETE CASCADE
);

CREATE TABLE Sohbet_Mesajlari (
    Mesaj_ID INT AUTO_INCREMENT PRIMARY KEY,
    Oturum_ID INT NOT NULL,
    Gonderen_Tipi VARCHAR(50) NOT NULL COMMENT 'Kullanici veya Personel',
    Mesaj_Metni TEXT NOT NULL,
    Gonderim_Zamani DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Oturum_ID) REFERENCES Destek_Oturumlari(Oturum_ID) ON DELETE CASCADE
);

CREATE TABLE Anketler (
    Anket_ID INT AUTO_INCREMENT PRIMARY KEY,
    Oturum_ID INT NOT NULL,
    Puan INT NOT NULL CHECK (Puan BETWEEN 1 AND 5),
    Musteri_Yorumu TEXT,
    FOREIGN KEY (Oturum_ID) REFERENCES Destek_Oturumlari(Oturum_ID) ON DELETE CASCADE
);

CREATE TABLE Performans_Loglari (
    Log_ID INT AUTO_INCREMENT PRIMARY KEY,
    Personel_ID INT NOT NULL,
    Durum_Tipi VARCHAR(50) NOT NULL COMMENT 'Sisteme Giriş, Molada, Chat Bekliyor, Aktif Chatte',
    Zaman_Damgasi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Personel_ID) REFERENCES Destek_Ekibi(Personel_ID) ON DELETE CASCADE
);
