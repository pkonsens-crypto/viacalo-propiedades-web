---
name: liquidar-propietarios
description: Genera las liquidaciones del mes para pagar a los propietarios. Usalo cuando la usuaria diga "liquidar propietarios", "pagar dueños", "liquidaciones del mes", "cuánto le debo a los propietarios", "cerrar mes".
---

Llamá al tool `generar_liquidaciones` del MCP `viacalo`.

Si la usuaria menciona un mes, convertilo a YYYY-MM-01 como `periodo`. Si no, usa el mes actual.

**Importante**: sólo genera liquidaciones para cobros que YA están marcados como pagados. Si dice "no me creó ninguna" probablemente sea porque no hay cobros pagados aún — sugerí `listar_cobros` filtrado por estado="pagado".

Después mostrá:
- Cuántas liquidaciones se crearon
- Cuántos propietarios involucrados

Ofrecele:
- Ver reportes ejecutivos para ver el neto total a pagar (usar `reportes_ejecutivos`)
- Enviar magic link a un propietario específico para que vea su cartola (usar skill `enviar-magic-link`)
