USE SiparisDestekDB;

SELECT 
    d1.Ad_Soyad AS Personel,
    d1.Rol,
    IFNULL(d2.Ad_Soyad, 'Lider Yok') AS Lideri
FROM Destek_Ekibi d1
LEFT JOIN Destek_Ekibi d2 ON d1.Lider_ID = d2.Personel_ID;


SELECT 
    do.Oturum_ID,
    do.Siparis_No,
    k.Ad_Soyad AS Kullanici_Adi,
    de.Ad_Soyad AS İlgilenen_Personel,
    do.Durum
FROM Destek_Oturumlari do
JOIN Kullanicilar k ON do.Kullanici_ID = k.Kullanici_ID
LEFT JOIN Destek_Ekibi de ON do.Personel_ID = de.Personel_ID
WHERE do.Durum = 'Lider İncelemesi Bekliyor';


SELECT 
    de.Ad_Soyad AS Personel_Adi,
    COUNT(a.Anket_ID) AS Bes_Yildiz_Sayisi
FROM Destek_Oturumlari do
JOIN Destek_Ekibi de ON do.Personel_ID = de.Personel_ID
JOIN Anketler a ON do.Oturum_ID = a.Oturum_ID
WHERE a.Puan = 5
GROUP BY de.Ad_Soyad;


SELECT * FROM vw_Personel_Performans;
