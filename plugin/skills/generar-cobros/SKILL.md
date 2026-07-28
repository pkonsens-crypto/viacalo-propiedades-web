---
name: generar-cobros
description: Genera los cobros mensuales de arriendo del período. Usalo cuando la usuaria diga "generar cobros", "cobros del mes", "emitir cobros de agosto", "correr facturación", "cobros mensuales".
---

Llamá al tool `generar_cobros_mensuales` del MCP `viacalo`.

Si la usuaria menciona un mes específico (ej: "agosto 2026"), convertilo a formato YYYY-MM-01 y pasalo como `periodo`. Si no, el default es el mes actual.

Después, mostrá el resumen: cuántos cobros se crearon, cuántos se saltaron (ya existían).

Ofrecele:
- Ver los cobros pendientes de este mes (usar `listar_cobros`)
- Generar liquidaciones a propietarios cuando los cobros estén pagados (usar skill `liquidar-propietarios`)
