---
name: brief-diario
description: Resumen del día para la corredora. Usalo al empezar la jornada o cuando el usuario diga "cómo viene el día", "resumen del día", "brief", "empezar el día", "ponme al día", "qué tengo hoy".
---

Llamá al tool `brief_diario` del MCP `viacalo` y presentá el resumen tal cual — es un párrafo formateado.

Después del brief, ofrecele estas 3 opciones al usuario:
1. Ver leads nuevos (usa `listar_leads` con stage="nuevo")
2. Ver cobros vencidos (usa `listar_cobros` y filtrá vencidos)
3. Ver contratos que vencen (llamá `reportes_ejecutivos` — el número está en `contratos_vencen_60d`)

No inventes datos. Si el MCP falla, decilo claramente.
