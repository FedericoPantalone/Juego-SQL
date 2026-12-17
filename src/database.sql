/**
 * Base de datos del Refugio de Gatos - SQL Quest
 * Esquema y datos semilla inventados íntegramente para el juego.
 * Sin datos de terceros, sin copyright.
 */

-- ============================================
-- ESQUEMA
-- ============================================

-- Nota: los nombres propios (gatos.nombre, duenos.nombre, duenos.ciudad) son
-- sensibles a mayúsculas/minúsculas. El resto de columnas de texto usan
-- COLLATE NOCASE para que la respuesta valga en minúsculas o mayúsculas.

CREATE TABLE gatos (
    id INTEGER PRIMARY KEY,
    nombre TEXT NOT NULL,                 -- nombre propio: distingue mayúsculas
    color TEXT NOT NULL COLLATE NOCASE,   -- 'negro', 'naranja', 'blanco', 'gris', 'atigrado'
    edad INTEGER NOT NULL,                -- años
    peso REAL NOT NULL,                   -- kg
    fecha_llegada TEXT NOT NULL COLLATE NOCASE, -- ISO date 'YYYY-MM-DD'
    adoptado INTEGER NOT NULL             -- 0 = no, 1 = sí
);

CREATE TABLE duenos (
    id INTEGER PRIMARY KEY,
    nombre TEXT NOT NULL,                 -- nombre propio: distingue mayúsculas
    ciudad TEXT NOT NULL,                 -- nombre propio: distingue mayúsculas
    telefono TEXT NOT NULL COLLATE NOCASE
);

CREATE TABLE adopciones (
    id INTEGER PRIMARY KEY,
    gato_id INTEGER NOT NULL,
    dueno_id INTEGER NOT NULL,
    fecha TEXT NOT NULL COLLATE NOCASE,   -- ISO date 'YYYY-MM-DD'
    FOREIGN KEY (gato_id) REFERENCES gatos(id),
    FOREIGN KEY (dueno_id) REFERENCES duenos(id)
);

-- ============================================
-- DATOS SEMILLA (10 gatos, 6 dueños, 8 adopciones)
-- ============================================

INSERT INTO gatos (id, nombre, color, edad, peso, fecha_llegada, adoptado) VALUES
(1, 'Luna',   'negro',     4, 3.8, '2025-03-12', 1),
(2, 'Milo',   'naranja',   2, 4.1, '2025-05-02', 1),
(3, 'Nube',   'blanco',    6, 3.2, '2024-11-20', 0),
(4, 'Oreo',   'negro',     1, 2.5, '2025-08-15', 0),
(5, 'Pelusa', 'gris',      5, 4.3, '2025-01-30', 1),
(6, 'Rayo',   'atigrado',  3, 3.9, '2025-04-22', 1),
(7, 'Sombra', 'negro',     7, 4.5, '2024-09-10', 0),
(8, 'Tigre',  'atigrado',  2, 3.6, '2025-06-18', 0),
(9, 'Vainilla','blanco',   4, 3.4, '2025-02-28', 1),
(10,'Zorro',  'naranja',   5, 4.0, '2025-03-05', 0);

INSERT INTO duenos (id, nombre, ciudad, telefono) VALUES
(1, 'Ana López',     'Madrid',     '600111222'),
(2, 'Carlos Ruiz',   'Barcelona',  '611222333'),
(3, 'Elena Martín',  'Valencia',   '622333444'),
(4, 'Javier García', 'Sevilla',    '633444555'),
(5, 'Marta Sánchez', 'Zaragoza',   '644555666'),
(6, 'Pedro Jiménez', 'Málaga',     '655666777');

INSERT INTO adopciones (id, gato_id, dueno_id, fecha) VALUES
(1, 1, 1, '2025-04-10'),   -- Luna -> Ana (Madrid)
(2, 2, 2, '2025-05-20'),   -- Milo -> Carlos (Barcelona)
(3, 5, 3, '2025-02-15'),   -- Pelusa -> Elena (Valencia)
(4, 6, 4, '2025-05-01'),   -- Rayo -> Javier (Sevilla)
(5, 9, 5, '2025-03-10'),   -- Vainilla -> Marta (Zaragoza)
(6, 1, 6, '2025-07-01'),   -- Luna (otra adopción?) -> Pedro (Málaga) - dato para caso experto
(7, 3, 1, '2025-12-01'),   -- Nube -> Ana (Madrid)
(8, 4, 2, '2025-09-15');   -- Oreo -> Carlos (Barcelona)

-- Nota: La adopción 6 es intencional (Luna aparece dos veces) para permitir
-- consultas de "gatos adoptados más de una vez" en nivel experto.