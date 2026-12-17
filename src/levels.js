/**
 * Definición de los 20 casos (niveles) del juego.
 * Cada caso: lección (función SQL), historia (cliente), tarea (qué escribir),
 * solución, concepto, dificultad, personaje, pistas.
 * @module levels
 */

import { runQuery, compareResults } from './engine.js';

/** @typedef {{
 *  id: number,
 *  difficulty: 'basico'|'intermedio'|'avanzado'|'experto',
 *  title: string,
 *  character: string,
 *  lesson: string,      // Qué función SQL se aprende + ejemplo
 *  story: string,       // Cliente llega y qué pide
 *  task: string,        // Qué debe escribir el jugador
 *  solution: string,
 *  concept: string,
 *  explanation: string,
 *  hints: string[],
 *  orderMatters: boolean,
 *  expectedColumns: string[],
 *  expectedRowCount: number
 * }} Level */

/** @type {Level[]} */
export const LEVELS = [
    // ========== BÁSICO (1-5) ==========
    {
        id: 1,
        difficulty: 'basico',
        title: 'Ficha completa de todos los gatos',
        character: 'Marta (cuidadora)',
        lesson: 'La función **SELECT** sirve para pedir datos a la base de datos. Si pones un asterisco `*` después de SELECT, significa "todas las columnas".\n\n**Ejemplo:**\n`SELECT * FROM gatos;`\n\nEsto devuelve todas las columnas de la tabla gatos.',
        story: 'Soy Marta, cuidadora del refugio. Hoy tengo que revisar la ficha de todos los gatos para actualizar el registro. ¿Me la sacas en la compu?',
        task: 'Muéstrame **todas las columnas** de `gatos`, una fila por cada gato.',
        solution: 'SELECT * FROM gatos;',
        concept: 'SELECT * — Seleccionar todas las columnas',
        explanation: '`SELECT *` pide "todas las columnas". `FROM gatos` indica de qué tabla. El punto y coma final es opcional en SQLite pero buena práctica.',
        hints: [
            '`SELECT` sirve para pedir datos a la base de datos.',
            'El asterisco `*` es un comodín que significa "todas las columnas".',
            'Escribe exactamente: `SELECT * FROM gatos;`'
        ],
        orderMatters: false,
        expectedColumns: ['id', 'nombre', 'color', 'edad', 'peso', 'fecha_llegada', 'adoptado'],
        expectedRowCount: 10
    },
    {
        id: 2,
        difficulty: 'basico',
        title: 'Solo nombre y color',
        character: 'Marta (cuidadora)',
        lesson: 'En lugar de `*`, puedes escribir **solo los nombres de las columnas** que necesitas, separados por comas.\n\n**Ejemplo:**\n`SELECT nombre, color FROM gatos;`\n\nAsí el resultado es más claro y eficiente.',
        story: 'Soy Marta otra vez. Voy a montar la pizarra de la entrada y solo necesito el nombre y el color de cada gato. ¿Me lo preparas en la compu?',
        task: 'Muéstrame **solo** `nombre` y `color` de `gatos`, en ese orden.',
        solution: 'SELECT nombre, color FROM gatos;',
        concept: 'Columnas concretas — Seleccionar solo lo que necesitas',
        explanation: 'En lugar de `*`, enumeras las columnas separadas por comas. Así la consulta es más clara y eficiente.',
        hints: [
            'Después de `SELECT` escribe los nombres de las columnas que quieres, separados por comas.',
            'El orden de las columnas en el SELECT define el orden en el resultado.',
            'Prueba: `SELECT nombre, color FROM gatos;`'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'color'],
        expectedRowCount: 10
    },
    {
        id: 3,
        difficulty: 'basico',
        title: 'Renombrar columna con alias',
        character: 'Marta (cuidadora)',
        lesson: 'Puedes cambiar el nombre de una columna en el resultado usando **`AS`** (alias).\n\n**Ejemplo:**\n`SELECT nombre, edad AS años FROM gatos;`\n\nLa columna `edad` aparecerá con el nombre `años` en el resultado.',
        story: 'Soy Marta. Estoy armando la lista para los voluntarios y la columna de edad les confunde; prefiero que se llame «años». ¿Me la renombras en la compu?',
        task: 'Muéstrame `nombre` y `edad` de `gatos`, pero que `edad` aparezca como `años`.',
        solution: 'SELECT nombre, edad AS años FROM gatos;',
        concept: 'AS — Alias para renombrar columnas en el resultado',
        explanation: '`AS` (opcional en SQLite) permite dar un nombre distinto a una columna en la salida. Útil para informes legibles.',
        hints: [
            'Usa `AS nuevo_nombre` después de la columna original.',
            '`AS` es opcional: `edad años` también funciona, pero `AS` es más claro.',
            'Prueba: `SELECT nombre, edad AS años FROM gatos;`'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'años'],
        expectedRowCount: 10
    },
    {
        id: 4,
        difficulty: 'basico',
        title: 'Gatos negros',
        character: 'Marta (cuidadora)',
        lesson: 'La cláusula **`WHERE`** filtra las filas según una condición.\n\n**Ejemplo:**\n`SELECT * FROM gatos WHERE color = \'negro`;\n\nLos valores de texto van entre **comillas simples**.',
        story: 'Soy Marta. Los gatos negros son los que más tardan en adoptarse, así que quiero hacerles una campaña especial. ¿Me sacas solo sus fichas en la compu?',
        task: 'Muéstrame **todas las columnas** de `gatos`, solo las filas con `color` igual a `negro`.',
        solution: "SELECT * FROM gatos WHERE color = 'negro';",
        concept: 'WHERE — Filtrar filas con una condición',
        explanation: '`WHERE` limita las filas devueltas. `color = \'negro\'` compara texto (entre comillas simples).',
        hints: [
            '`WHERE` va después de `FROM tabla`.',
            'Los valores de texto van entre comillas simples: `\'negro\'`.',
            'Prueba: `SELECT * FROM gatos WHERE color = \'negro`;'
        ],
        orderMatters: false,
        expectedColumns: ['id', 'nombre', 'color', 'edad', 'peso', 'fecha_llegada', 'adoptado'],
        expectedRowCount: 3
    },
    {
        id: 5,
        difficulty: 'basico',
        title: 'Los 3 gatos más mayores',
        character: 'Marta (cuidadora)',
        lesson: '**`ORDER BY`** ordena los resultados. **`DESC`** = descendente (mayor a menor). **`LIMIT`** limita el número de filas.\n\n**Ejemplo:**\n`SELECT nombre, edad FROM gatos WHERE edad > 5 ORDER BY edad DESC LIMIT 3;`',
        story: 'Soy Marta. Estoy preparando el programa para gatos mayores y necesito ver primero a los de más edad. ¿Me haces el listado en la compu?',
        task: 'Muéstrame `nombre` y `edad` de `gatos` con `edad` > 5, ordenados por `edad` de mayor a menor, límite 3 filas.',
        solution: 'SELECT nombre, edad FROM gatos WHERE edad > 5 ORDER BY edad DESC LIMIT 3;',
        concept: 'ORDER BY + LIMIT — Ordenar y limitar resultados',
        explanation: '`ORDER BY edad DESC` ordena descendente (mayor a menor). `LIMIT 3` toma solo las 3 primeras filas.',
        hints: [
            '`ORDER BY columna DESC` = descendente (Z-A, 9-0). `ASC` = ascendente (por defecto).',
            '`LIMIT n` corta el resultado a n filas.',
            'Prueba: `SELECT nombre, edad FROM gatos WHERE edad > 5 ORDER BY edad DESC LIMIT 3;`'
        ],
        orderMatters: true,
        expectedColumns: ['nombre', 'edad'],
        expectedRowCount: 3
    },

    // ========== INTERMEDIO (6-10) ==========
    {
        id: 6,
        difficulty: 'intermedio',
        title: 'Gatos con nombre que empieza por M',
        character: 'Recepcionista',
        lesson: 'El operador **`LIKE`** busca patrones en texto. **`%`** = cualquier secuencia de caracteres.\n\n**Ejemplo:**\n`SELECT nombre, color FROM gatos WHERE nombre LIKE \'M%`;\n\n`M%` significa "empieza por M".',
        story: 'Soy Carlos, de recepción. Una familia busca un gato que empiece por M para llamarlo como el abuelo. ¿Me sacas su nombre y color en la compu?',
        task: 'Muéstrame `nombre` y `color` de `gatos` cuyo `nombre` empiece por la letra M.',
        solution: "SELECT nombre, color FROM gatos WHERE nombre LIKE 'M%';",
        concept: 'LIKE — Búsqueda de patrones en texto',
        explanation: '`LIKE` permite patrones: `%` = cualquier secuencia de caracteres, `_` = un solo carácter. `M%` = empieza por M.',
        hints: [
            '`LIKE` se usa con comodines: `%` (cualquier cosa) y `_` (un carácter).',
            '`M%` significa "empieza por M". `%m%` sería "contiene m en cualquier posición".',
            'Prueba: `SELECT nombre, color FROM gatos WHERE nombre LIKE \'M%`;'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'color'],
        expectedRowCount: 1
    },
    {
        id: 7,
        difficulty: 'intermedio',
        title: 'Gatos negros o blancos',
        character: 'Recepcionista',
        lesson: 'El operador **`IN`** comprueba si un valor está en una lista. Es más limpio que usar `OR`.\n\n**Ejemplo:**\n`SELECT nombre, color FROM gatos WHERE color IN (\'negro\', \'blanco`);\n\nEquivale a: `color = \'negro\' OR color = \'blanco`\.',
        story: 'Soy Carlos, de recepción. Otra familia solo quiere ver gatos negros o blancos. ¿Me sacas sus nombres y colores en la compu?',
        task: 'Muéstrame `nombre` y `color` de `gatos` que sean `negro` **o** `blanco`.',
        solution: "SELECT nombre, color FROM gatos WHERE color IN ('negro', 'blanco');",
        concept: 'IN — Comprobar si un valor está en una lista',
        explanation: '`IN (valor1, valor2...)` es más limpio que `color = \'negro\' OR color = \'blanco`\.',
        hints: [
            '`IN` permite listar varios valores posibles entre paréntesis.',
            'Equivale a: `color = \'negro\' OR color = \'blanco`\.',
            'Prueba: `SELECT nombre, color FROM gatos WHERE color IN (\'negro\', \'blanco`);'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'color'],
        expectedRowCount: 5
    },
    {
        id: 8,
        difficulty: 'intermedio',
        title: 'Gatos adultos adoptados',
        character: 'Recepcionista',
        lesson: '**`BETWEEN`** filtra un rango numérico (incluye los extremos). **`AND`** combina condiciones (ambas deben cumplirse).\n\n**Ejemplo:**\n`SELECT nombre, edad, adoptado FROM gatos WHERE edad BETWEEN 2 AND 5 AND adoptado = 1;`',
        story: 'Soy Carlos, de recepción. Una pareja quiere adoptar un gato adulto de entre 2 y 5 años que ya esté disponible. ¿Me buscas cuáles cumplen en la compu?',
        task: 'Muéstrame `nombre`, `edad` y `adoptado` de `gatos` con `edad` entre 2 y 5 y `adoptado` = 1.',
        solution: 'SELECT nombre, edad, adoptado FROM gatos WHERE edad BETWEEN 2 AND 5 AND adoptado = 1;',
        concept: 'BETWEEN + AND — Rango numérico y condiciones múltiples',
        explanation: '`BETWEEN 2 AND 5` incluye ambos extremos. `AND` combina condiciones (ambas deben cumplirse).',
        hints: [
            '`BETWEEN a AND b` es equivalente a `>= a AND <= b`.',
            'Usa `AND` para exigir que se cumplan varias condiciones a la vez.',
            'Prueba: `SELECT nombre, edad, adoptado FROM gatos WHERE edad BETWEEN 2 AND 5 AND adoptado = 1;`'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'edad', 'adoptado'],
        expectedRowCount: 4
    },
    {
        id: 9,
        difficulty: 'intermedio',
        title: 'Total de gatos',
        character: 'Coordinadora',
        lesson: '**`COUNT(*)`** cuenta el total de filas de una tabla.\n\n**Ejemplo:**\n`SELECT COUNT(*) AS total FROM gatos;`\n\nDevuelve una sola fila con el total.',
        story: 'Soy Elena, coordinadora. Tengo que poner el total de gatos en el cartel de la puerta y quiero el dato exacto. ¿Me lo cuentas en la compu?',
        task: 'Cuenta todos los `gatos` y devuélveme una fila con una sola columna llamada `total`.',
        solution: 'SELECT COUNT(*) AS total FROM gatos;',
        concept: 'COUNT(*) — Contar filas',
        explanation: '`COUNT(*)` cuenta todas las filas de la tabla. `AS total` nombra la columna de resultado.',
        hints: [
            '`COUNT(*)` cuenta filas, no valores de una columna concreta.',
            'El resultado es una sola fila con un número.',
            'Prueba: `SELECT COUNT(*) AS total FROM gatos;`'
        ],
        orderMatters: false,
        expectedColumns: ['total'],
        expectedRowCount: 1
    },
    {
        id: 10,
        difficulty: 'intermedio',
        title: 'Conteo por color',
        character: 'Coordinadora',
        lesson: '**`GROUP BY`** agrupa filas con el mismo valor y permite aplicar funciones de agregado (como `COUNT`) a cada grupo.\n\n**Ejemplo:**\n`SELECT color, COUNT(*) AS cantidad FROM gatos GROUP BY color;`',
        story: 'Soy Elena, coordinadora. Preparo el informe mensual y necesito saber cuántos gatos hay de cada color. ¿Me haces el conteo en la compu?',
        task: 'Muéstrame `color` y `cantidad` con la cuenta de `gatos` agrupados por `color`.',
        solution: 'SELECT color, COUNT(*) AS cantidad FROM gatos GROUP BY color;',
        concept: 'GROUP BY — Agrupar filas y aplicar agregados',
        explanation: '`GROUP BY color` agrupa filas con el mismo color. `COUNT(*)` cuenta cuántas hay en cada grupo.',
        hints: [
            '`GROUP BY` va después de `WHERE` (si hay) y antes de `ORDER BY`.',
            'Todas las columnas del SELECT que no sean agregados deben estar en GROUP BY.',
            'Prueba: `SELECT color, COUNT(*) AS cantidad FROM gatos GROUP BY color;`'
        ],
        orderMatters: false,
        expectedColumns: ['color', 'cantidad'],
        expectedRowCount: 5
    },

    // ========== AVANZADO (11-15) ==========
    {
        id: 11,
        difficulty: 'avanzado',
        title: 'Gatos con sus dueños',
        character: 'Coordinadora de adopciones',
        lesson: '**`JOIN`** une filas de dos tablas donde coinciden las columnas indicadas en `ON`.\n\n**Ejemplo:**\n`SELECT g.nombre, d.nombre FROM adopciones a JOIN gatos g ON a.gato_id = g.id JOIN duenos d ON a.dueno_id = d.id;`\n\nUne adopciones → gatos y adopciones → dueños.',
        story: 'Soy Elena, de adopciones. En adopciones solo veo números de gato y de dueño; para archivar necesito leer ambos nombres. ¿Me los cruzas en la compu?',
        task: 'Une `adopciones` con `gatos` y `duenos`, y muéstrame `nombre_gato` y `nombre_dueno` por cada adopción.',
        solution: 'SELECT g.nombre AS nombre_gato, d.nombre AS nombre_dueno\nFROM adopciones a\nJOIN gatos g ON a.gato_id = g.id\nJOIN duenos d ON a.dueno_id = d.id;',
        concept: 'JOIN — Unir tablas por claves comunes',
        explanation: '`JOIN` combina filas de dos tablas donde coinciden las columnas indicadas en `ON`. Aquí unimos adopciones→gatos y adopciones→duenos.',
        hints: [
            '`JOIN tabla ON condicion` une tablas donde la condición sea verdadera.',
            'Usa alias cortos (a, g, d) y prefija columnas: `g.nombre`.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['nombre_gato', 'nombre_dueno'],
        expectedRowCount: 8
    },
    {
        id: 12,
        difficulty: 'avanzado',
        title: 'Adopciones por ciudad',
        character: 'Coordinadora de adopciones',
        lesson: 'Combina **`JOIN`** con **`GROUP BY`** para agregar datos tras unir tablas.\n\n**Ejemplo:**\n`SELECT d.ciudad, COUNT(*) FROM adopciones a JOIN duenos d ON a.dueno_id = d.id GROUP BY d.ciudad;`',
        story: 'Soy Elena, de adopciones. Para el mapa necesito saber cuántas adopciones hubo en cada ciudad. ¿Me haces el conteo por ciudad en la compu?',
        task: 'Cuenta las adopciones por `ciudad` del dueño y muéstrame `ciudad` y `adopciones`.',
        solution: 'SELECT d.ciudad, COUNT(*) AS adopciones\nFROM adopciones a\nJOIN duenos d ON a.dueno_id = d.id\nGROUP BY d.ciudad;',
        concept: 'JOIN + GROUP BY — Agregar tras unir tablas',
        explanation: 'Primero unimos adopciones con dueños para obtener la ciudad, luego agrupamos por ciudad y contamos.',
        hints: [
            'Une adopciones con dueños para obtener la ciudad.',
            'Luego `GROUP BY d.ciudad` y `COUNT(*)`.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['ciudad', 'adopciones'],
        expectedRowCount: 6
    },
    {
        id: 13,
        difficulty: 'avanzado',
        title: 'Colores con más de 2 gatos',
        character: 'Coordinadora de adopciones',
        lesson: '**`HAVING`** filtra grupos **después** de agrupar. `WHERE` filtra filas **antes** de agrupar.\n\n**Ejemplo:**\n`SELECT color, COUNT(*) AS cantidad FROM gatos GROUP BY color HAVING COUNT(*) > 2;`',
        story: 'Soy Elena, de adopciones. Quiero detectar los colores con más de 2 gatos para ver dónde hay más variedad. ¿Me sacas esa lista en la compu?',
        task: 'Agrupa `gatos` por `color` y muéstrame `color` y `cantidad` solo si hay más de 2 gatos.',
        solution: 'SELECT color, COUNT(*) AS cantidad FROM gatos GROUP BY color HAVING COUNT(*) > 2;',
        concept: 'HAVING — Filtrar grupos tras agrupar',
        explanation: '`WHERE` filtra filas **antes** de agrupar. `HAVING` filtra grupos **después** de `GROUP BY`. Usa agregados como `COUNT(*)`.',
        hints: [
            '`HAVING` va después de `GROUP BY` y puede usar funciones de agregado.',
            '`WHERE` no puede usar `COUNT(*)`; para eso está `HAVING`.',
            'Prueba: `SELECT color, COUNT(*) AS cantidad FROM gatos GROUP BY color HAVING COUNT(*) > 2;`'
        ],
        orderMatters: false,
        expectedColumns: ['color', 'cantidad'],
        expectedRowCount: 2
    },
    {
        id: 14,
        difficulty: 'avanzado',
        title: 'Clasificar gatos por edad',
        character: 'Coordinadora de adopciones',
        lesson: '**`CASE`** crea columnas derivadas con lógica condicional.\n\n**Ejemplo:**\n`SELECT nombre, edad, CASE WHEN edad < 2 THEN \'Cachorro\' WHEN edad <= 7 THEN \'Adulto\' ELSE \'Mayor\' END AS etapa FROM gatos;`\n\nSe evalúan en orden; la primera condición verdadera gana.',
        story: 'Soy Elena, de adopciones. Voy a publicar las fichas y quiero clasificar a cada gato por edad: Cachorro, Adulto o Mayor. ¿Me lo calculas en la compu?',
        task: 'Muéstrame `nombre`, `edad` y `etapa` de `gatos`: menor de 2 = Cachorro; 2 a 7 = Adulto; más de 7 = Mayor.',
        solution: 'SELECT nombre, edad,\n       CASE\n         WHEN edad < 2 THEN \'Cachorro\'\n         WHEN edad <= 7 THEN \'Adulto\'\n         ELSE \'Mayor\'\n       END AS etapa\nFROM gatos;',
        concept: 'CASE — Lógica condicional en SQL',
        explanation: '`CASE WHEN ... THEN ... ELSE ... END` crea una columna derivada. Se evalúan en orden; la primera condición verdadera gana.',
        hints: [
            '`CASE WHEN ... THEN ... ELSE ... END` crea una columna derivada.',
            'Las condiciones se evalúan en orden; usa rangos crecientes.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'edad', 'etapa'],
        expectedRowCount: 10
    },
    {
        id: 15,
        difficulty: 'avanzado',
        title: 'Gatos más viejos que la media',
        character: 'Coordinadora de adopciones',
        lesson: 'Una **subconsulta** devuelve un valor que usa la consulta exterior.\n\n**Ejemplo:**\n`SELECT nombre, edad FROM gatos WHERE edad > (SELECT AVG(edad) FROM gatos);`\n\nLa subconsulta `(SELECT AVG(edad) FROM gatos)` devuelve un solo número (la media).',
        story: 'Soy Elena, de adopciones. Quiero comparar a los gatos con la edad media del refugio para ver cuáles son los más veteranos. ¿Me sacas la lista en la compu?',
        task: 'Muéstrame `nombre` y `edad` de `gatos` cuya `edad` supere el promedio de todos los gatos.',
        solution: 'SELECT nombre, edad FROM gatos WHERE edad > (SELECT AVG(edad) FROM gatos);',
        concept: 'Subconsulta — Consulta dentro de otra consulta',
        explanation: 'La subconsulta `(SELECT AVG(edad) FROM gatos)` devuelve un solo número (la media). La consulta exterior filtra con ese valor.',
        hints: [
            'Una subconsulta entre paréntesis puede devolver un valor único para comparar.',
            '`AVG(columna)` calcula la media.',
            'Prueba: `SELECT nombre, edad FROM gatos WHERE edad > (SELECT AVG(edad) FROM gatos);`'
        ],
        orderMatters: false,
        expectedColumns: ['nombre', 'edad'],
        expectedRowCount: 4
    },

    // ========== EXPERTO (16-20) ==========
    {
        id: 16,
        difficulty: 'experto',
        title: 'Gatos adoptados en Madrid (con CTE)',
        character: 'Director',
        lesson: '**`WITH` (CTE)** define un resultado temporal reutilizable.\n\n**Ejemplo:**\n`WITH madrid AS (SELECT id, nombre FROM duenos WHERE ciudad = \'Madrid\') SELECT g.nombre, m.nombre FROM adopciones a JOIN gatos g ON a.gato_id = g.id JOIN madrid m ON a.dueno_id = m.id;`\n\nMejora legibilidad en consultas complejas.',
        story: 'Soy Javier, director del refugio. Reviso el mapa de adopciones y quiero ver solo las de dueños de Madrid con una CTE. ¿Me la preparas en la compu?',
        task: 'Con una CTE, muéstrame `nombre_gato` y `nombre_dueno` de adopciones de dueños que vivan en Madrid.',
        solution: 'WITH madrid AS (\n  SELECT d.id AS dueno_id, d.nombre AS nombre_dueno\n  FROM duenos d\n  WHERE d.ciudad = \'Madrid\'\n)\nSELECT g.nombre AS nombre_gato, m.nombre_dueno\nFROM adopciones a\nJOIN gatos g ON a.gato_id = g.id\nJOIN madrid m ON a.dueno_id = m.dueno_id;',
        concept: 'WITH (CTE) — Expresiones de tabla común',
        explanation: '`WITH nombre AS (subconsulta)` define un resultado temporal reutilizable. Mejora legibilidad en consultas complejas.',
        hints: [
            '`WITH cte AS (SELECT ...)` crea una tabla temporal para la consulta principal.',
            'Luego usas `cte` como si fuera una tabla normal en los JOINs.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['nombre_gato', 'nombre_dueno'],
        expectedRowCount: 2
    },
    {
        id: 17,
        difficulty: 'experto',
        title: 'Dueños con más de un gato',
        character: 'Director',
        lesson: 'Agrupar por dueño, contar adopciones, y **`HAVING`** filtrar los que superan 1.\n\n**Ejemplo:**\n`SELECT d.nombre, COUNT(*) FROM adopciones a JOIN duenos d ON a.dueno_id = d.id GROUP BY d.nombre HAVING COUNT(*) > 1;`',
        story: 'Soy Javier, director. Quiero reconocer a los dueños que han adoptado más de un gato para agradecerles. ¿Me haces la lista en la compu?',
        task: 'Agrupa las adopciones por dueño y muéstrame `nombre_dueno` y `gatos_adoptados` solo para dueños con más de 1 gato.',
        solution: 'SELECT d.nombre AS nombre_dueno, COUNT(*) AS gatos_adoptados\nFROM adopciones a\nJOIN duenos d ON a.dueno_id = d.id\nGROUP BY d.nombre\nHAVING COUNT(*) > 1;',
        concept: 'Agrupación + HAVING — Filtrar agregados',
        explanation: 'Agrupamos por dueño, contamos adopciones por dueño, y `HAVING` deja solo los que superan 1.',
        hints: [
            'Une adopciones con dueños, agrupa por nombre de dueño.',
            '`HAVING COUNT(*) > 1` filtra los grupos tras contar.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['nombre_dueno', 'gatos_adoptados'],
        expectedRowCount: 2
    },
    {
        id: 18,
        difficulty: 'experto',
        title: 'Nombres de gatos negros y blancos (UNION)',
        character: 'Director',
        lesson: '**`UNION`** une resultados de dos consultas y elimina duplicados. `UNION ALL` los mantiene.\n\n**Ejemplo:**\n`SELECT nombre FROM gatos WHERE color = \'negro\' UNION SELECT nombre FROM gatos WHERE color = \'blanco`;\n\nAmbos SELECTs deben tener mismas columnas.',
        story: 'Soy Javier, director. Necesito una lista única con los nombres de todos los gatos negros y blancos, sin repetir. ¿Me la sacas en la compu?',
        task: 'Muéstrame una columna `nombre` con la unión sin duplicados de gatos `negro` y `blanco`.',
        solution: 'SELECT nombre FROM gatos WHERE color = \'negro\'\nUNION\nSELECT nombre FROM gatos WHERE color = \'blanco\';',
        concept: 'UNION — Unir resultados de dos consultas (sin duplicados)',
        explanation: '`UNION` combina filas de dos SELECTs y elimina duplicados. `UNION ALL` los mantendría. Ambas partes deben tener mismas columnas.',
        hints: [
            '`UNION` une dos SELECTs y quita duplicados. `UNION ALL` no los quita.',
            'Ambos SELECTs deben tener el mismo número y tipo de columnas.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['nombre'],
        expectedRowCount: 5
    },
    {
        id: 19,
        difficulty: 'experto',
        title: 'Ranking de edad por color (ventana)',
        character: 'Director',
        lesson: '**Funciones de ventana** — `ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)` numera filas dentro de cada grupo.\n\n**Ejemplo:**\n`SELECT nombre, color, edad, ROW_NUMBER() OVER (PARTITION BY color ORDER BY edad DESC) AS puesto FROM gatos;`\n\nRequiere SQLite 3.25+ (incluido en sql.js).',
        story: 'Soy Javier, director. Para el ranking interno quiero numerar a los gatos de cada color de mayor a menor edad. ¿Me lo calculas en la compu?',
        task: 'Numera por edad dentro de cada color y muéstrame `nombre`, `color`, `edad` y `puesto` (1 = más viejo).',
        solution: 'SELECT nombre, color, edad,\n       ROW_NUMBER() OVER (PARTITION BY color ORDER BY edad DESC) AS puesto\nFROM gatos;',
        concept: 'Funciones de ventana — ROW_NUMBER() OVER',
        explanation: '`ROW_NUMBER() OVER (PARTITION BY color ORDER BY edad DESC)` numera filas dentro de cada color (partition), ordenadas por edad descendente. Requiere SQLite 3.25+ (incluido en sql.js).',
        hints: [
            '`PARTITION BY` divide en grupos (como GROUP BY pero sin agregar).',
            '`ORDER BY` dentro de OVER define el orden del numerado.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: true,
        expectedColumns: ['nombre', 'color', 'edad', 'puesto'],
        expectedRowCount: 10
    },
    {
        id: 20,
        difficulty: 'experto',
        title: 'Caso final: Gato más joven adoptado por ciudad',
        character: 'Director',
        lesson: 'CTE + Ventana — Combina todo para un caso real.\n\n**Ejemplo:**\n`WITH adopciones_con_datos AS (SELECT d.ciudad, g.nombre, g.edad, ROW_NUMBER() OVER (PARTITION BY d.ciudad ORDER BY g.edad ASC) AS rn FROM adopciones a JOIN gatos g ON a.gato_id = g.id JOIN duenos d ON a.dueno_id = d.id) SELECT ciudad, nombre, edad FROM adopciones_con_datos WHERE rn = 1;`',
        story: 'Soy Javier, director. Estoy cerrando la memoria anual y en cada ciudad quiero ver cuál fue el gato más joven adoptado. ¿Me lo sacas en la compu?',
        task: 'Muéstrame `ciudad`, `nombre_gato` y `edad` del gato más joven adoptado en cada ciudad.',
        solution: 'WITH adopciones_con_datos AS (\n  SELECT d.ciudad, g.nombre AS nombre_gato, g.edad,\n         ROW_NUMBER() OVER (PARTITION BY d.ciudad ORDER BY g.edad ASC) AS rn\n  FROM adopciones a\n  JOIN gatos g ON a.gato_id = g.id\n  JOIN duenos d ON a.dueno_id = d.id\n)\nSELECT ciudad, nombre_gato, edad\nFROM adopciones_con_datos\nWHERE rn = 1;',
        concept: 'CTE + Ventana — Caso real combinando todo',
        explanation: 'La CTE prepara datos uniendo 3 tablas y numera por ciudad (más joven = 1). La consulta exterior filtra `rn = 1` para obtener el top 1 por ciudad.',
        hints: [
            'Primero une las 3 tablas en una CTE para tener ciudad, gato, edad.',
            'Usa `ROW_NUMBER() OVER (PARTITION BY ciudad ORDER BY edad ASC)` para rankear.',
            'Luego filtra `WHERE rn = 1` en la consulta exterior.',
            'Prueba copiando la solución completa.'
        ],
        orderMatters: false,
        expectedColumns: ['ciudad', 'nombre_gato', 'edad'],
        expectedRowCount: 6
    }
];

/**
 * Obtiene un nivel por ID.
 * @param {number} id
 * @returns {Level|undefined}
 */
export function getLevel(id) {
    return LEVELS.find(l => l.id === id);
}

/**
 * Obtiene todos los niveles de una dificultad.
 * @param {'basico'|'intermedio'|'avanzado'|'experto'} difficulty
 * @returns {Level[]}
 */
export function getLevelsByDifficulty(difficulty) {
    return LEVELS.filter(l => l.difficulty === difficulty);
}

/**
 * Valida la solución de un nivel ejecutando la consulta del usuario
 * y comparando con la solución esperada.
 * @param {number} levelId
 * @param {string} userSql
 * @returns {Promise<{ok: boolean, diff: string, userResult: any, expectedResult: any}>}
 */
export async function validateLevel(levelId, userSql) {
    const level = getLevel(levelId);
    if (!level) return { ok: false, diff: 'Nivel no encontrado', userResult: null, expectedResult: null };

    const [userRes, expectedRes] = await Promise.all([
        runQuery(userSql),
        runQuery(level.solution)
    ]);

    if (userRes.error) {
        return { ok: false, diff: userRes.error, userResult: userRes, expectedResult: expectedRes };
    }

    const cmp = compareResults(expectedRes, userRes, level.orderMatters);
    return { ok: cmp.ok, diff: cmp.diff, userResult: userRes, expectedResult: expectedRes };
}

// compareResults vive en engine.js y se reexporta desde aquí para tests.
export { compareResults };