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

-- Datacenters
CREATE TABLE datacenters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  city VARCHAR(100) NOT NULL
);

-- Zalen in een datacenter
CREATE TABLE halls (
  id INT AUTO_INCREMENT PRIMARY KEY,
  datacenter_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE (datacenter_id, name),
  FOREIGN KEY (datacenter_id) REFERENCES datacenters(id)
);

-- Serverruimtes: elke ruimte ligt in een zaal en hoort bij 1 company
CREATE TABLE server_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hall_id INT NOT NULL,
  company_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE (hall_id, name),
  FOREIGN KEY (hall_id) REFERENCES halls(id),
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- Alle accounts. Een client en een badgeowner horen bij een company, de andere rollen niet.
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'noc', 'security', 'client', 'badgeowner') NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NULL,
  company_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- De badge van een badgeowner (1 badge per persoon, elk badgenummer 1 keer)
CREATE TABLE badges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  badge_number INT UNSIGNED NOT NULL UNIQUE,
  type ENUM('permanent', 'temporary') NOT NULL,
  valid_from DATE NOT NULL,
  valid_until DATE NULL,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Welke serverruimtes een badge opent. De primaire sleutel laat elke ruimte maar 1 keer toe per badge.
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
  (3, 'Lindehof IT');

INSERT INTO datacenters (id, name, city) VALUES
  (1, 'DC Hasselt', 'Hasselt'),
  (2, 'DC Genk', 'Genk'),
  (3, 'DC Antwerpen', 'Antwerpen');

INSERT INTO halls (id, datacenter_id, name) VALUES
  (1, 1, 'Zaal A'),
  (2, 1, 'Zaal B'),
  (3, 2, 'Zaal A'),
  (4, 2, 'Zaal B'),
  (5, 3, 'Zaal A'),
  (6, 3, 'Zaal B');

-- Elke company heeft serverruimtes in meerdere zalen, verspreid over meerdere datacenters
INSERT INTO server_rooms (id, hall_id, company_id, name) VALUES
  (1, 1, 1, 'Ruimte 101'),
  (2, 3, 1, 'Ruimte 201'),
  (3, 5, 1, 'Ruimte 301'),
  (4, 2, 2, 'Ruimte 102'),
  (5, 4, 2, 'Ruimte 202'),
  (6, 6, 2, 'Ruimte 302'),
  (7, 1, 3, 'Ruimte 103'),
  (8, 4, 3, 'Ruimte 203'),
  (9, 6, 3, 'Ruimte 303');

-- Wachtwoord van elk testaccount: Datacenter2026 (gehasht met bcrypt, 10 rondes)
INSERT INTO users (id, email, password_hash, role, first_name, last_name, phone, company_id) VALUES
  (1, 'superadmin@datacenter.test', '$2b$10$za9E6BhtUpoC0Hea5zwyDuP3RCS7uLAMSCPRGw/oq1Jn5NtaorGp6', 'superadmin', 'Sara', 'Peeters', NULL, NULL),
  (2, 'noc@datacenter.test', '$2b$10$vAEwSnlyigvrji7ip07YNu3VIVBEY4FYZMJz/XlJ8RJkzjbpRDLzO', 'noc', 'Tom', 'Janssens', NULL, NULL),
  (3, 'security@datacenter.test', '$2b$10$p3p.9eqM8L5NPM2S/4B7Tucz/WAazhR4k4QP/N0PZ.93JQHbWgl.y', 'security', 'Lien', 'Maes', NULL, NULL),
  (4, 'client@veldkamp.test', '$2b$10$.rkL6K9T3vI9YanqidKeyueWmpM9AXhvWZqA.Q3Ixca5POkOjkl3S', 'client', 'Pieter', 'Claes', '011 20 30 40', 1),
  (5, 'client@scheldenet.test', '$2b$10$z2ntfKP9apq3OfTcIGEVPObm0Ji2ccnoGgkjI4Iu.kiRZaZa7rQ8m', 'client', 'Eva', 'Wouters', '03 200 30 40', 2),
  (6, 'jan.smets@veldkamp.test', '$2b$10$of0UC5JeypKSxCiK2XEcFeYJijNjVluab3y89pVcXptprXZMBw.ju', 'badgeowner', 'Jan', 'Smets', '0470 11 22 33', 1),
  (7, 'nora.willems@veldkamp.test', '$2b$10$STcWmMIzR75E.83fnwAmU.YPZpX0ChF5a/2UHSFhPtfdpqQOgH.n2', 'badgeowner', 'Nora', 'Willems', NULL, 1),
  (8, 'ruben.goossens@veldkamp.test', '$2b$10$W0PWOyvEKx72PMeAQoPY8OCHctWSSYRUw/xkCkzpVOv0o8mZUPq1G', 'badgeowner', 'Ruben', 'Goossens', NULL, 1),
  (9, 'ines.mertens@scheldenet.test', '$2b$10$BEoBvDV5fbnjJnEeyCOZHO00fiw9z91UEE4TOIsefrO8QyEjFGIeG', 'badgeowner', 'Ines', 'Mertens', '0480 44 55 66', 2),
  (10, 'lars.dubois@scheldenet.test', '$2b$10$rP.Vn6Vxbhj1fXqXSX8x3OWrRybf0zN7LUbKxO626Hs3z4g07Q5yK', 'badgeowner', 'Lars', 'Dubois', NULL, 2),
  (11, 'mila.jacobs@lindehof.test', '$2b$10$OYN.2ZmugviPFFyKzAd55.QIiBoh8UiVTDzOFFUul4kJAeVev/tDS', 'badgeowner', 'Mila', 'Jacobs', NULL, 3);

-- Badges die elke status tonen: actief, verlopen, nog niet geldig en geblokkeerd
INSERT INTO badges (id, user_id, badge_number, type, valid_from, valid_until, blocked) VALUES
  (1, 6, 100001, 'permanent', '2025-03-01', NULL, 0),
  (2, 7, 100002, 'temporary', '2026-12-01', '2027-03-31', 0),
  (3, 8, 100003, 'temporary', '2026-10-01', '2026-11-30', 0),
  (4, 9, 100004, 'permanent', '2024-06-01', NULL, 1),
  (5, 10, 100005, 'temporary', '2027-01-04', '2027-02-28', 0),
  (6, 11, 100006, 'permanent', '2025-09-15', NULL, 0);

-- Niet elke badgeowner heeft toegang tot alle ruimtes van zijn werkgever
INSERT INTO badge_access (badge_id, server_room_id) VALUES
  (1, 1), (1, 2), (1, 3),
  (2, 1),
  (3, 2),
  (4, 4), (4, 5),
  (5, 6),
  (6, 7), (6, 9);

-- Controlequery: elke gebruiker met zijn company en badge
-- SELECT u.id, u.email, u.role, c.name AS company, b.badge_number, b.type, b.valid_from, b.valid_until, b.blocked
-- FROM users u
-- LEFT JOIN companies c ON c.id = u.company_id
-- LEFT JOIN badges b ON b.user_id = u.id
-- ORDER BY u.id;
