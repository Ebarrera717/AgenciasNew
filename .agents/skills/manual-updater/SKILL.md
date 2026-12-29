---
name: manual-updater
description: Actualiza y valida el manual interactivo de Korex en AgenciasNew. Usa esta skill al crear, modificar o retirar funcionalidades, corregir errores, cambiar pantallas, permisos, parámetros, API o procedimientos de datos, y al auditar las guías antes de una entrega.
---

# Mantenimiento del manual operativo de Korex

Trabaja desde la raíz del repositorio. Revisa `git status --short`, los cambios preparados y sin preparar y los archivos nuevos. Para una entrega con varios commits compara también con la base de la entrega. Si el usuario solicita únicamente una auditoría, informa de las diferencias sin editar archivos.

## 1. Revisar cada cambio desde el inicio

- El autor identifica la tarea del usuario, el perfil, los permisos, los parámetros y las pantallas afectadas. Incluye correcciones, integraciones, cambios de datos, procedimientos, configuración, instalación y actualizaciones. Compara el flujo anterior con el nuevo.
- Localiza las guías por código en `src/data/manual/modules.ts`. Actualízalas en la misma entrega. Conserva los códigos para mantener los enlaces. Si cambia una función interna, documenta cómo comprobar el resultado desde la aplicación o la administración. Evita cambios de relleno.
- Para una función nueva, añade una guía al módulo correspondiente con código único. Al retirar una función, elimina las instrucciones obsoletas, corrige enlaces y explica el flujo que la sustituye. Revisa también las guías relacionadas.
- Las tareas exclusivamente editoriales o de pruebas se revisan por su impacto. Explica en la solicitud de cambios cuándo el comportamiento sigue intacto.

## 2. Estándar de Redacción: 100% Funcional (Sin Jerga Técnica)

1. **PROHIBIDO incluir jerga técnica o código SQL en las descripciones del manual**:
   * NO colocar nombres crudos de funciones SQL (ej. NO escribir `fnCotizacionListar()` o `spCotizacionesCrear`).
   * NO mencionar cláusulas de código interno (ej. NO escribir `LEFT JOIN`, `HMAC-SHA256`, `XML XPath`, etc.).
2. **Código Amigable Comercial**:
   * Usar prefijos amigables como `COT-01`, `FAC-01`, `EJE-01`, `REP-01`, `LIC-01` o `MAE-01` a `MAE-XX`.
3. **Lenguaje Operativo**:
   * Escribir siempre en lenguaje descriptivo de negocio orientado al usuario final y administrador de la agencia.

---

## 3. Estructura Obligatoria de Registro en `src/data/manual/modules.ts`

Cada nuevo desarrollo u opción adicionada debe contar con la siguiente estructura completa:

```typescript
{
    code: 'MOD-01',                          // Código amigable comercial
    masterCode: 'NombreMasterBD',            // (Opcional) Código para filtrado automático con fnMasterList()
    name: 'Nombre Claro de la Nueva Opción',
    summary: 'Resumen ejecutivo de una línea sobre lo que realiza la opción.',
    concept: 'Explicación detallada del funcionamiento, propósito contable/comercial y comportamiento.',
    fields: [                                // Tabla de campos, botones y controles
        { 
            name: 'Nombre del Campo / Botón', 
            type: 'Tipo de Control (Texto, Selector, Switch, Imagen, etc.)', 
            description: 'Explicación de qué información requiere y qué hace al interactuar con él.' 
        }
    ],
    businessRules: [                        // Reglas de negocio y restricciones
        'Regla 1: Comportamiento o restricción de seguridad aplicable.'
    ],
    steps: [                                // Flujo operativo paso a paso
        {
            number: 1,
            title: 'Título del Paso 1',
            description: 'Explicación clara de cómo el usuario opera esta nueva función desde la pantalla.'
        }
    ]
}
```

---

## 4. Completar la guía y la ayuda contextual

1. Usa los rótulos reales de la interfaz. Explica quién puede actuar, qué necesita, qué debe pulsar, qué resultado debe observar y cómo proceder ante un error o un resultado parcial. Numera desde 1. Incluye campos y reglas aplicables.
2. Completa el ejemplo y las preguntas en `src/data/manual/lessons.ts` con el mismo código. Comprueba si la guía ya los define directamente. Usa datos ficticios y una comprobación segura que evite operaciones reales.
3. Revisa el enlace de `src/components/ScreenHelp.tsx`, el filtro de permisos y módulos en `src/app/api/manual/route.ts` y la portada en `src/app/dashboard/manual/page.tsx`. Comprueba que el perfil autorizado encuentre la ayuda y que las opciones restringidas respeten sus permisos.
4. Si cambia la pantalla, actualiza las imágenes de `public/manual/` y las marcas en `src/app/dashboard/manual/marked-screen.tsx`. Oculta datos sensibles. Verifica la posición de cada marca y la ampliación.

## 5. Verificar y entregar

Desde la raíz, con Node 24 y las dependencias instaladas:

- Antes del commit ejecuta `npm run test:manual`. Compara el directorio de trabajo con HEAD, incluidos archivos nuevos. Para revisar varios commits usa `npm run test:manual -- SHA_BASE` con el commit anterior a la entrega. Ejecuta también `npx tsc --noEmit`.
- Abre la aplicación con `npm run dev`. Entra desde la ayuda de la pantalla y desde `/dashboard/manual#CODIGO`. Busca por una palabra del cambio. Sigue los pasos con datos de prueba, comprueba las imágenes, el progreso, la respuesta a errores y las preguntas desplegables.
- En QA con licencia, perfil de acceso completo, QA_EMAIL y QA_PASS configurados de forma segura, ejecuta `node scripts/test-manual-all.cjs pg` (puerto 3441) y `node scripts/test-manual-all.cjs sql` (3442). Configura CHROME_PATH si corresponde. Registra por separado los resultados y los bloqueos. No declares verificado un motor sin ejecutar su prueba.
- El revisor contrasta la guía con la pantalla y los criterios de aceptación. Registra los códigos, pruebas y pendientes en la solicitud de cambios. Corrige diferencias antes de cerrar.

GitHub Actions revisa el catálogo en cada envío y solicitud de cambios. Exige cambios en modules.ts cuando detecta modificaciones en src (excepto los datos del manual), SQL, Prisma, deploy, recursos públicos de la aplicación, archivos de servidor o scripts SQL, BAT y PowerShell. Para rutas nuevas amplía checkImpact y sus pruebas. La revisión humana confirma que la guía modificada corresponde a la función y que sus instrucciones son correctas.

## 6. Informar del resultado

Relaciona cada cambio con el código y enlace de su guía. Resume los pasos, ejemplos, preguntas y recursos que actualizaste. Distingue las pruebas superadas, fallidas y pendientes. Si el cambio no afecta al manual, explica el motivo.
