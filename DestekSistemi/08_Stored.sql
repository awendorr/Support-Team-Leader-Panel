DELIMITER //

CREATE PROCEDURE PersonelAylikIstatistikGetir(
    IN p_PersonelID INT,
    IN p_Ay INT,
    IN p_Yil INT
)
BEGIN
    SELECT 
        COUNT(do.Oturum_ID) AS ToplamCagriSayisi,
        COALESCE(AVG(TIMESTAMPDIFF(SECOND, do.Baslangic_Zamani, do.Bitis_Zamani)), 0) AS OrtalamaSureSaniye,
        COALESCE(AVG(a.Puan), 0) AS OrtalamaPuan,
        SUM(CASE WHEN do.Durum = 'Sorunlu' THEN 1 ELSE 0 END) AS SorunluVakaSayisi
    FROM Destek_Oturumlari do
    LEFT JOIN Anketler a ON do.Oturum_ID = a.Oturum_ID
    WHERE do.Personel_ID = p_PersonelID
      AND MONTH(do.Baslangic_Zamani) = p_Ay
      AND YEAR(do.Baslangic_Zamani) = p_Yil;
END //

DELIMITER ;