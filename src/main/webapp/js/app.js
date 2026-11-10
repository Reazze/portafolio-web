// ==========================================
// APP.JS - PUNTO DE ENTRADA Y CONTROLADOR (LIMPIO Y LIBRE)
// ==========================================

import { SYSTEM_STATE, UNITS_CONFIG, CURRICULUM_DATA } from "./config.js";
import { DEFAULT_FALLBACK_UNITS, fetchUnidadesBackend } from "./api.js";
import {
  appendLogLine,
  initMatrixCanvas,
  stopMatrixCanvas,
} from "./ui.js";
import {
  init3D,
  refreshGlobalCards,
  resetCameraView,
  returnToGlobalView,
} from "./scene3d.js";
import { initUploadModalEvents } from "./ui.js";

let systemStarted = false;

function prepareUnitData(units) {
  units.forEach((unit, index) => {
    const parsedColor = unit.color_hex || unit.color || "#00f3ff";
    const parsedShape = (unit.forma_3d || unit.shape || "icosahedron")
      .toLowerCase()
      .trim();

    unit.id = unit.id || index + 1;
    unit.tag = unit.tag || `UD-0${index + 1}`;
    unit.code = unit.tag;
    unit.nombre = unit.nombre || unit.title || `Unidad ${index + 1}`;
    unit.shape = parsedShape;
    unit.color = parsedColor;

    const curriculumUnit = CURRICULUM_DATA[unit.id] || { sessions: {} };
    curriculumUnit.id = unit.id;
    curriculumUnit.title = unit.nombre;
    curriculumUnit.color = parsedColor;
    curriculumUnit.shape = parsedShape;

    for (let s = 1; s <= 16; s++) {
      if (!curriculumUnit.sessions[s]) {
        curriculumUnit.sessions[s] = {
          id: s,
          title: `Sesión ${s}: ${unit.nombre}`,
          deliverables: [
            `Guia_Practica_S${s}.pdf`,
            `Laboratorio_Evaluable_S${s}.zip`,
          ],
        };
      }
    }
    CURRICULUM_DATA[unit.id] = curriculumUnit;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initMatrixCanvas();
  initUploadModalEvents();

  UNITS_CONFIG.splice(
    0,
    UNITS_CONFIG.length,
    ...DEFAULT_FALLBACK_UNITS.map((unit) => ({ ...unit })),
  );
  SYSTEM_STATE.units = UNITS_CONFIG;
  prepareUnitData(UNITS_CONFIG);

  fetchUnidadesBackend()
    .then((units) => {
      prepareUnitData(units);
      refreshGlobalCards();
      const hudProgress = document.getElementById("hud-progress");
      if (hudProgress) {
        hudProgress.textContent = `> ${UNITS_CONFIG.length} PORTAFOLIOS DINÁMICOS DISPONIBLES`;
      }
    })
    .catch((error) => {
      console.error("No se pudieron actualizar las unidades:", error);
    });

  const accessCard = document.getElementById("access-card");
  const accessScreen = document.getElementById("access-screen");

  if (accessCard) {
    accessCard.addEventListener("click", () => {
      if (accessCard.classList.contains("unlocked")) return;
      accessCard.classList.add("unlocked");

      appendLogLine("> ACCESO DIRECTO LIBRE ACTIVADO...");

      SYSTEM_STATE.isAuthenticated = true;
      SYSTEM_STATE.user = {
        nombres: "JOSE MANUEL",
        apellido: "PALOMINO BARBA",
        rol: "ESTUDIANTE",
      };
      SYSTEM_STATE.userRole = "ESTUDIANTE";

      if (accessScreen) {
        if (typeof gsap !== "undefined") {
          gsap.to(accessScreen, {
            opacity: 0,
            duration: 0.5,
            onComplete: () => {
              accessScreen.style.display = "none";
              stopMatrixCanvas();
              startSystem();
            },
          });
        } else {
          accessScreen.style.display = "none";
          stopMatrixCanvas();
          startSystem();
        }
      }
    });
  }

  // Manejo de eventos de teclado (Escape para retroceder fluidamente)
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
  if (systemStarted) return;
  systemStarted = true;

  const hudRole = document.getElementById("hud-user-role");
  const hudProgress = document.getElementById("hud-progress");

  if (hudRole)
    hudRole.textContent = `SYSTEM: ONLINE // ROL: ${SYSTEM_STATE.userRole}`;
  if (hudProgress)
    hudProgress.textContent = `> ${UNITS_CONFIG.length} PORTAFOLIOS DINÁMICOS DISPONIBLES`;

  init3D();
}
