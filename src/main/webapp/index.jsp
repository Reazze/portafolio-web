<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Neural Core Portfolio // Direct Access</title>

    <!-- Módulos CSS Modularizados -->
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/base.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/canvas-viewport.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/terminal.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/hud-panels.css">
</head>

<body>

    <!-- ==================== PANTALLA DE ACCESO (SOLO TARJETA Y CEREBRO) ==================== -->
    <div id="access-screen">
        <canvas id="matrix-canvas"></canvas>

        <div class="access-container initial-state" id="access-card" style="grid-template-columns: 1fr; max-width: 550px; cursor: pointer;" title="Haz clic para acceder">
            <div class="brain-preview-side" style="width: 100%;">
                <div class="brain-status-badge">IESTP "ANDRES AVELINO CACERES DORREGARAY"</div>
                <div class="confidential-header">
                    <div class="confidential-stamp">CONFIDENCIAL // CLASIFICADO</div>
                    <div class="student-info">
                        <span class="info-label">ALUMNO / TITULAR:</span> <strong>PALOMINO BARBA, Jose Manuel</strong><br>
                        <span class="info-label">PROGRAMA:</span> <span>Diseño y Programación Web</span><br>
                        <span class="info-label">ESTADO:</span> <span class="status-active">EXPEDIENTE ABIERTO</span>
                    </div>
                </div>

                <div class="brain-video-container">
                    <video autoplay loop muted playsinline class="brain-video">
                        <source src="${pageContext.request.contextPath}/img/cerebro.webm" type="video/webm">
                    </video>
                    <div class="synapse-overlay"></div>
                </div>

                <div class="click-prompt" id="click-prompt">
                    <span class="prompt-text">[ HAGA CLIC PARA ACCEDER ]</span>
                </div>
            </div>
        </div>
    </div>

    <!-- ==================== CONTENEDOR DE LA ESCENA 3D ==================== -->
    <div id="canvas-3d-container"></div>

    <!-- ==================== MUNDO DE NEURONAS (AQUÍ SE INYECTAN LOS 7 PORTAFOLIOS UD-01 A UD-07) ==================== -->
    <div class="viewport">
        <div id="world">
            <svg id="synapse-svg"></svg>
            <div id="neurons-container"></div>
        </div>
    </div>

    <!-- ==================== PANEL DE SESIONES ==================== -->
    <div id="session-panel">
        <div class="panel-security-tag">
            <span id="panel-role-badge">// ROLE: ESTUDIANTE</span>
            <span>LEVEL_04</span>
        </div>

        <div class="panel-header">
            <div class="panel-title" id="p-title">Sesión 01</div>
            <div class="panel-session-tag" id="p-tag">S01 // DECRYPTED</div>
        </div>

        <div class="panel-stats">
            <p id="p-desc"></p>
            <div id="deliverables-container"></div>
        </div>

        <div class="panel-actions">
            <button type="button" class="btn-action btn-close" id="btn-close-session-panel">[ ESC / CERRAR ]</button>
        </div>
    </div>

    <!-- MODAL DE CARGA DE ENTREGABLES -->
    <div id="upload-modal" class="modal-backdrop" style="display: none;">
        <div class="modal-container">
            <div class="modal-header">
                <span class="modal-title">// MÓDULO DE CARGA DE ENTREGABLE</span>
                <button id="btn-close-upload-modal" class="modal-close">&times;</button>
            </div>

            <div class="modal-body">
                <div id="upload-session-info" class="session-info-tag">UNIDAD: UD-01 | SESIÓN: S-01</div>

                <div class="modal-tabs">
                    <button id="tab-files-btn" class="tab-btn active">> SUBIR ARCHIVOS</button>
                    <button id="tab-url-btn" class="tab-btn">> ENLACE URL</button>
                </div>

                <div id="upload-section-files" class="tab-content">
                    <div id="drop-zone" class="drop-zone">
                        <div id="drop-zone-prompt">
                            <span class="upload-icon">⇪</span>
                            <p>HAZ CLIC O ARRASTRA ARCHIVOS AQUÍ</p>
                            <span class="sub-text">[ Puedes seleccionar múltiples archivos .pdf, .zip, .rar ]</span>
                        </div>
                        <input type="file" id="file-input" multiple style="display: none;" />
                    </div>
                    <div id="file-preview-container" class="preview-list"></div>
                </div>

                <div id="upload-section-url" class="tab-content" style="display: none;">
                    <div class="url-input-container">
                        <label for="input-entregable-url">> INGRESA LA URL DEL ENTREGABLE (GitHub, Drive, Figma, etc.):</label>
                        <input type="url" id="input-entregable-url" placeholder="https://..." class="cyber-input" />
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button id="btn-confirm-upload" class="cyber-btn" disabled>> SUBIR A POSTGRESQL</button>
            </div>
        </div>
    </div>

    <div id="status-hud">
        <div id="hud-user-role">SYSTEM: ONLINE // ROLE: ESTUDIANTE</div>
        <div id="hud-progress">> 7 PORTAFOLIOS DISPONIBLES</div>
    </div>

    <!-- LIBRERÍAS EXTERNAS -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/EffectComposer.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/RenderPass.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/UnrealBloomPass.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/ShaderPass.js"></script>

    <!-- SCRIPT DE TRANSICIÓN QUE DISPARA LA CARGA DE ARCHIVOS / PORTAFOLIOS EN APP.JS -->
    <script>
        document.addEventListener("DOMContentLoaded", () => {
            const accessCard = document.getElementById("access-card");
            const accessScreen = document.getElementById("access-screen");

            if (accessCard && accessScreen) {
                accessCard.addEventListener("click", () => {
                    if (typeof gsap !== 'undefined') {
                        gsap.to(accessScreen, {
                            opacity: 0,
                            duration: 0.8,
                            onComplete: () => {
                                accessScreen.style.display = "none";
                                // Disparamos un evento personalizado o de resize para que Three.js / app.js renderice los portafolios
                                window.dispatchEvent(new Event('resize'));
                            }
                        });
                    } else {
                        accessScreen.style.display = "none";
                        window.dispatchEvent(new Event('resize'));
                    }
                });
            }
        });
    </script>

    <!-- CARGA DEL MÓDULO JS PRINCIPAL -->
    <script type="module" src="${pageContext.request.contextPath}/js/app.js"></script>
</body>

</html>