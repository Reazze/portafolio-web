import { UNITS_CONFIG, SYSTEM_STATE } from "./config.js";

// Respaldo de seguridad por si el servidor no responde de inmediato
export const DEFAULT_FALLBACK_UNITS = [
  {
    id: 1,
    tag: "UD-01",
    code: "UD-01",
    nombre: "Arquitectura y Web Fundamentos",
    forma_3d: "icosahedron",
    color_hex: "#00f3ff",
    description: "Fundamentos de arquitectura y desarrollo web.",
  },
  {
    id: 2,
    tag: "UD-02",
    code: "UD-02",
    nombre: "Programación y Estructura Algorítmica",
    forma_3d: "sphere",
    color_hex: "#0088ff",
    description: "Lógica de programación y estructuras de datos.",
  },
  {
    id: 3,
    tag: "UD-03",
    code: "UD-03",
    nombre: "Bases de Datos y Modelamiento",
    forma_3d: "box",
    color_hex: "#9d4edd",
    description: "Gestión de bases de datos relacionales.",
  },
  {
    id: 4,
    tag: "UD-04",
    code: "UD-04",
    nombre: "Desarrollo Frontend Avanzado",
    forma_3d: "torus",
    color_hex: "#00f5d4",
    description: "Creación de interfaces de usuario modernas.",
  },
  {
    id: 5,
    tag: "UD-05",
    code: "UD-05",
    nombre: "Backend y Servicios Web / APIs",
    forma_3d: "cylinder",
    color_hex: "#f72585",
    description: "Construcción de servicios backend y APIs.",
  },
  {
    id: 6,
    tag: "UD-06",
    code: "UD-06",
    nombre: "Seguridad, Deploy y DevOps",
    forma_3d: "cone",
    color_hex: "#ffb703",
    description: "Prácticas de seguridad y despliegue continuo.",
  },
  {
    id: 7,
    tag: "UD-07",
    code: "UD-07",
    nombre: "Proyecto de Aplicación Profesional",
    forma_3d: "dodecahedron",
    color_hex: "#4cc9f0",
    description: "Desarrollo del proyecto integrador final.",
  },
];

function normalizeUnitData(rawData) {
  const unitsArray = Array.isArray(rawData)
    ? rawData
    : rawData.unidades || rawData.data || [];
  if (!Array.isArray(unitsArray) || unitsArray.length === 0) {
    return DEFAULT_FALLBACK_UNITS;
  }

  return unitsArray.map((item, index) => {
    const unitTag = item.tag || item.codigo || `UD-0${index + 1}`;
    const unitNombre =
      item.nombre || item.nombre_unidad || item.title || `UNIDAD ${index + 1}`;
    const unitForma = (
      item.forma_3d ||
      item.forma3d ||
      item.shape ||
      "icosahedron"
    )
      .toLowerCase()
      .trim();

    let dynamicColor =
      item.color_hex || item.colorHex || item.color || "#00f3ff";
    if (typeof dynamicColor === "string") {
      dynamicColor = dynamicColor.trim();
      if (!dynamicColor.startsWith("#"))
        dynamicColor = "#" + dynamicColor.replace(/^0x/i, "");
    }

    return {
      id: item.id || index + 1,
      tag: unitTag,
      code: unitTag,
      nombre: unitNombre,
      name: unitNombre,
      title: unitNombre,
      creditos: item.creditos || 4,
      forma_3d: unitForma,
      shape: unitForma,
      color_hex: dynamicColor,
      color: dynamicColor,
      description: item.descripcion || item.description || "Sin descripción.",
      sessions: [],
      sesiones: [],
    };
  });
}

/**
 * Carga directa y asíncrona de unidades y sesiones desde la base de datos vía Java Servlets
 */
export async function fetchUnidadesBackend() {
  let normalizedUnits = DEFAULT_FALLBACK_UNITS.map((unit) => ({ ...unit }));

  try {
    const [resUnidades, resSesiones] = await Promise.allSettled([
      fetch("./api/unidades", { headers: { Accept: "application/json" } }),
      fetch("./api/sesiones", { headers: { Accept: "application/json" } }),
    ]);

    if (resUnidades.status === "fulfilled" && resUnidades.value.ok) {
      const jsonUnidades = await resUnidades.value.json();
      const parsed = normalizeUnitData(jsonUnidades);
      if (parsed && parsed.length > 0) normalizedUnits = parsed;
    }

    if (resSesiones.status === "fulfilled" && resSesiones.value.ok) {
      const sesionesArray = await resSesiones.value.json();
      if (normalizedUnits.length > 0 && Array.isArray(sesionesArray)) {
        normalizedUnits.forEach((unit) => {
          unit.sessions = sesionesArray;
          unit.sesiones = sesionesArray;
        });
      }
    }
  } catch (error) {
    console.warn(
      "> [API Warning] Usando respaldo local de unidades debido a un fallo de red:",
      error,
    );
  }

  if (Array.isArray(UNITS_CONFIG)) {
    UNITS_CONFIG.length = 0;
    UNITS_CONFIG.push(...normalizedUnits);
  }
  if (SYSTEM_STATE) {
    SYSTEM_STATE.units = normalizedUnits;
  }

  return normalizedUnits;
}

export async function uploadEntregableBackend(
  sessionId,
  tareaId,
  files = [],
  url = "",
  observacion = "",
) {
  const pathSegments = window.location.pathname.split("/").filter(Boolean);
  const contextPath = pathSegments.length > 0 ? `/${pathSegments[0]}` : "";
  const endpoint = `${contextPath}/api/entregables/subir`;

  const formData = new FormData();
  formData.append("session_id", sessionId);
  formData.append("tarea_id", tareaId || sessionId);
  if (observacion) formData.append("observacion", observacion);
  if (url) formData.append("url", url);
  if (files && files.length > 0) {
    files.forEach((file) => formData.append("archivo", file));
  }

  const response = await fetch(endpoint, { method: "POST", body: formData });
  if (!response.ok) throw new Error(`HTTP Error Status: ${response.status}`);
  return await response.json();
}

export async function cancelarEntregableBackend(
  sessionId,
  unitId,
  fileName = null,
) {
  const pathSegments = window.location.pathname.split("/").filter(Boolean);
  const contextPath = pathSegments.length > 0 ? `/${pathSegments[0]}` : "";
  const endpoint = `${contextPath}/api/entregables/cancelar`;

  const formData = new FormData();
  formData.append("session_id", sessionId);
  formData.append("tarea_id", sessionId);
  if (unitId) formData.append("unit_id", unitId);
  if (fileName) formData.append("fileName", fileName);

  const response = await fetch(endpoint, { method: "POST", body: formData });
  if (!response.ok) throw new Error(`HTTP Error Status: ${response.status}`);
  return await response.json();
}
