---
name: sincronizar-ml
description: Sincroniza propiedades desde MercadoLibre / Portal Inmobiliario. Usalo cuando la usuaria diga "sincronizar propiedades", "traer nuevas propiedades", "actualizar catálogo", "bajar del portal", "sync", "refrescar".
---

Llamá al tool `sincronizar_ml` del MCP `viacalo` con `offset: 0, limit: 20`.

Si hay más de 20 propiedades activas en ML, correlo en tandas: primero offset=0, después offset=20, después offset=40, etc. Cada tanda tarda ~4 minutos.

Al terminar cada tanda, mostrá el resultado: {added, updated, failed, duration_ms}.

El sync corre igualmente todos los días a las 9am UTC automáticamente. Este skill es para forzar un sync inmediato.
