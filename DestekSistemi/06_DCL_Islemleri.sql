CREATE USER IF NOT EXISTS 'takim_lideri'@'localhost' IDENTIFIED BY 'lider123';
CREATE USER IF NOT EXISTS 'destek_uzmani'@'localhost' IDENTIFIED BY 'uzman123';


GRANT SELECT, UPDATE, DELETE, INSERT ON SiparisDestekDB.* TO 'takim_lideri'@'localhost';


GRANT SELECT, INSERT ON SiparisDestekDB.Sohbet_Mesajlari TO 'destek_uzmani'@'localhost';
GRANT SELECT ON SiparisDestekDB.Kullanicilar TO 'destek_uzmani'@'localhost';
GRANT SELECT, UPDATE ON SiparisDestekDB.Destek_Oturumlari TO 'destek_uzmani'@'localhost';
GRANT INSERT ON SiparisDestekDB.Performans_Loglari TO 'destek_uzmani'@'localhost';


FLUSH PRIVILEGES;

