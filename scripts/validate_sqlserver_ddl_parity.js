/**
 * Validador bloqueante de paridad entre prisma/schema.prisma y ActualizadorSERVER.sql
 * y detector de Stored Procedures / Funciones duplicados.
 *
 * Uso:
 *   node scripts/validate_sqlserver_ddl_parity.js
 *
 * Sale con código 1 si:
 *   1. Algún campo escalar de prisma/schema.prisma no existe en el DDL (CREATE/ALTER) de ActualizadorSERVER.sql.
 *   2. Algún procedimiento o función T-SQL aparece definido más de una vez.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PRISMA_PATH = path.join(ROOT, 'prisma', 'schema.prisma');
const ACTUALIZADOR_PATH = path.join(ROOT, 'SQL', 'SqlServer', 'ActualizadorSERVER.sql');

const SCALAR_TYPES = new Set([
    'String', 'Boolean', 'Int', 'BigInt', 'Float', 'Decimal',
    'DateTime', 'Json', 'Bytes', 'Unsupported'
]);

function parsePrismaModels(content) {
    const models = new Map();
    const lines = content.split(/\r?\n/);
    let currentModel = null;
    let mappedTable = null;
    let fields = [];

    for (const raw of lines) {
        const line = raw.trim();
        if (!line || line.startsWith('//')) continue;

        const modelStart = line.match(/^model\s+(\w+)\s*\{/);
        if (modelStart) {
            currentModel = modelStart[1];
            mappedTable = currentModel;
            fields = [];
            continue;
        }

        if (currentModel && line === '}') {
            models.set(mappedTable.toLowerCase(), { model: currentModel, table: mappedTable, fields });
            currentModel = null;
            mappedTable = null;
            fields = [];
            continue;
        }

        if (!currentModel) continue;

        const tableMap = line.match(/^@@map\("([^"]+)"\)/);
        if (tableMap) {
            mappedTable = tableMap[1];
            continue;
        }

        if (line.startsWith('@@')) continue;

        // Ignorar campos marcados con @ignore
        if (/@ignore\b/.test(line)) continue;

        const fieldMatch = line.match(/^(\w+)\s+(\w+)(\[\])?\??/);
        if (!fieldMatch) continue;

        const [, fieldName, rawType, isArray] = fieldMatch;
        // Ignorar relaciones (arrays o tipos que no son escalares)
        if (isArray || !SCALAR_TYPES.has(rawType)) continue;

        const colMap = line.match(/@map\("([^"]+)"\)/);
        const colName = colMap ? colMap[1] : fieldName;
        fields.push(colName);
    }

    return models;
}

function splitSections(sql) {
    const s3Marker = 'SECCIÓN 3: COMPILACIÓN Y ACTUALIZACIÓN DE PROCEDIMIENTOS Y FUNCIONES';
    const idx = sql.indexOf(s3Marker);
    if (idx === -1) {
        return { ddlSection: sql, spsSection: '' };
    }
    return {
        ddlSection: sql.slice(0, idx),
        spsSection: sql.slice(idx)
    };
}

function parseSqlServerDdl(ddlSql) {
    const createTables = new Map(); // tableLower -> Set(colLower)
    const alterCols = new Map();    // tableLower -> Set(colLower)

    const ensure = (map, tbl) => {
        const k = tbl.toLowerCase();
        if (!map.has(k)) map.set(k, new Set());
        return map.get(k);
    };

    // 1. Parsear CREATE TABLE [dbo].[Tabla] ( ... )
    const createRe = /CREATE\s+TABLE\s+(?:\[?dbo\]?\.)?\[?([A-Za-z0-9_]+)\]?\s*\(/gi;
    let match;
    while ((match = createRe.exec(ddlSql)) !== null) {
        const tableName = match[1];
        const colSet = ensure(createTables, tableName);

        // Encontrar paréntesis de cierre balanceado
        let depth = 1;
        let i = createRe.lastIndex;
        while (i < ddlSql.length && depth > 0) {
            if (ddlSql[i] === '(') depth++;
            else if (ddlSql[i] === ')') depth--;
            i++;
        }
        const body = ddlSql.slice(createRe.lastIndex, i - 1);
        for (const rawLine of body.split(/\r?\n/)) {
            const line = rawLine.trim().replace(/^--.*$/, '').trim();
            if (!line) continue;
            if (/^(CONSTRAINT|PRIMARY\s+KEY|UNIQUE|FOREIGN\s+KEY|CHECK|INDEX)\b/i.test(line)) continue;
            const colMatch = line.match(/^\[?([A-Za-z0-9_]+)\]?\s+/);
            if (colMatch) colSet.add(colMatch[1].toLowerCase());
        }
    }

    // 2. Parsear ALTER TABLE [dbo].[Tabla] ADD [col] ... (incluyendo múltiples columnas en una sola sentencia si aplica)
    const alterRe = /ALTER\s+TABLE\s+(?:\[?dbo\]?\.)?\[?([A-Za-z0-9_]+)\]?\s+ADD\s+\[?([A-Za-z0-9_]+)\]?\s+/gi;
    while ((match = alterRe.exec(ddlSql)) !== null) {
        const tableName = match[1];
        const colName = match[2];
        // Ignorar ALTER TABLE ... ADD CONSTRAINT ...
        if (/^(CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK)$/i.test(colName)) continue;
        ensure(alterCols, tableName).add(colName.toLowerCase());
    }

    return { createTables, alterCols };
}

function findDuplicateObjects(spsSql) {
    const counts = new Map();
    const re = /^\s*CREATE\s+(?:OR\s+ALTER\s+)?(PROC|PROCEDURE|FUNCTION)\s+(?:\[?dbo\]?\.)?\[?([A-Za-z0-9_]+)\]?/gim;
    let m;
    while ((m = re.exec(spsSql)) !== null) {
        const kind = m[1].toUpperCase().startsWith('PROC') ? 'PROCEDURE' : 'FUNCTION';
        const name = m[2];
        const key = `${kind}:${name.toLowerCase()}`;
        const entry = counts.get(key) || { kind, name, count: 0 };
        entry.count++;
        counts.set(key, entry);
    }
    return [...counts.values()].filter(e => e.count > 1);
}

function validateSqlServerDdlParity(options = {}) {
    const actualizadorPath = options.actualizadorPath || ACTUALIZADOR_PATH;
    const prismaPath = options.prismaPath || PRISMA_PATH;
    const throwOnError = options.throwOnError === true;

    console.log('\n================================================================');
    console.log('  VALIDADOR DE PARIDAD SCHEMA ↔ ACTUALIZADOR SQL SERVER         ');
    console.log('================================================================\n');

    if (!fs.existsSync(prismaPath)) {
        const msg = `No se encontró ${prismaPath}`;
        console.error(`❌ ${msg}`);
        if (throwOnError) throw new Error(msg);
        return false;
    }
    if (!fs.existsSync(actualizadorPath)) {
        const msg = `No se encontró ${actualizadorPath}`;
        console.error(`❌ ${msg}`);
        if (throwOnError) throw new Error(msg);
        return false;
    }

    const prismaContent = fs.readFileSync(prismaPath, 'utf8');
    const sqlContent = fs.readFileSync(actualizadorPath, 'utf8');

    const models = parsePrismaModels(prismaContent);
    const { spsSection } = splitSections(sqlContent);
    const { createTables, alterCols } = parseSqlServerDdl(sqlContent);
    const duplicates = findDuplicateObjects(spsSection);

    const missingTables = [];
    const missingColumns = [];

    for (const [tableKey, info] of models.entries()) {
        const created = createTables.get(tableKey);
        const altered = alterCols.get(tableKey);
        if (!created && !altered) {
            missingTables.push(info.table);
            continue;
        }
        for (const field of info.fields) {
            const fKey = field.toLowerCase();
            const inCreate = created && created.has(fKey);
            const inAlter = altered && altered.has(fKey);
            if (!inCreate && !inAlter) {
                missingColumns.push({ table: info.table, column: field });
            }
        }
    }

    let ok = true;

    if (missingTables.length > 0) {
        ok = false;
        console.error(`❌ Tablas de prisma/schema.prisma ausentes en DDL de ActualizadorSERVER.sql (${missingTables.length}):`);
        for (const t of missingTables) console.error(`   - ${t}`);
    }

    if (missingColumns.length > 0) {
        ok = false;
        console.error(`❌ Columnas de prisma/schema.prisma ausentes en DDL (CREATE/ALTER) de ActualizadorSERVER.sql (${missingColumns.length}):`);
        for (const c of missingColumns) console.error(`   - ${c.table}.${c.column}`);
    }

    if (duplicates.length > 0) {
        ok = false;
        console.error(`❌ Objetos T-SQL duplicados en ActualizadorSERVER.sql (${duplicates.length}):`);
        for (const d of duplicates) console.error(`   - ${d.kind} dbo.${d.name} (${d.count} veces)`);
    }

    if (ok) {
        console.log(`✅ Paridad verificada: ${models.size} modelos Prisma cubiertos y 0 SPs/funciones duplicados.`);
    } else {
        const msg = 'Validación de paridad Schema ↔ ActualizadorSERVER.sql falló.';
        console.error(`\n❌ ${msg}`);
        if (throwOnError) throw new Error(msg);
    }

    return ok;
}

if (require.main === module) {
    const ok = validateSqlServerDdlParity();
    process.exit(ok ? 0 : 1);
}

module.exports = { validateSqlServerDdlParity };
