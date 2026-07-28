---
name: ver-leads
description: Muestra los leads del CRM. Usalo cuando el usuario diga "mostrame los leads", "quién me contactó", "leads nuevos", "quién quiere comprar", "quién quiere arrendar", "pipeline", "prospectos".
---

Usá el tool `listar_leads` del MCP `viacalo`.

Si el usuario menciona una etapa específica (nuevo, contactado, calificado, visita agendada, oferta, ganado, perdido), pasala como `stage`.

Presentá los leads en una tabla compacta: **Nombre · Contacto · Op · Presupuesto · Comunas · Última actividad**.

Al final, ofrecele:
- Ver detalle de un lead específico (usa `detalle_lead` con el id)
- Crear nuevo lead (usa `nuevo-lead` skill)
- Mover un lead de etapa (usa `mover_lead`)

Si un lead lleva más de 5 días sin actividad y está en "nuevo" o "contactado", marcalo con ⚠ para que la usuaria lo priorice.
