---
name: nuevo-lead
description: Registra un nuevo lead en el CRM cuando la usuaria recibe un contacto. Usalo con frases como "me llamó Fulano", "vino un lead", "nuevo contacto", "agregar prospecto", "María busca casa en Vitacura", "acabo de hablar con".
---

Extraé del pedido de la usuaria lo que tengas y llamá al tool `crear_lead` del MCP `viacalo`.

Campos:
- `full_name` (obligatorio) — si no lo dice, preguntá
- `phone` o `email` (recomendado)
- `operation`: sale (compra) o rent (arriendo)
- `budget_max_uf` — presupuesto tope
- `preferred_communes` — comunas de interés como array
- `min_bedrooms` — dorms mínimos
- `free_text_wants` — descripción libre de lo que busca
- `source`: whatsapp, llamada, referido, evento, portal

**No inventes datos.** Si falta el nombre, primero preguntá; si falta lo demás, creá el lead con lo que tengas.

Después de crear, ofrecele:
- Ver matches sugeridos (`matches_para_lead` con el id que devolvió)
- Añadir una nota (`agregar_nota_lead`)
