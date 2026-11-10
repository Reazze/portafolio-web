// ==========================================
// APP.JS - PUNTO DE ENTRADA Y CONTROLADOR (ROBUSTO)
// ==========================================

import { SYSTEM_STATE, UNITS_CONFIG, CURRICULUM_DATA } from "./config.js";
import { loginBackend, fetchUnidadesBackend } from "./api.js";
import { initMatrixCanvas, appendLogLine } from "./ui.js";
import { init3D, resetCameraView, returnToGlobalView } from "./scene3d.js";
import { initUploadModalEvents } from "./ui.js";

document.addEventListener("DOMContentLoaded", () => {
  initMatrixCanvas();
  initUploadModalEvents();

  const accessCard = document.getElementById("access-card");
  const accessScreen = document.getElementById("access-screen");

  if (accessCard) {
    accessCard.addEventListener("click", async () => {
      if (accessCard.classList.contains("unlocked")) return;
      accessCard.classList.add("unlocked");

      appendLogLine("> INITIATING DIRECT NEURAL LINK...");

      try {
        // Intentamos obtener las unidades del backend
        await fetchUnidadesBackend();
      } catch (err) {
        console.warn("Usando respaldo local de unidades.");
      }

      // RESPALDO DE SEGURIDAD: Si UNITS_CONFIG está vacío, inyectamos los 7 portafolios obligatorios
      if (!UNITS_CONFIG || UNITS_CONFIG.length === 0) {
        const defaultUnits = [
          { id: 1, tag: "UD-01", nombre: "Arquitectura y Web Fundamentos", forma_3d: "icosahedron", color_hex: "#00f3ff" },
          { id: 2, tag: "UD-02", nombre: "Programación y Estructurada Algorítmica", forma_3d: "sphere", color_hex: "#0088ff" },
          { id: 3, tag: "UD-03", nombre: "Bases de Datos y Modelamiento", forma_3d: "box", color_hex: "#9d4edd" },
          { id: 4, tag: "UD-04", nombre: "Desarrollo Frontend Avanzado", forma_3d: "torus", color_hex: "#00f5d4" },
          { id: 5, tag: "UD-05", nombre: "Backend y Servicios Web / APIs", forma_3d: "cylinder", color_hex: "#f72585" },
          { id: 6, tag: "UD-06", nombre: "Seguridad, Deploy y DevOps", forma_3d: "cone", color_hex: "#ffb703" },
          { id: 7, tag: "UD-07", nombre: "Proyecto de Aplicación Profesional", forma_3d: "dodecahedron", color_hex: "#4cc9f0" }
        ];
        defaultUnits.forEach(u => UNITS_CONFIG.push(u));
      }

      SYSTEM_STATE.isAuthenticated = true;
      SYSTEM_STATE.user = { nombres: "PALOMINO BARBA", apellido: "Jose Manuel", rol: "ESTUDIANTE" };
      SYSTEM_STATE.userRole = "ESTUDIANTE";

      // SINCRONIZACIÓN COMPLETA
      UNITS_CONFIG.forEach((unit, index) => {
        const parsedColor = unit.color_hex || unit.color || "#00f3ff";
        const parsedShape = (unit.forma_3d || unit.shape || "icosahedron").toLowerCase().trim();

        unit.id = unit.id || index + 1;
        unit.tag = unit.tag || `UD-0${index + 1}`;
        unit.code = unit.tag;
        unit.nombre = unit.nombre || `Unidad ${index + 1}`;
        unit.shape = parsedShape;
        unit.color = parsedColor;

        if (!CURRICULUM_DATA[unit.id]) {
          CURRICULUM_DATA[unit.id] = {
            id: unit.id,
            title: unit.nombre,
            color: parsedColor,
            shape: parsedShape,
            sessions: {},
          };
          for (let s = 1; s <= 16; s++) {
            CURRICULUM_DATA[unit.id].sessions[s] = {
              id: s,
              title: `Sesión ${s}: ${unit.nombre}`,
              deliverables: [],
            };
          }
        }
      });

      // Ocultar pantalla de acceso y arrancar sistema 3D
      if (accessScreen) {
        if (typeof gsap !== 'undefined') {
          gsap.to(accessScreen, {
            opacity: 0,
            duration: 0.6,
            onComplete: () => {
              accessScreen.style.display = "none";
              startSystem();
            }
          });
        } else {
          accessScreen.style.display = "none";
          startSystem();
        }
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (SYSTEM_STATE.isZoomed) {
        resetCameraView();
      } else if (SYSTEM_STATE.viewMode === "UNIT_DETAIL") {
        returnToGlobalView();
      }
    }
  });
});

function startSystem() {
  const hudRole = document.getElementById("hud-user-role");
  const hudProgress = document.getElementById("hud-progress");

  if (hudRole) hudRole.textContent = `SYSTEM: ONLINE // ROLE: ${SYSTEM_STATE.userRole}`;
  if (hudProgress) hudProgress.textContent = `> ${UNITS_CONFIG.length} PORTAFOLIOS DISPONIBLES`;

  // Inicializa el mundo 3D y dibuja las figuras en la pantalla
  init3D();
}