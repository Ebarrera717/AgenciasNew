---
name: schema-ddl-parity-guardian
description: Principio universal de arquitectura y validación obligatoria para garantizar la paridad total entre el modelo ORM (prisma/schema.prisma), el DDL incremental de actualización (PostgreSQL y SQL Server) y la unicidad de Stored Procedures/Funciones antes de liberar cualquier actualizador a producción.
---

# Guardián de Paridad de Esquema y DDL Incremental (`schema-ddl-parity-guardian`)

## 1. Principio Universal de Arquitectura

> **Ningún cambio de esquema (tabla nueva o columna nueva) ni ningún Stored Procedure/Función que referencie una columna puede llegar a un actualizador de producción sin que su declaración DDL idempotente (`CREATE TABLE IF NOT EXISTS` / `IF OBJECT_ID IS NULL` y `ADD COLUMN IF NOT EXISTS` / `IF COL_LENGTH IS NULL ALTER TABLE ... ADD`) esté incluida y ejecutada ANTES de la compilación de SPs y funciones.**

En sistemas que distribuyen actualizadores incrementales a bases de datos de clientes con versiones heterogéneas, no basta con que el código funcione en una base de desarrollo donde las columnas ya existen. La única garantía real contra errores de columna inválida (`Msg 207` en SQL Server / `42703` en PostgreSQL) es la **paridad verificada automáticamente entre el modelo de datos y el artefacto actualizador**.

---

## 2. Causa Raíz que Resuelve

1. **Deriva entre ORM y DDL**: Agregar campos en `prisma/schema.prisma` o en SPs sin agregar el `ALTER TABLE ... ADD` idempotente en el DDL del actualizador (`SQL/SqlServer/01_Tables.sql`, `SQL/SqlServer/Table/*.sql`, `SQL/PostgreSQL/Table/Alter_New_Columns.sql`).
2. **Archivos DDL huérfanos fuera del pipeline de empaquetado**: Crear scripts en carpetas de tablas incrementales (`SQL/SqlServer/Table/*.sql`) sin que el generador del actualizador (`deploy/sync_sqlserver_updater.js`) los concatene en la sección de DDL.
3. **Duplicación de objetos en compilados**: Incluir un mismo Stored Procedure o Función más de una vez al combinar archivos base y archivos standalone.

---

## 3. Reglas Obligatorias de Desarrollo y Liberación

### Regla 1 — Regla de los 3 Puntos por Cada Nueva Columna o Tabla
Toda nueva tabla o columna DEBE declararse simultáneamente en:
1. **ORM**: `prisma/schema.prisma`.
2. **DDL PostgreSQL**: `SQL/PostgreSQL/Table/Alter_New_Columns.sql` (o su archivo en `SQL/PostgreSQL/Table/*.sql`) usando `IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`.
3. **DDL SQL Server**: `SQL/SqlServer/01_Tables.sql` (o su archivo en `SQL/SqlServer/Table/*.sql`) usando:
   - `IF OBJECT_ID('dbo.Tabla', 'U') IS NULL CREATE TABLE ...`
   - `IF COL_LENGTH('dbo.Tabla', 'columna') IS NULL ALTER TABLE dbo.[Tabla] ADD [columna] <tipo> NULL;`

### Regla 2 — Inclusión Automática de DDL Incremental en el Actualizador
El generador de actualizador SQL Server (`deploy/sync_sqlserver_updater.js`) DEBE:
- Incluir automáticamente todos los scripts en `SQL/SqlServer/Table/*.sql` (ordenados determinísticamente) dentro de la **Sección 1 (DDL)**, **siempre antes** de la compilación de Stored Procedures y Funciones (**Sección 3**).
- Verificar antes de concatenar archivos standalone que el SP/función no exista ya en `03_Functions_And_SPs.sql` para evitar compilaciones duplicadas.

### Regla 3 — Validación Automática Pre-Liberación (`validate_sqlserver_ddl_parity.js`)
Todo cambio de esquema o regeneración del actualizador SQL Server DEBE ejecutarse con:
```bash
node deploy/sync_sqlserver_updater.js
node scripts/validate_sqlserver_ddl_parity.js
```
El validador (`scripts/validate_sqlserver_ddl_parity.js`) audita:
1. Que cada `model` y cada campo escalar de `prisma/schema.prisma` exista en un `CREATE TABLE` o `ALTER TABLE ... ADD` dentro de `SQL/SqlServer/ActualizadorSERVER.sql`.
2. Que ningún `PROCEDURE` o `FUNCTION` aparezca definido más de una vez en la sección de SPs.
3. En modo estricto (`node deploy/sync_sqlserver_updater.js --strict` o ejecución directa del validador), bloquea el proceso con **Exit Code 1** ante cualquier brecha.

### Regla 4 — Idempotencia Obligatoria en Producción
- Todo `ALTER TABLE ... ADD` debe estar protegido contra ejecución repetida (`IF COL_LENGTH(...) IS NULL` en SQL Server; `ADD COLUMN IF NOT EXISTS` en PostgreSQL) para que el actualizador pueda ejecutarse múltiples veces sobre bases nuevas o antiguas sin error.
- Si una columna requiere `DEFAULT`, usar un nombre explícito de constraint (`CONSTRAINT DF_Tabla_Columna DEFAULT ...`) y mantenerlo protegido por `IF COL_LENGTH(...) IS NULL`.

### Regla 5 — Orden Estricto de Secciones en el Actualizador
Todo actualizador distribuido debe respetar el orden:
1. **Sección 1**: Tablas y columnas idempotentes (`CREATE TABLE` / `ALTER TABLE ... ADD`).
2. **Sección 2**: Semillas y parámetros no destructivos.
3. **Sección 3**: Stored Procedures, funciones y vistas (una sola definición por objeto).

---

## 4. Checklist de Cumplimiento antes de Liberar

- [ ] Cada tabla/columna nueva está en `prisma/schema.prisma`, DDL PostgreSQL y DDL SQL Server.
- [ ] Todos los `ALTER TABLE ... ADD` están protegidos con `COL_LENGTH(...) IS NULL` / `IF NOT EXISTS`.
- [ ] Se ejecutó `node deploy/sync_sqlserver_updater.js` sin errores y se verificó paridad SHA-256 en las 4 copias de `ActualizadorSERVER.sql` / `Actualizador.sql`.
- [ ] Se revisó la salida de `node scripts/validate_sqlserver_ddl_parity.js` confirmando **0 columnas faltantes nuevas** y **0 SPs/funciones duplicados**.
- [ ] Antes de entregar un release crítico, se validó la ejecución del actualizador en una BD de pruebas (nunca contra `ZeusAgencias_23`).
