-- Toegangsbadges voor een datacenter
-- Dit is het enige databasescript: het maakt de database, alle tabellen en de testdata opnieuw aan.
-- Je kan het altijd opnieuw uitvoeren om terug te keren naar de originele testdata.
-- Alle testaccounts hebben het wachtwoord: Datacenter2026

CREATE DATABASE IF NOT EXISTS database_datacenter CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- De database bestond al (aangemaakt in TablePlus): CREATE IF NOT EXISTS past de tekenset dan niet aan, ALTER wel
ALTER DATABASE database_datacenter CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE database_datacenter;

-- Eerst de tabellen die naar andere tabellen verwijzen weggooien
DROP TABLE IF EXISTS badge_access;
DROP TABLE IF EXISTS badges;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS server_rooms;
DROP TABLE IF EXISTS halls;
DROP TABLE IF EXISTS datacenters;
DROP TABLE IF EXISTS companies;

-- Bedrijven die serverruimtes huren
CREATE TABLE companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

-- Datacenters. De naam is uniek, de stad niet: in 1 stad kunnen meerdere datacenters staan.
CREATE TABLE datacenters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  city VARCHAR(100) NOT NULL
);

-- Zalen in een datacenter.
-- Verdwijnt het datacenter, dan verdwijnen zijn zalen mee (ON DELETE CASCADE).
CREATE TABLE halls (
  id INT AUTO_INCREMENT PRIMARY KEY,
  datacenter_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE (datacenter_id, name),
  FOREIGN KEY (datacenter_id) REFERENCES datacenters(id) ON DELETE CASCADE
);

-- Serverruimtes: elke ruimte ligt in een zaal en hoort bij 1 company.
-- Verdwijnt de zaal, dan verdwijnen haar serverruimtes mee (ON DELETE CASCADE).
-- De foreign key naar companies heeft geen CASCADE: een company met serverruimtes kan je niet verwijderen.
CREATE TABLE server_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hall_id INT NOT NULL,
  company_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE (hall_id, name),
  FOREIGN KEY (hall_id) REFERENCES halls(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- Alle accounts. Een client en een badgeowner horen bij een company, de andere rollen niet.
-- De foreign key naar companies heeft geen CASCADE: een company met gebruikers kan je niet verwijderen.
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'noc', 'security', 'client', 'badgeowner') NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,        -- verplicht, net als in rules.js (checkPersonalData)
  avatar VARCHAR(255) NULL,          -- bestandsnaam van de profielfoto in de map uploads, NULL = geen foto
  company_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- De badge van een badgeowner (1 badge per persoon, elk badgenummer 1 keer).
-- Verdwijnt de gebruiker, dan verdwijnt zijn badge mee (ON DELETE CASCADE).
-- Het badgenummer is tekst: 1 tot 20 letters en cijfers. De UNIQUE-index is niet hoofdlettergevoelig,
-- dus A1 en a1 zijn hetzelfde nummer.
CREATE TABLE badges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  badge_number VARCHAR(20) NOT NULL UNIQUE,
  type ENUM('permanent', 'temporary') NOT NULL,
  valid_from DATE NOT NULL,
  valid_until DATE NULL,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Welke serverruimtes een badge opent. De primaire sleutel laat elke ruimte maar 1 keer toe per badge.
-- Verdwijnt een badge of een serverruimte, dan verdwijnt de toegang mee (ON DELETE CASCADE op beide sleutels).
-- De badge en de badgeowner zelf blijven bestaan als een serverruimte verdwijnt.
CREATE TABLE badge_access (
  badge_id INT NOT NULL,
  server_room_id INT NOT NULL,
  PRIMARY KEY (badge_id, server_room_id),
  FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE,
  FOREIGN KEY (server_room_id) REFERENCES server_rooms(id) ON DELETE CASCADE
);

-- Testdata met vaste id's

INSERT INTO companies (id, name) VALUES
  (1, 'Veldkamp Hosting'),
  (2, 'Scheldenet'),
  (3, 'Lindehof IT'),
  (4, 'Maasvallei Data'),
  (5, 'Reiepoort Cloud'),
  (6, 'Zennedal ICT'),
  (7, 'Dijlehof Systemen');

-- 10 datacenters, elk in een andere Belgische stad, elk met 2 of 3 zalen
INSERT INTO datacenters (id, name, city) VALUES
  (1, 'DC Hasselt', 'Hasselt'),
  (2, 'DC Mechelen', 'Mechelen'),
  (3, 'DC Antwerpen', 'Antwerpen'),
  (4, 'DC Gent', 'Gent'),
  (5, 'DC Brussel', 'Brussel'),
  (6, 'DC Evere', 'Evere'),
  (7, 'DC Machelen', 'Machelen'),
  (8, 'DC Oostkamp', 'Oostkamp'),
  (9, 'DC Moeskroen', 'Moeskroen'),
  (10, 'DC Burcht', 'Burcht');

-- De zalen 7, 17, 18, 19, 21 en 24 hebben geen serverruimtes, en DC Oostkamp dus ook niet: om verwijderen te testen
INSERT INTO halls (id, datacenter_id, name) VALUES
  (1, 1, 'Zaal A'),
  (2, 1, 'Zaal B'),
  (3, 2, 'Zaal A'),
  (4, 2, 'Zaal B'),
  (5, 3, 'Zaal A'),
  (6, 3, 'Zaal B'),
  (7, 3, 'Zaal C'),
  (8, 4, 'Zaal A'),
  (9, 4, 'Zaal B'),
  (10, 4, 'Zaal C'),
  (11, 5, 'Zaal A'),
  (12, 5, 'Zaal B'),
  (13, 6, 'Zaal A'),
  (14, 6, 'Zaal B'),
  (15, 7, 'Zaal A'),
  (16, 7, 'Zaal B'),
  (17, 7, 'Zaal C'),
  (18, 8, 'Zaal A'),
  (19, 8, 'Zaal B'),
  (20, 9, 'Zaal A'),
  (21, 9, 'Zaal B'),
  (22, 10, 'Zaal A'),
  (23, 10, 'Zaal B'),
  (24, 10, 'Zaal C');

-- Elke company heeft serverruimtes in meerdere zalen, verspreid over meerdere datacenters.
-- Het getal voor de laatste 2 cijfers van de naam is het id van het datacenter
-- (Ruimte 401 ligt in DC Gent, datacenter 4; Ruimte 1001 ligt in DC Burcht, datacenter 10).
INSERT INTO server_rooms (id, hall_id, company_id, name) VALUES
  (1, 1, 1, 'Ruimte 101'),
  (2, 3, 1, 'Ruimte 201'),
  (3, 5, 1, 'Ruimte 301'),
  (4, 2, 2, 'Ruimte 102'),
  (5, 4, 2, 'Ruimte 202'),
  (6, 6, 2, 'Ruimte 302'),
  (7, 1, 3, 'Ruimte 103'),
  (8, 4, 3, 'Ruimte 203'),
  (9, 6, 3, 'Ruimte 303'),
  (10, 5, 1, 'Ruimte 304'),
  (11, 8, 1, 'Ruimte 401'),
  (12, 8, 1, 'Ruimte 402'),
  (13, 11, 1, 'Ruimte 501'),
  (14, 12, 1, 'Ruimte 502'),
  (15, 15, 1, 'Ruimte 701'),
  (16, 2, 2, 'Ruimte 104'),
  (17, 9, 2, 'Ruimte 403'),
  (18, 9, 2, 'Ruimte 404'),
  (19, 13, 2, 'Ruimte 601'),
  (20, 13, 2, 'Ruimte 602'),
  (21, 16, 2, 'Ruimte 702'),
  (22, 11, 2, 'Ruimte 503'),
  (23, 10, 3, 'Ruimte 405'),
  (24, 12, 3, 'Ruimte 504'),
  (25, 12, 3, 'Ruimte 505'),
  (26, 14, 3, 'Ruimte 603'),
  (27, 14, 3, 'Ruimte 604'),
  (28, 15, 3, 'Ruimte 703'),
  (29, 6, 3, 'Ruimte 305'),
  (30, 16, 1, 'Ruimte 704'),
  (31, 3, 4, 'Ruimte 204'),
  (32, 15, 4, 'Ruimte 705'),
  (33, 8, 4, 'Ruimte 406'),
  (34, 9, 5, 'Ruimte 407'),
  (35, 10, 5, 'Ruimte 408'),
  (36, 11, 5, 'Ruimte 506'),
  (37, 12, 6, 'Ruimte 507'),
  (38, 13, 6, 'Ruimte 605'),
  (39, 1, 6, 'Ruimte 105'),
  (40, 14, 7, 'Ruimte 606'),
  (41, 16, 7, 'Ruimte 706'),
  (42, 5, 7, 'Ruimte 306'),
  (43, 20, 2, 'Ruimte 901'),
  (44, 20, 5, 'Ruimte 902'),
  (45, 22, 1, 'Ruimte 1001'),
  (46, 22, 3, 'Ruimte 1002'),
  (47, 23, 7, 'Ruimte 1003');

-- Wachtwoord van elk testaccount: Datacenter2026 (gehasht met bcrypt, 10 rondes)
INSERT INTO users (id, email, password_hash, role, first_name, last_name, phone, company_id) VALUES
  (1, 'superadmin@datacenter.test', '$2b$10$za9E6BhtUpoC0Hea5zwyDuP3RCS7uLAMSCPRGw/oq1Jn5NtaorGp6', 'superadmin', 'Sara', 'Peeters', '0470 00 00 01', NULL),
  (2, 'noc@datacenter.test', '$2b$10$vAEwSnlyigvrji7ip07YNu3VIVBEY4FYZMJz/XlJ8RJkzjbpRDLzO', 'noc', 'Tom', 'Janssens', '0470 00 00 02', NULL),
  (3, 'security@datacenter.test', '$2b$10$p3p.9eqM8L5NPM2S/4B7Tucz/WAazhR4k4QP/N0PZ.93JQHbWgl.y', 'security', 'Lien', 'Maes', '0470 00 00 03', NULL),
  (4, 'client@veldkamp.test', '$2b$10$.rkL6K9T3vI9YanqidKeyueWmpM9AXhvWZqA.Q3Ixca5POkOjkl3S', 'client', 'Pieter', 'Claes', '011 20 30 40', 1),
  (5, 'client@scheldenet.test', '$2b$10$z2ntfKP9apq3OfTcIGEVPObm0Ji2ccnoGgkjI4Iu.kiRZaZa7rQ8m', 'client', 'Eva', 'Wouters', '03 200 30 40', 2),
  (6, 'jan.smets@veldkamp.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Jan', 'Smets', '0470 11 22 33', 1),
  (7, 'nora.willems@veldkamp.test', '$2b$10$STcWmMIzR75E.83fnwAmU.YPZpX0ChF5a/2UHSFhPtfdpqQOgH.n2', 'badgeowner', 'Nora', 'Willems', '0470 00 00 07', 1),
  (8, 'ruben.goossens@veldkamp.test', '$2b$10$W0PWOyvEKx72PMeAQoPY8OCHctWSSYRUw/xkCkzpVOv0o8mZUPq1G', 'badgeowner', 'Ruben', 'Goossens', '0470 00 00 08', 1),
  (9, 'ines.mertens@scheldenet.test', '$2b$10$BEoBvDV5fbnjJnEeyCOZHO00fiw9z91UEE4TOIsefrO8QyEjFGIeG', 'badgeowner', 'Ines', 'Mertens', '0480 44 55 66', 2),
  (10, 'lars.dubois@scheldenet.test', '$2b$10$rP.Vn6Vxbhj1fXqXSX8x3OWrRybf0zN7LUbKxO626Hs3z4g07Q5yK', 'badgeowner', 'Lars', 'Dubois', '0470 00 00 10', 2),
  (11, 'mila.jacobs@lindehof.test', '$2b$10$OYN.2ZmugviPFFyKzAd55.QIiBoh8UiVTDzOFFUul4kJAeVev/tDS', 'badgeowner', 'Mila', 'Jacobs', '0470 00 00 11', 3);

-- Extra clients en badgeowners. Ze gebruiken allemaal dezelfde hash (ook Datacenter2026):
-- bij bcrypt zit het zout in de hash zelf, dus 1 geldige hash volstaat voor testaccounts.
INSERT INTO users (id, email, password_hash, role, first_name, last_name, phone, company_id) VALUES
  (12, 'client@maasvallei.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'client', 'Koen', 'Vermeulen', '089 30 40 50', 4),
  (13, 'client@reiepoort.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'client', 'Sofie', 'De Smet', '050 30 40 50', 5),
  (14, 'anke.lambrechts@reiepoort.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'client', 'Anke', 'Lambrechts', '0470 00 00 14', 5),
  (15, 'client@zennedal.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'client', 'Bram', 'Hendrickx', '02 300 40 50', 6),
  (16, 'client@dijlehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'client', 'Elke', 'Coppens', '016 30 40 50', 7),
  (17, 'wout.verhoeven@dijlehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'client', 'Wout', 'Verhoeven', '0470 00 00 17', 7),
  (18, 'tim.aerts@veldkamp.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Tim', 'Aerts', '0470 00 00 18', 1),
  (19, 'julie.vos@veldkamp.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Julie', 'Vos', '0471 23 45 67', 1),
  (20, 'arne.lemmens@scheldenet.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Arne', 'Lemmens', '0470 00 00 20', 2),
  (21, 'fien.claeys@scheldenet.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Fien', 'Claeys', '0470 00 00 21', 2),
  (22, 'seppe.martens@lindehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Seppe', 'Martens', '0470 00 00 22', 3),
  (23, 'emma.segers@lindehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Emma', 'Segers', '0478 65 43 21', 3),
  (24, 'wim.geerts@maasvallei.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Wim', 'Geerts', '0470 00 00 24', 4),
  (25, 'hanne.wuyts@maasvallei.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Hanne', 'Wuyts', '0472 98 76 54', 4),
  (26, 'jonas.bosmans@maasvallei.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Jonas', 'Bosmans', '0470 00 00 26', 4),
  (27, 'marie.dewolf@reiepoort.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Marie', 'De Wolf', '0470 00 00 27', 5),
  (28, 'thomas.verbruggen@reiepoort.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Thomas', 'Verbruggen', '0470 00 00 28', 5),
  (29, 'nina.michiels@reiepoort.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Nina', 'Michiels', '0491 22 33 44', 5),
  (30, 'jens.pauwels@reiepoort.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Jens', 'Pauwels', '0470 00 00 30', 5),
  (31, 'karel.debacker@zennedal.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Karel', 'De Backer', '0470 00 00 31', 6),
  (32, 'laura.thys@zennedal.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Laura', 'Thys', '0485 12 34 56', 6),
  (33, 'robbe.leysen@zennedal.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Robbe', 'Leysen', '0470 00 00 33', 6),
  (34, 'ellen.vandamme@dijlehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Ellen', 'Van Damme', '0470 00 00 34', 7),
  (35, 'stijn.wauters@dijlehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Stijn', 'Wauters', '0468 77 88 99', 7),
  (36, 'charlotte.lenaerts@dijlehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Charlotte', 'Lenaerts', '0470 00 00 36', 7),
  (37, 'dries.vanhoof@dijlehof.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Dries', 'Van Hoof', '0470 00 00 37', 7);

-- Badges die elke status tonen: actief, verlopen, nog niet geldig en geblokkeerd
INSERT INTO badges (id, user_id, badge_number, type, valid_from, valid_until, blocked) VALUES
  (1, 6, '100001', 'permanent', '2025-03-01', NULL, 0),
  (2, 7, '100002', 'temporary', '2026-12-01', '2027-03-31', 0),
  (3, 8, '100003', 'temporary', '2026-10-01', '2026-11-30', 0),
  (4, 9, '100004', 'permanent', '2024-06-01', NULL, 1),
  (5, 10, '100005', 'temporary', '2027-01-04', '2027-02-28', 0),
  (6, 11, '100006', 'permanent', '2025-09-15', NULL, 0),
  (7, 18, '100007', 'permanent', '2024-02-01', NULL, 0),
  (8, 19, '100008', 'temporary', '2026-11-15', '2027-01-31', 0),
  (9, 20, '100009', 'permanent', '2023-05-10', NULL, 0),
  (10, 21, '100010', 'temporary', '2026-06-01', '2026-09-30', 0),
  (11, 22, '100011', 'permanent', '2025-01-20', NULL, 1),
  (12, 23, '100012', 'temporary', '2027-02-01', '2027-04-30', 0),
  (13, 24, '100013', 'permanent', '2025-04-01', NULL, 0),
  (14, 25, '100014', 'temporary', '2026-12-01', '2027-02-28', 0),
  (15, 26, '100015', 'temporary', '2026-08-01', '2026-10-31', 0),
  (16, 27, '100016', 'permanent', '2024-09-01', NULL, 0),
  (17, 28, '100017', 'permanent', '2025-11-01', NULL, 1),
  (18, 29, '100018', 'temporary', '2027-01-15', '2027-06-30', 0),
  (19, 30, '100019', 'temporary', '2026-12-01', '2026-12-31', 0),
  (20, 31, '100020', 'permanent', '2022-03-01', NULL, 0),
  (21, 32, '100021', 'temporary', '2026-09-01', '2027-08-31', 0),
  (22, 33, '100022', 'temporary', '2025-01-01', '2025-12-31', 0),
  (23, 34, '100023', 'permanent', '2025-06-15', NULL, 0),
  (24, 35, '100024', 'permanent', '2026-02-01', NULL, 0),
  (25, 36, '100025', 'temporary', '2027-03-01', '2027-05-31', 0),
  (26, 37, '100026', 'permanent', '2024-11-01', NULL, 1);

-- Niet elke badgeowner heeft toegang tot alle ruimtes van zijn werkgever
INSERT INTO badge_access (badge_id, server_room_id) VALUES
  (1, 1), (1, 2), (1, 3),
  (2, 1),
  (3, 2),
  (4, 4), (4, 5),
  (5, 6),
  (6, 7), (6, 9),
  (7, 10), (7, 11),
  (8, 13),
  (9, 16), (9, 17), (9, 19),
  (10, 22),
  (11, 24),
  (12, 26), (12, 28),
  (13, 31), (13, 32),
  (14, 33),
  (15, 31),
  (16, 34), (16, 35), (16, 36),
  (17, 34),
  (18, 36),
  (20, 37), (20, 38), (20, 39),
  (21, 38),
  (22, 37),
  (23, 40), (23, 41),
  (24, 42),
  (25, 41),
  (26, 40), (26, 42);

-- Controlequery: elke gebruiker met zijn company en badge
-- SELECT u.id, u.email, u.role, c.name AS company, b.badge_number, b.type, b.valid_from, b.valid_until, b.blocked
-- FROM users u
-- LEFT JOIN companies c ON c.id = u.company_id
-- LEFT JOIN badges b ON b.user_id = u.id
-- ORDER BY u.id;

-- Controlequery: elk datacenter met zijn zalen en per zaal de serverruimtes met hun company
-- (een zaal zonder serverruimtes toont NULL bij ruimte en company)
-- SELECT d.id AS dc_id, d.name AS datacenter, d.city, h.id AS hall_id, h.name AS hall,
--        r.id AS room_id, r.name AS room, c.name AS company
-- FROM datacenters d
-- LEFT JOIN halls h ON h.datacenter_id = d.id
-- LEFT JOIN server_rooms r ON r.hall_id = h.id
-- LEFT JOIN companies c ON c.id = r.company_id
-- ORDER BY d.id, h.id, r.id;

-- Controlequery: per company het aantal serverruimtes, zalen en datacenters
-- SELECT c.name AS company, COUNT(r.id) AS rooms, COUNT(DISTINCT h.id) AS halls,
--        COUNT(DISTINCT h.datacenter_id) AS datacenters
-- FROM companies c
-- JOIN server_rooms r ON r.company_id = c.id
-- JOIN halls h ON h.id = r.hall_id
-- GROUP BY c.id, c.name
-- ORDER BY c.id;
