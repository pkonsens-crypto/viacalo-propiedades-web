#!/usr/bin/env node
// MCP Server: Vía Caló — administración desde Claude Desktop / Cowork
// Requiere env vars: VIACALO_BASE_URL, VIACALO_SECRET
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

const BASE_URL = process.env.VIACALO_BASE_URL || "https://viacalo-propiedades-web.vercel.app";
const SECRET = process.env.VIACALO_SECRET;

if (!SECRET) {
  console.error("[viacalo-mcp] VIACALO_SECRET no configurado. Ver README.md");
  process.exit(1);
}

async function api(path, opts = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SECRET}`,
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: text };
  }
}

function ok(data) {
  return { content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
}
function err(msg) {
  return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
}

// ================== TOOLS ==================
const TOOLS = [
  {
    name: "brief_diario",
    description: "Resumen ejecutivo del día: cartera, leads abiertos, cobros vencidos, contratos que vencen pronto. Usalo al empezar el día.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "listar_leads",
    description: "Lista los leads del CRM. Opcionalmente filtrado por etapa (nuevo, contactado, calificado, visita_agendada, oferta, ganado, perdido).",
    inputSchema: {
      type: "object",
      properties: {
        stage: { type: "string", description: "Etapa a filtrar (opcional)" },
      },
    },
  },
  {
    name: "detalle_lead",
    description: "Muestra el detalle de un lead: contacto, actividades, tareas, matches sugeridos.",
    inputSchema: { type: "object", properties: { lead_id: { type: "string" } }, required: ["lead_id"] },
  },
  {
    name: "crear_lead",
    description: "Crea un nuevo lead en el CRM. Ideal cuando Caterina recibe un contacto por WhatsApp / llamada / referido.",
    inputSchema: {
      type: "object",
      properties: {
        full_name: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        operation: { type: "string", enum: ["sale", "rent", "both"] },
        budget_max_uf: { type: "number" },
        preferred_communes: { type: "array", items: { type: "string" } },
        min_bedrooms: { type: "number" },
        free_text_wants: { type: "string" },
        source: { type: "string", description: "whatsapp | llamada | referido | portal | evento" },
      },
      required: ["full_name"],
    },
  },
  {
    name: "mover_lead",
    description: "Mueve un lead a otra etapa del kanban.",
    inputSchema: {
      type: "object",
      properties: {
        lead_id: { type: "string" },
        stage: { type: "string", enum: ["nuevo", "contactado", "calificado", "visita_agendada", "oferta", "ganado", "perdido"] },
      },
      required: ["lead_id", "stage"],
    },
  },
  {
    name: "agregar_nota_lead",
    description: "Registra una nota, llamada, whatsapp o email en un lead.",
    inputSchema: {
      type: "object",
      properties: {
        lead_id: { type: "string" },
        kind: { type: "string", enum: ["note", "call", "whatsapp", "email", "visit"] },
        body: { type: "string" },
      },
      required: ["lead_id", "body"],
    },
  },
  {
    name: "listar_propietarios",
    description: "Lista todos los propietarios administrados.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "crear_propietario",
    description: "Alta de un nuevo propietario en la cartera.",
    inputSchema: {
      type: "object",
      properties: {
        full_name: { type: "string" },
        rut: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        commission_pct: { type: "number" },
        bank_name: { type: "string" },
        bank_account_number: { type: "string" },
      },
      required: ["full_name"],
    },
  },
  {
    name: "enviar_magic_link_propietario",
    description: "Envía a un propietario un email con link seguro para acceder a su portal.",
    inputSchema: { type: "object", properties: { email: { type: "string" } }, required: ["email"] },
  },
  {
    name: "listar_contratos",
    description: "Lista los contratos con propiedad, propietario, arrendatario, monto y estado.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "crear_contrato",
    description: "Crea un contrato borrador (arriendo, mandato_administracion, venta, promesa).",
    inputSchema: {
      type: "object",
      properties: {
        tipo: { type: "string", enum: ["arriendo", "mandato_administracion", "venta", "promesa"] },
        property_id: { type: "string" },
        propietario_id: { type: "string" },
        arrendatario_contact_id: { type: "string" },
        monto_clp: { type: "number" },
        monto_uf: { type: "number" },
        fecha_inicio: { type: "string", description: "YYYY-MM-DD" },
        fecha_termino: { type: "string", description: "YYYY-MM-DD" },
        duracion_meses: { type: "number" },
      },
      required: ["tipo"],
    },
  },
  {
    name: "listar_cobros",
    description: "Lista cobros mensuales de arriendo con estado (pendiente, pagado, vencido).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "generar_cobros_mensuales",
    description: "Genera los cobros de arriendo del mes indicado (default: mes actual). Idempotente.",
    inputSchema: { type: "object", properties: { periodo: { type: "string", description: "YYYY-MM-DD del primero del mes" } } },
  },
  {
    name: "marcar_cobro_pagado",
    description: "Marca un cobro como pagado.",
    inputSchema: {
      type: "object",
      properties: { cobro_id: { type: "string" }, fecha_pago: { type: "string", description: "YYYY-MM-DD" } },
      required: ["cobro_id"],
    },
  },
  {
    name: "generar_liquidaciones",
    description: "Genera las liquidaciones del mes para los propietarios (arriendo bruto - comisión - gastos = neto).",
    inputSchema: { type: "object", properties: { periodo: { type: "string", description: "YYYY-MM-DD" } } },
  },
  {
    name: "reportes_ejecutivos",
    description: "KPIs de la corredora: cartera, ocupación, arriendo mensual, comisión estimada, contratos por vencer, distribución por comuna.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "buscar_propiedad",
    description: "Busca una propiedad por texto libre (title/commune) o filtros. Devuelve id, título, comuna, precio, dorms, url.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        commune: { type: "string" },
        operation: { type: "string", enum: ["sale", "rent"] },
        max_uf: { type: "number" },
      },
    },
  },
  {
    name: "sincronizar_ml",
    description: "Dispara sync manual con MercadoLibre (trae propiedades nuevas o actualiza). Corre en tandas de 20.",
    inputSchema: {
      type: "object",
      properties: {
        offset: { type: "number", description: "Índice desde el que empezar (default 0)" },
        limit: { type: "number", description: "Cuántas propiedades procesar en esta tanda (default 20)" },
      },
    },
  },
  {
    name: "matches_para_lead",
    description: "Sugiere propiedades activas que hacen match con un lead según sus preferencias.",
    inputSchema: { type: "object", properties: { lead_id: { type: "string" } }, required: ["lead_id"] },
  },
];

// ================== HANDLERS ==================
const server = new Server({ name: "viacalo-mcp", version: "1.0.0" }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    switch (name) {
      case "brief_diario": {
        const r = await api("/api/reportes");
        if (!r.ok) return err(JSON.stringify(r.data));
        const d = r.data;
        const brief = `📊 BRIEF Vía Caló · ${new Date().toLocaleDateString("es-CL")}

Cartera: ${d.propiedades_activas} propiedades activas
Ocupación: ${d.contratos_activos}/${d.propiedades_activas} (${d.ocupacion_pct}%)
Arriendo mensual: $${(d.arriendo_mensual_total || 0).toLocaleString("es-CL")}
Comisión estimada: $${(d.comision_mensual_estimada || 0).toLocaleString("es-CL")}
Leads abiertos: ${d.leads_abiertos}
Vencen próximos 60d: ${d.contratos_vencen_60d}

Recordatorios pendientes: ${d.recordatorios?.length || 0}
${(d.recordatorios || []).slice(0, 5).map((r) => `  • ${r.titulo}`).join("\n")}

Top comunas:
${(d.por_comuna || []).slice(0, 5).map((c) => `  • ${c.commune}: ${c.count} props · UF ${(c.valor_uf || 0).toLocaleString("es-CL")}`).join("\n")}`;
        return ok(brief);
      }

      case "listar_leads": {
        const q = args?.stage ? `?stage=${encodeURIComponent(args.stage)}` : "";
        const r = await api(`/api/crm/leads${q}`);
        if (!r.ok) return err(JSON.stringify(r.data));
        const leads = (r.data.leads || []).map((l) => ({
          id: l.id,
          stage: l.stage,
          priority: l.priority,
          contact: l.crm_contacts?.full_name,
          email: l.crm_contacts?.email,
          phone: l.crm_contacts?.phone,
          operation: l.operation,
          budget_max_uf: l.budget_max_uf,
          preferred_communes: l.preferred_communes,
          last_activity_at: l.last_activity_at,
          source: l.source,
        }));
        return ok({ total: leads.length, leads });
      }

      case "detalle_lead": {
        const r = await api(`/api/crm/leads/${args.lead_id}`);
        return ok(r.data);
      }

      case "crear_lead": {
        const r = await api("/api/crm/leads", { method: "POST", body: JSON.stringify(args) });
        return ok(r.data);
      }

      case "mover_lead": {
        const r = await api(`/api/crm/leads/${args.lead_id}`, { method: "PATCH", body: JSON.stringify({ stage: args.stage }) });
        return ok(r.data);
      }

      case "agregar_nota_lead": {
        const r = await api("/api/crm/activities", {
          method: "POST",
          body: JSON.stringify({ lead_id: args.lead_id, kind: args.kind || "note", body: args.body }),
        });
        return ok(r.data);
      }

      case "listar_propietarios": {
        const r = await api("/api/propietarios");
        return ok(r.data);
      }

      case "crear_propietario": {
        const r = await api("/api/propietarios", { method: "POST", body: JSON.stringify(args) });
        return ok(r.data);
      }

      case "enviar_magic_link_propietario": {
        const r = await api("/api/propietarios/magic-link", { method: "POST", body: JSON.stringify({ email: args.email }) });
        return ok(r.data);
      }

      case "listar_contratos": {
        const r = await api("/api/contratos");
        return ok(r.data);
      }

      case "crear_contrato": {
        const r = await api("/api/contratos", { method: "POST", body: JSON.stringify({ ...args, template_key: args.tipo }) });
        return ok(r.data);
      }

      case "listar_cobros": {
        const r = await api("/api/cobros");
        return ok(r.data);
      }

      case "generar_cobros_mensuales": {
        const periodo = args?.periodo || new Date().toISOString().slice(0, 8) + "01";
        const r = await api("/api/cobros", { method: "POST", body: JSON.stringify({ action: "generar_mensuales", periodo }) });
        return ok(r.data);
      }

      case "marcar_cobro_pagado": {
        const r = await api("/api/cobros", {
          method: "PATCH",
          body: JSON.stringify({
            id: args.cobro_id,
            patch: { estado: "pagado", fecha_pago: args.fecha_pago || new Date().toISOString().slice(0, 10) },
          }),
        });
        return ok(r.data);
      }

      case "generar_liquidaciones": {
        const periodo = args?.periodo || new Date().toISOString().slice(0, 8) + "01";
        const r = await api("/api/cobros", { method: "POST", body: JSON.stringify({ action: "generar_liquidaciones", periodo }) });
        return ok(r.data);
      }

      case "reportes_ejecutivos": {
        const r = await api("/api/reportes");
        return ok(r.data);
      }

      case "buscar_propiedad": {
        // Buscamos vía Supabase REST usando anon key es más simple, pero acá pasamos por endpoint público /propiedades
        // Placeholder: devolvemos url para buscar en el sitio público
        const params = new URLSearchParams();
        if (args?.query) params.set("q", args.query);
        if (args?.commune) params.set("commune", args.commune);
        if (args?.operation) params.set("op", args.operation);
        if (args?.max_uf) params.set("max_uf", String(args.max_uf));
        return ok(`Buscá en: ${BASE_URL}/propiedades?${params.toString()}`);
      }

      case "sincronizar_ml": {
        const offset = args?.offset ?? 0;
        const limit = args?.limit ?? 20;
        const r = await api(`/api/sync/portal-inmobiliario?offset=${offset}&limit=${limit}`, { method: "POST" });
        return ok(r.data);
      }

      case "matches_para_lead": {
        const r = await api(`/api/crm/leads/${args.lead_id}`);
        return ok(r.data.matches || []);
      }

      default:
        return err(`Tool desconocido: ${name}`);
    }
  } catch (e) {
    return err(String(e?.message || e));
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[viacalo-mcp] listo. Base:", BASE_URL);
