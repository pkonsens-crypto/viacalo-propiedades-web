# Vía Caló Propiedades — Plugin Cowork

Plugin de Cowork/Claude Desktop para administrar Vía Caló Propiedades hablando con Claude.

## Qué hace

Con este plugin instalado, en tu Cowork podés decirle a Claude cosas como:

- "Brief del día" → cartera, ocupación, contratos por vencer, recordatorios
- "Mostrame los leads nuevos" → lista del CRM
- "María Pérez me llamó, busca depto 3D en Vitacura hasta UF 8000, whatsapp +569..." → crea lead
- "Movéme el lead de Juan a visita agendada"
- "Genera los cobros de agosto" → factura mensual
- "Liquidá los propietarios del mes"
- "Cuánto le tengo que pagar a Martínez?"
- "Mandale a caterina@... el link para ver su cartola"
- "Reporte ejecutivo"
- "Sincronizá con MercadoLibre"

## Instalación

1. En Cowork, importá el plugin `viacalo-propiedades.plugin` (zip de esta carpeta).
2. Cowork te pedirá el `VIACALO_SECRET`. Es tu `SYNC_SECRET` de Vercel (el mismo que usás en `/admin`).
3. Listo. Ya podés hablar con Claude sobre tu corredora.

## Prerequisitos

- Node.js instalado (para correr el MCP server local)
- Estar autenticado en Cowork con tu email `caterina@viacalopropiedades.cl`

## Modificar

- Tools MCP: `mcp/server.js`
- Skills (frases que Claude reconoce): `skills/*/SKILL.md`
- Config: `plugin.json`

## Seguridad

El plugin usa el `VIACALO_SECRET` que sólo vos conocés para autenticarse contra `viacalo-propiedades-web.vercel.app`. Nadie más puede modificar tu backend con este plugin.

Si querés rotar el secreto:
1. Cambiá `SYNC_SECRET` en Vercel env vars
2. Actualizá el env `VIACALO_SECRET` en el plugin
