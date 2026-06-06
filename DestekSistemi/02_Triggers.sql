USE SiparisDestekDB;

DELIMITER //

CREATE TRIGGER trg_Kritik_Mesaj_Kontrol
AFTER INSERT ON Sohbet_Mesajlari
FOR EACH ROW
BEGIN
    IF NEW.Gonderen_Tipi = 'Kullanici' THEN
        IF LOWER(NEW.Mesaj_Metni) LIKE '%zehirlendim%' 
           OR LOWER(NEW.Mesaj_Metni) LIKE '%dava edicem%' 
           OR LOWER(NEW.Mesaj_Metni) LIKE '%tüketici hakları%' 
           OR LOWER(NEW.Mesaj_Metni) LIKE '%polis%' THEN
            
            UPDATE Destek_Oturumlari
            SET Durum = 'Lider İncelemesi Bekliyor'
            WHERE Oturum_ID = NEW.Oturum_ID;
            
        END IF;
    END IF;
END //

DELIMITER ;
