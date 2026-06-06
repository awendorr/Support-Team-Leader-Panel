USE SiparisDestekDB;

START TRANSACTION;

INSERT INTO Performans_Loglari (Personel_ID, Durum_Tipi, Zaman_Damgasi)
VALUES (2, 'Molada', NOW());

UPDATE Destek_Oturumlari
SET Durum = 'Lider İncelemesi Bekliyor'
WHERE Personel_ID = 2 AND Durum = 'Aktif Sohbet';


COMMIT;
