USE SiparisDestekDB;

CREATE OR REPLACE VIEW vw_Ortalama_Cevap_Suresi AS
SELECT 
    do.Personel_ID,
    de.Ad_Soyad AS Personel_Adi,
    do.Oturum_ID,
    (SELECT MIN(Gonderim_Zamani) FROM Sohbet_Mesajlari WHERE Oturum_ID = do.Oturum_ID AND Gonderen_Tipi = 'Kullanici') AS Ilk_Kullanici_Mesaji,
    (SELECT MIN(Gonderim_Zamani) FROM Sohbet_Mesajlari WHERE Oturum_ID = do.Oturum_ID AND Gonderen_Tipi = 'Personel') AS Ilk_Personel_Cevabi,
    
    -- DATEDIFF gün döndürüyor bu yüzden saniye ve dakika için timestampdiff kullandım.
    TIMESTAMPDIFF(SECOND, 
        (SELECT MIN(Gonderim_Zamani) FROM Sohbet_Mesajlari WHERE Oturum_ID = do.Oturum_ID AND Gonderen_Tipi = 'Kullanici'),
        (SELECT MIN(Gonderim_Zamani) FROM Sohbet_Mesajlari WHERE Oturum_ID = do.Oturum_ID AND Gonderen_Tipi = 'Personel')
    ) AS Cevap_Suresi_Saniye
FROM 
    Destek_Oturumlari do
JOIN 
    Destek_Ekibi de ON do.Personel_ID = de.Personel_ID
WHERE 
    do.Personel_ID IS NOT NULL;


CREATE OR REPLACE VIEW vw_Personel_Performans AS
SELECT 
    Personel_ID,
    Personel_Adi,
    COUNT(Oturum_ID) AS Toplam_Oturum_Sayisi,
    AVG(Cevap_Suresi_Saniye) AS Ortalama_Cevap_Suresi_Saniye
FROM 
    vw_Ortalama_Cevap_Suresi
WHERE 
    Cevap_Suresi_Saniye IS NOT NULL
GROUP BY 
    Personel_ID, Personel_Adi
ORDER BY 
    Ortalama_Cevap_Suresi_Saniye DESC; 
