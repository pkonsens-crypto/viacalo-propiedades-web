// lib/contratos.ts — helpers para generar y firmar contratos
import { supabaseAdmin } from "./supabase";

/**
 * Templates básicos por tipo. En Producción cada uno tendría abogado revisando.
 */
export const CONTRATO_TEMPLATES: Record<string, { nombre: string; template: string }> = {
  arriendo: {
    nombre: "Contrato de arriendo (Ley 21.461)",
    template: `CONTRATO DE ARRIENDO DE INMUEBLE URBANO

En Santiago de Chile, a {{fecha_hoy}}, entre:

ARRENDADOR: {{propietario_nombre}}, RUT {{propietario_rut}}, domiciliado en {{propietario_direccion}}, en adelante "el Arrendador".

ARRENDATARIO: {{arrendatario_nombre}}, RUT {{arrendatario_rut}}, domiciliado en {{arrendatario_direccion}}, en adelante "el Arrendatario".

Se conviene el siguiente contrato:

PRIMERO — Objeto: El Arrendador entrega en arriendo al Arrendatario el inmueble ubicado en {{propiedad_direccion}}, comuna de {{propiedad_comuna}}, en adelante "la Propiedad".

SEGUNDO — Plazo: {{plazo_meses}} meses, desde {{fecha_inicio}} hasta {{fecha_termino}}.

TERCERO — Renta: La renta mensual será de $ {{monto_clp}} (pesos chilenos), pagadera dentro de los primeros 5 días de cada mes, con reajuste anual según variación IPC.

CUARTO — Garantía: El Arrendatario entrega en garantía $ {{garantia_clp}}, equivalente a {{garantia_meses}} mes(es) de renta.

QUINTO — Gastos comunes: {{gastos_comunes_clausula}}

SEXTO — Prohibiciones: El Arrendatario no podrá subarrendar ni ceder este contrato sin autorización escrita del Arrendador.

SÉPTIMO — Restitución: Al término del contrato, la Propiedad deberá ser restituida en las mismas condiciones en que fue recibida, considerando el desgaste natural por uso.

En comprobante y previa lectura firman:

_____________________          _____________________
ARRENDADOR                     ARRENDATARIO
{{propietario_nombre}}          {{arrendatario_nombre}}
`,
  },
  mandato_administracion: {
    nombre: "Mandato de administración",
    template: `MANDATO DE ADMINISTRACIÓN DE INMUEBLE

En Santiago, {{fecha_hoy}}, {{propietario_nombre}}, RUT {{propietario_rut}}, en adelante "el Mandante", encomienda a VIACALO PROPIEDADES LTDA, RUT XX.XXX.XXX-X, representada por Caterina, en adelante "el Mandatario", la administración del inmueble ubicado en {{propiedad_direccion}}, comuna de {{propiedad_comuna}}.

PRIMERO — Objeto: El Mandatario administrará la Propiedad, incluyendo la búsqueda de arrendatarios, firma de contratos de arriendo, cobro de rentas, y coordinación de mantenciones.

SEGUNDO — Comisión: {{comision_pct}}% del arriendo bruto mensual, más IVA cuando corresponda.

TERCERO — Rendición: El Mandatario rendirá cuentas mensualmente, transferiendo el neto al Mandante dentro de los 5 días hábiles siguientes al pago del arrendatario.

CUARTO — Plazo: Indefinido. Cualquiera de las partes podrá poner término con 30 días de aviso previo escrito.

_____________________          _____________________
MANDANTE                       MANDATARIO
`,
  },
  venta: {
    nombre: "Promesa de compraventa",
    template: `PROMESA DE COMPRAVENTA

En Santiago, {{fecha_hoy}}, entre {{propietario_nombre}}, RUT {{propietario_rut}}, en adelante "el Promitente Vendedor", y {{arrendatario_nombre}}, RUT {{arrendatario_rut}}, en adelante "el Promitente Comprador", se conviene:

PRIMERO — Objeto: El Promitente Vendedor promete vender al Promitente Comprador el inmueble ubicado en {{propiedad_direccion}}, comuna de {{propiedad_comuna}}, inscrito a fs. XXX N° XXX del Registro de Propiedad del Conservador de Bienes Raíces respectivo del año XXXX.

SEGUNDO — Precio: UF {{monto_uf}} pagaderos así: 10% al firmar esta promesa como reserva, y el saldo al firmar la escritura definitiva.

TERCERO — Plazo: La escritura definitiva se firmará antes del {{fecha_termino}}.

_____________________          _____________________
PROMITENTE VENDEDOR            PROMITENTE COMPRADOR
`,
  },
};

export function renderContratoMd(templateKey: string, vars: Record<string, string>) {
  const t = CONTRATO_TEMPLATES[templateKey];
  if (!t) throw new Error(`Template desconocido: ${templateKey}`);
  const today = new Date().toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
  const allVars: Record<string, string> = { fecha_hoy: today, ...vars };
  return t.template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => allVars[k] ?? `[${k}]`);
}
