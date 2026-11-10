# 🚀 Documentación Completa del Código - Portafolio Web (Full-Stack)

Este documento fue generado automáticamente y contiene la arquitectura y el código completo de la aplicación, abarcando tanto el **Backend en Java** como el **Frontend** y archivos de configuración del proyecto.

---

## 📂 Archivos Fuente del Proyecto

### 📄 `src\main\java\com\miempresa\miapp\MiServlet.java`

```java
package com.miempresa.miapp;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.PrintWriter;

@WebServlet("/saludo")
public class MiServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("text/html;charset=UTF-8");
        String nombre = request.getParameter("nombre");
        
        try (PrintWriter out = response.getWriter()) {
            out.println("<!DOCTYPE html>");
            out.println("<html>");
            out.println("<head><title>Respuesta Backend</title></head>");
            out.println("<body style='font-family: Arial; text-align: center; margin-top: 50px;'>");
            out.println("<h2>Hola, " + (nombre != null ? nombre : "Invitado") + "!</h2>");
            out.println("<p>Esta respuesta fue procesada nativamente por un <strong>Java Servlet</strong>.</p>");
            out.println("<a href='index.jsp'>Volver al Inicio</a>");
            out.println("</body>");
            out.println("</html>");
        }
    }
}

```

---

### 📄 `src\main\java\com\miempresa\miapp\config\DBConnection.java`

```java
package com.miempresa.miapp.config;

import io.github.cdimascio.dotenv.Dotenv;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DBConnection {

    // Carga el archivo .env de forma local
    private static final Dotenv dotenv = Dotenv.configure().load();

    private static final String URL = dotenv.get("DB_URL");
    private static final String USER = dotenv.get("DB_USER");
    private static final String PASSWORD = dotenv.get("DB_PASSWORD");

    static {
        try {
            Class.forName("org.postgresql.Driver");
            System.out.println("Driver de PostgreSQL cargado correctamente.");
        } catch (ClassNotFoundException e) {
            System.err.println("ERROR CRITICO: No se encontró el Driver de PostgreSQL: " + e.getMessage());
        }
    }


    public static Connection getConnection() throws SQLException {
        try {
            System.out.println("Intentando conectar a Supabase localmente...");
            Connection conn = DriverManager.getConnection(URL, USER, PASSWORD);
            System.out.println("¡CONEXIÓN EXITOSA A SUPABASE!");
            return conn;
        } catch (SQLException e) {
            System.err.println("FALLO DE CONEXIÓN A SUPABASE: " + e.getMessage());
            System.err.println("SQLState: " + e.getSQLState());
            throw e;
        }
    }

    public static void closeConnection(Connection conn) {
        if (conn != null) {
            try {
                conn.close();
            } catch (SQLException e) {
                System.err.println("Error al cerrar la conexión: " + e.getMessage());
            }
        }
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\controller\AuthServlet.java`

```java
package com.miempresa.miapp.controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.miempresa.miapp.dao.UsuarioDAO;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.BufferedReader;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

// Cambiado a /auth-login para coincidir con api.js y evitar el bloqueo por AdBlock (ERR_BLOCKED_BY_CLIENT)
@WebServlet("/auth-login")
public class AuthServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final UsuarioDAO usuarioDAO = new UsuarioDAO();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String email = null;
        String password = null;

        // 1. Leer y parsear el cuerpo JSON enviado por fetch() en api.js
        StringBuilder sb = new StringBuilder();
        String line;
        try (BufferedReader reader = request.getReader()) {
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }

        if (sb.length() > 0) {
            JsonObject jsonRequest = gson.fromJson(sb.toString(), JsonObject.class);
            if (jsonRequest.has("username")) {
                email = jsonRequest.get("username").getAsString();
            } else if (jsonRequest.has("email")) {
                email = jsonRequest.get("email").getAsString();
            }

            if (jsonRequest.has("password")) {
                password = jsonRequest.get("password").getAsString();
            }
        }

        Map<String, Object> jsonResponse = new HashMap<>();

        if (email == null || password == null || email.trim().isEmpty() || password.trim().isEmpty()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            jsonResponse.put("status", "error");
            jsonResponse.put("message", "Credenciales incompletas");
            response.getWriter().write(gson.toJson(jsonResponse));
            return;
        }

        // 2. Validar usuario por email y contraseña en PostgreSQL
        Map<String, Object> usuario = usuarioDAO.validarUsuario(email.trim(), password.trim());

        if (usuario != null) {
            // Guardar datos en la sesión HTTP
            HttpSession session = request.getSession(true);
            UUID usuarioId = (UUID) usuario.get("id");

            session.setAttribute("usuario_id", usuarioId);
            session.setAttribute("usuario_email", usuario.get("email"));
            session.setAttribute("usuario_nombre", usuario.get("nombres"));
            session.setAttribute("usuario_apellido", usuario.get("apellido"));
            session.setAttribute("usuario_rol", usuario.get("rol"));

            // Registrar log de acceso
            String ipOrigen = request.getRemoteAddr();
            String navegadorInfo = request.getHeader("User-Agent");
            usuarioDAO.registrarLogAcceso(usuarioId, ipOrigen, navegadorInfo);

            jsonResponse.put("status", "success");
            jsonResponse.put("message", "Autenticación exitosa");
            jsonResponse.put("usuario", usuario);
            response.setStatus(HttpServletResponse.SC_OK);
        } else {
            jsonResponse.put("status", "error");
            jsonResponse.put("message", "Correo o contraseña incorrectos");
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        }

        response.getWriter().write(gson.toJson(jsonResponse));
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\controller\CancelarEntregableServlet.java`

```java
package com.miempresa.miapp.controller;

import com.miempresa.miapp.dao.EntregaDAO;
import java.io.File;
import java.io.IOException;
import java.util.UUID;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebServlet(name = "CancelarEntregableServlet", urlPatterns = {"/api/entregables/cancelar"})
public class CancelarEntregableServlet extends HttpServlet {

    private static final String UPLOAD_DIR = "uploads";
    private final EntregaDAO entregaDAO = new EntregaDAO();

    @Override
    protected void doOptions(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        setCorsHeaders(response);
        response.setStatus(HttpServletResponse.SC_OK);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        setCorsHeaders(response);
        response.setContentType("application/json;charset=UTF-8");

        try {
            // 1. Obtener parámetros requeridos
            String sessionId = request.getParameter("session_id");
            if (sessionId == null) {
                sessionId = request.getParameter("sessionId");
            }

            String tareaIdParam = request.getParameter("tarea_id");
            if (tareaIdParam == null) {
                tareaIdParam = request.getParameter("tareaId");
            }

            String fileName = request.getParameter("fileName");

            // 2. Obtener y validar identidad del estudiante (UUID)
            HttpSession session = request.getSession(false);
            UUID estudianteId = null;
            
            if (session != null && session.getAttribute("usuario_id") != null) {
                Object attr = session.getAttribute("usuario_id");
                estudianteId = (attr instanceof UUID) ? (UUID) attr : UUID.fromString(attr.toString());
            } else if (request.getParameter("estudiante_id") != null && !request.getParameter("estudiante_id").trim().isEmpty()) {
                estudianteId = UUID.fromString(request.getParameter("estudiante_id").trim());
            }

            if (estudianteId == null) {
                sendJsonResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "error", "Usuario no autenticado o ID de estudiante no proporcionado.");
                return;
            }

            // 3. Resolver ID de la tarea
            int tareaId;
            try {
                tareaId = (tareaIdParam != null && !tareaIdParam.trim().isEmpty()) 
                        ? Integer.parseInt(tareaIdParam.trim()) 
                        : (sessionId != null ? Integer.parseInt(sessionId.trim()) : 0);
            } catch (NumberFormatException e) {
                sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "ID de tarea o sesión inválido.");
                return;
            }

            // 4. Borrar archivo físico si se proporciona la ruta/nombre
            if (fileName != null && !fileName.trim().isEmpty()) {
                String applicationPath = request.getServletContext().getRealPath("");
                String uploadFilePath = (applicationPath != null && !applicationPath.isEmpty())
                        ? applicationPath + File.separator + UPLOAD_DIR
                        : System.getProperty("user.home") + File.separator + "app_uploads";

                // Extraer solo el nombre base si viene la ruta "uploads/UUID_nombre.ext"
                String cleanFileName = fileName.contains("/") 
                        ? fileName.substring(fileName.lastIndexOf("/") + 1) 
                        : fileName;

                File fileToDelete = new File(uploadFilePath + File.separator + cleanFileName);
                if (fileToDelete.exists()) {
                    fileToDelete.delete();
                }
            }

            // 5. Cancelar la entrega en la base de datos (UPDATE estado_envio = 'ANULADO')
            boolean cancelado = entregaDAO.cancelarEntrega(tareaId, estudianteId);
            if (cancelado) {
                sendJsonResponse(response, HttpServletResponse.SC_OK, "success", "Entrega cancelada exitosamente.");
            } else {
                sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "No se encontró una entrega activa para cancelar.");
            }

        } catch (IllegalArgumentException e) {
            sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "Formato de UUID o parámetro inválido: " + e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            sendJsonResponse(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "error", "Error interno en el servidor: " + e.getMessage());
        }
    }

    private void setCorsHeaders(HttpServletResponse response) {
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private void sendJsonResponse(HttpServletResponse response, int statusCode, String status, String message) throws IOException {
        response.setStatus(statusCode);
        StringBuilder json = new StringBuilder();
        json.append("{");
        json.append("\"status\":\"").append(escapeJson(status)).append("\",");
        json.append("\"message\":\"").append(escapeJson(message)).append("\"");
        json.append("}");
        response.getWriter().write(json.toString());
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\b", "\\b")
                    .replace("\f", "\\f")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r")
                    .replace("\t", "\\t");
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\controller\LogoutServlet.java`

```java
package com.miempresa.miapp.controller;

import com.google.gson.Gson;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

@WebServlet("/api/logout")
public class LogoutServlet extends HttpServlet {

    private final Gson gson = new Gson();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate(); // Destruye la sesión del servidor
        }

        Map<String, Object> jsonResponse = new HashMap<>();
        jsonResponse.put("status", "success");
        jsonResponse.put("message", "Sesión cerrada correctamente");

        response.getWriter().write(gson.toJson(jsonResponse));
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\controller\SesionServlet.java`

```java
package com.miempresa.miapp.controller;

import com.miempresa.miapp.config.DBConnection;
import com.miempresa.miapp.dao.EntregaDAO;
import com.miempresa.miapp.dao.SesionDAO;
import com.miempresa.miapp.model.SesionDTO;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.util.List;
import java.util.UUID;

@WebServlet("/api/sesiones")
public class SesionServlet extends HttpServlet {

    private final SesionDAO sesionDAO = new SesionDAO();
    private final EntregaDAO entregaDAO = new EntregaDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json;charset=UTF-8");
        response.setHeader("Access-Control-Allow-Origin", "*");
        
        UUID estudianteId = resolverEstudianteId(request);

        List<SesionDTO> listaSesiones;
        
        try (Connection conexion = DBConnection.getConnection()) {
            if (conexion == null) {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                response.getWriter().write("{\"error\": \"Database connection failed\"}");
                return;
            }

            // Delegamos la obtención masiva al DAO
            listaSesiones = sesionDAO.obtenerSesionesConMaterialesMasivo(conexion);

            // Inyectamos estado de entrega si el estudiante está autenticado
            if (estudianteId != null) {
                for (SesionDTO sesion : listaSesiones) {
                    entregaDAO.cargarEstadoEntregaEstudiante(sesion, estudianteId);
                }
            }

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            return;
        }

        String jsonOutput = convertirAJson(listaSesiones);
        
        try (PrintWriter out = response.getWriter()) {
            out.print(jsonOutput);
            out.flush();
        }
    }

    private UUID resolverEstudianteId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute("usuarioId") != null) {
            try { return UUID.fromString(session.getAttribute("usuarioId").toString()); } 
            catch (IllegalArgumentException ignored) {}
        }
        String param = request.getParameter("estudianteId");
        if (param != null) {
            try { return UUID.fromString(param); } 
            catch (IllegalArgumentException ignored) {}
        }
        return null;
    }

    private String convertirAJson(List<SesionDTO> sesiones) {
        // Mantiene tu serializador nativo seguro actual
        StringBuilder sb = new StringBuilder();
        sb.append("[");
        for (int i = 0; i < sesiones.size(); i++) {
            SesionDTO s = sesiones.get(i);
            sb.append("{")
              .append("\"id\":").append(s.getId()).append(",")
              .append("\"codigo\":\"").append(escapeJson(s.getCodigo())).append("\",")
              .append("\"titulo\":\"").append(escapeJson(s.getTitulo())).append("\",")
              .append("\"tag\":\"").append(escapeJson(s.getTag())).append("\",")
              .append("\"descripcion\":\"").append(escapeJson(s.getDescripcion())).append("\",")
              .append("\"tareaId\":").append(s.getTareaId()).append(",")
              .append("\"estadoEntrega\":\"").append(s.getEstadoEntrega() != null ? s.getEstadoEntrega() : "pendiente").append("\",")
              .append("\"nota\":").append(s.getNota() != null ? s.getNota() : "null").append(",")
              .append("\"miArchivoUrl\":").append(s.getMiArchivoUrl() != null ? "\"" + escapeJson(s.getMiArchivoUrl()) + "\"" : "null").append(",")
              .append("\"posicion3D\":{")
              .append("\"x\":").append(s.getPosicion3D().getX()).append(",")
              .append("\"y\":").append(s.getPosicion3D().getY()).append(",")
              .append("\"z\":").append(s.getPosicion3D().getZ())
              .append("},")
              .append("\"entregables\":[");
            
            for (int j = 0; j < s.getEntregables().size(); j++) {
                SesionDTO.EntregableDTO e = s.getEntregables().get(j);
                sb.append("{")
                  .append("\"id\":\"").append(escapeJson(e.getId())).append("\",")
                  .append("\"titulo\":\"").append(escapeJson(e.getTitulo())).append("\",")
                  .append("\"archivos\":[");
                
                for (int k = 0; k < e.getArchivos().size(); k++) {
                    SesionDTO.ArchivoDTO a = e.getArchivos().get(k);
                    sb.append("{")
                      .append("\"nombre\":\"").append(escapeJson(a.getNombre())).append("\",")
                      .append("\"url\":\"").append(escapeJson(a.getUrl())).append("\",")
                      .append("\"tipo\":\"").append(escapeJson(a.getTipo())).append("\"")
                      .append("}");
                    if (k < e.getArchivos().size() - 1) sb.append(",");
                }
                sb.append("]}");
                if (j < s.getEntregables().size() - 1) sb.append(",");
            }
            sb.append("]}");
            if (i < sesiones.size() - 1) sb.append(",");
        }
        sb.append("]");
        return sb.toString();
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\b", "\\b")
                    .replace("\f", "\\f")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r")
                    .replace("\t", "\\t");
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\controller\SubirEntregableServlet.java`

```java
package com.miempresa.miapp.controller;

import com.miempresa.miapp.dao.EntregaDAO;
import java.io.File;
import java.io.IOException;
import java.nio.file.Paths;
import java.util.Collection;
import java.util.UUID;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.Part;

@WebServlet(name = "SubirEntregableServlet", urlPatterns = {"/api/entregables/subir"})
@MultipartConfig(
    fileSizeThreshold = 1024 * 1024 * 2,  // 2 MB
    maxFileSize = 1024 * 1024 * 50,       // 50 MB
    maxRequestSize = 1024 * 1024 * 100    // 100 MB
)
public class SubirEntregableServlet extends HttpServlet {

    private static final String UPLOAD_DIR = "uploads";
    private final EntregaDAO entregaDAO = new EntregaDAO();

    @Override
    protected void doOptions(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        setCorsHeaders(response);
        response.setStatus(HttpServletResponse.SC_OK);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        setCorsHeaders(response);
        response.setContentType("application/json;charset=UTF-8");

        try {
            // 1. Obtener parámetros requeridos
            String sessionId = request.getParameter("session_id");
            String tareaIdParam = request.getParameter("tarea_id");
            if (tareaIdParam == null) {
                tareaIdParam = request.getParameter("tareaId"); // Compatibilidad con camelCase
            }
            String url = request.getParameter("url");
            String observacion = request.getParameter("observacion");

            // 2. Obtener y validar la identidad del estudiante (UUID)
            HttpSession session = request.getSession(false);
            UUID estudianteId = null;
            
            if (session != null && session.getAttribute("usuario_id") != null) {
                Object attr = session.getAttribute("usuario_id");
                estudianteId = (attr instanceof UUID) ? (UUID) attr : UUID.fromString(attr.toString());
            } else if (request.getParameter("estudiante_id") != null && !request.getParameter("estudiante_id").trim().isEmpty()) {
                estudianteId = UUID.fromString(request.getParameter("estudiante_id").trim());
            }

            if (estudianteId == null) {
                sendJsonResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "error", "Usuario no autenticado o ID de estudiante no proporcionado.");
                return;
            }

            // 3. Resolver ID de la tarea
            int tareaId;
            try {
                tareaId = (tareaIdParam != null && !tareaIdParam.trim().isEmpty()) 
                        ? Integer.parseInt(tareaIdParam.trim()) 
                        : (sessionId != null ? Integer.parseInt(sessionId.trim()) : 0);
            } catch (NumberFormatException e) {
                sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "ID de tarea o sesión inválido.");
                return;
            }

            String archivoGuardadoUrl = "";

            // 4. Configurar directorio físico de almacenamiento
            String applicationPath = request.getServletContext().getRealPath("");
            String uploadFilePath = (applicationPath != null && !applicationPath.isEmpty())
                    ? applicationPath + File.separator + UPLOAD_DIR
                    : System.getProperty("user.home") + File.separator + "app_uploads";
            
            File uploadFolder = new File(uploadFilePath);
            if (!uploadFolder.exists()) {
                uploadFolder.mkdirs();
            }

            // Option A) Entrada mediante URL externa
            if (url != null && !url.trim().isEmpty()) {
                archivoGuardadoUrl = url.trim();
            } 
            // Option B) Entrada mediante archivo adjunto (Flexibilidad en el nombre de parametro: file, files, archivo)
            else {
                Collection<Part> parts = request.getParts();
                for (Part part : parts) {
                    if (part.getSubmittedFileName() != null && !part.getSubmittedFileName().trim().isEmpty() && part.getSize() > 0) {
                        String originalFileName = extractFileName(part);
                        String safeFileName = UUID.randomUUID().toString() + "_" + sanitizeFileName(originalFileName);
                        String fullSavePath = uploadFilePath + File.separator + safeFileName;
                        
                        part.write(fullSavePath);
                        archivoGuardadoUrl = UPLOAD_DIR + "/" + safeFileName;
                        break;
                    }
                }
            }

            if (archivoGuardadoUrl.isEmpty()) {
                sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "No se recibió un archivo válido ni una URL.");
                return;
            }

            // 5. Guardar o actualizar registro en base de datos
            boolean exitoBD = entregaDAO.guardarOActualizarEntrega(tareaId, estudianteId, archivoGuardadoUrl, observacion);
            if (exitoBD) {
                sendJsonResponse(response, HttpServletResponse.SC_OK, "success", "Entregable guardado en base de datos correctamente.", archivoGuardadoUrl);
            } else {
                sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "No se pudo registrar la entrega en la base de datos.");
            }

        } catch (IllegalArgumentException e) {
            sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, "error", "Formato de UUID o parámetro inválido: " + e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            sendJsonResponse(response, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "error", "Error interno en el servidor: " + e.getMessage());
        }
    }

    private void setCorsHeaders(HttpServletResponse response) {
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private String extractFileName(Part part) {
        String submittedName = part.getSubmittedFileName();
        if (submittedName != null && !submittedName.isEmpty()) {
            return Paths.get(submittedName).getFileName().toString();
        }
        return "archivo_" + System.currentTimeMillis();
    }

    private String sanitizeFileName(String fileName) {
        return fileName.replaceAll("[^a-zA-Z0-9\\.\\-_]", "_");
    }

    private void sendJsonResponse(HttpServletResponse response, int statusCode, String status, String message) throws IOException {
        sendJsonResponse(response, statusCode, status, message, null);
    }

    private void sendJsonResponse(HttpServletResponse response, int statusCode, String status, String message, String archivoUrl) throws IOException {
        response.setStatus(statusCode);
        StringBuilder json = new StringBuilder();
        json.append("{");
        json.append("\"status\":\"").append(escapeJson(status)).append("\",");
        json.append("\"message\":\"").append(escapeJson(message)).append("\"");
        if (archivoUrl != null) {
            json.append(",\"archivoUrl\":\"").append(escapeJson(archivoUrl)).append("\"");
        }
        json.append("}");
        response.getWriter().write(json.toString());
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\b", "\\b")
                    .replace("\f", "\\f")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r")
                    .replace("\t", "\\t");
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\controller\UnitServlet.java`

```java
package com.miempresa.miapp.controller;

import com.google.gson.Gson;
import com.miempresa.miapp.dao.UnidadDAO;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@WebServlet("/api/unidades")
public class UnitServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final UnidadDAO unidadDAO = new UnidadDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("usuario_id") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().print("{\"status\":\"error\", \"message\":\"Acceso no autorizado. Inicie sesión.\"}");
            return;
        }
        // Parámetros opcionales enviados desde el cliente (Por defecto: DPW, Semestre 1)
        String programa = request.getParameter("programa");
        if (programa == null || programa.trim().isEmpty()) {
            programa = "DPW";
        }

        int semestre = 1;
        String semestreParam = request.getParameter("semestre");
        if (semestreParam != null) {
            try {
                semestre = Integer.parseInt(semestreParam);
            } catch (NumberFormatException ignored) {}
        }

        List<Map<String, Object>> unidades = unidadDAO.obtenerUnidadesPorProgramaYSemestre(programa, semestre);

        Map<String, Object> jsonResponse = new HashMap<>();
        jsonResponse.put("status", "success");
        jsonResponse.put("programa", programa);
        jsonResponse.put("semestre", semestre);
        jsonResponse.put("data", unidades);

        response.getWriter().write(gson.toJson(jsonResponse));
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\dao\EntregaDAO.java`

```java
package com.miempresa.miapp.dao;

import com.miempresa.miapp.config.DBConnection;
import com.miempresa.miapp.model.SesionDTO;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;

public class EntregaDAO {

    /**
     * Obtiene la información de la tarea y la entrega activa correspondiente a una sesión para un estudiante.
     */
    public void cargarEstadoEntregaEstudiante(SesionDTO sesion, UUID estudianteId) {
        String sql = "SELECT t.id AS tarea_id, e.estado_envio, e.nota, e.archivo_url " +
                     "FROM public.tareas_actividades t " +
                     "LEFT JOIN public.entregas_estudiantes e ON t.id = e.tarea_id " +
                     "AND e.estudiante_id = ? AND e.estado_envio != 'ANULADO' " +
                     "WHERE t.sesion_id = ?";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setObject(1, estudianteId);
            ps.setInt(2, sesion.getId());

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    sesion.setTareaId(rs.getInt("tarea_id"));
                    
                    String estado = rs.getString("estado_envio");
                    if (estado != null) {
                        sesion.setEstadoEntrega(estado.toLowerCase()); // 'enviado', 'reemplazado'
                    } else {
                        sesion.setEstadoEntrega("pendiente");
                    }

                    double notaVal = rs.getDouble("nota");
                    if (!rs.wasNull()) {
                        sesion.setNota(notaVal);
                    } else {
                        sesion.setNota(null);
                    }

                    sesion.setMiArchivoUrl(rs.getString("archivo_url"));
                }
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
    }

    /**
     * Registra o actualiza la entrega de un estudiante en PostgreSQL.
     * Respeta el CHECK (ENVIADO, REEMPLAZADO, ANULADO).
     */
    public boolean guardarOActualizarEntrega(int tareaId, UUID estudianteId, String archivoUrl, String observacion) {
        String sql = "INSERT INTO public.entregas_estudiantes " +
                     "(tarea_id, estudiante_id, archivo_url, observacion_estudiante, fecha_entrega, estado_envio) " +
                     "VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, 'ENVIADO') " +
                     "ON CONFLICT (tarea_id, estudiante_id) DO UPDATE SET " +
                     "archivo_url = EXCLUDED.archivo_url, " +
                     "observacion_estudiante = EXCLUDED.observacion_estudiante, " +
                     "fecha_entrega = CURRENT_TIMESTAMP, " +
                     "estado_envio = 'REEMPLAZADO'";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, tareaId);
            stmt.setObject(2, estudianteId); // Manejo nativo de UUID
            stmt.setString(3, archivoUrl);
            stmt.setString(4, observacion);

            return stmt.executeUpdate() > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }

    /**
     * Marca la entrega como 'ANULADO' o la elimina según corresponda.
     */
    public boolean cancelarEntrega(int tareaId, UUID estudianteId) {
        String sql = "UPDATE public.entregas_estudiantes " +
                     "SET estado_envio = 'ANULADO' " +
                     "WHERE tarea_id = ? AND estudiante_id = ?";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, tareaId);
            ps.setObject(2, estudianteId);

            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\dao\SesionDAO.java`

```java
package com.miempresa.miapp.dao;

import com.miempresa.miapp.model.SesionDTO;
import com.miempresa.miapp.model.SesionDTO.ArchivoDTO;
import com.miempresa.miapp.model.SesionDTO.EntregableDTO;
import com.miempresa.miapp.model.SesionDTO.Posicion3D;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class SesionDAO {

    /**
     * Obtiene de forma masiva y optimizada las 16 sesiones y sus materiales desde Supabase.
     * Mapea los IDs de Supabase (17-32) al índice de la interfaz (1-16).
     */
    public List<SesionDTO> obtenerSesionesConMaterialesMasivo(Connection conexion) {
        List<SesionDTO> sesiones = new ArrayList<>();
        Map<Integer, List<ArchivoDTO>> mapaMateriales = new HashMap<>();

        // 1. Carga masiva de materiales agrupados por sesion_id (IDs 17 a 32)
        String sqlMateriales = "SELECT sesion_id, titulo, tipo, archivo_url FROM materiales_sesion WHERE sesion_id BETWEEN 17 AND 32";
        
        try (PreparedStatement pstmt = conexion.prepareStatement(sqlMateriales);
             ResultSet rs = pstmt.executeQuery()) {
            
            while (rs.next()) {
                int sesionId = rs.getInt("sesion_id");
                String nombre = rs.getString("titulo");
                String tipo = rs.getString("tipo");
                String url = rs.getString("archivo_url");

                mapaMateriales.computeIfAbsent(sesionId, k -> new ArrayList<>())
                              .add(new ArchivoDTO(nombre, url, tipo));
            }
        } catch (SQLException e) {
            System.err.println("🔥 Error en DAO al cargar materiales masivos:");
            e.printStackTrace();
        }

        // 2. Títulos oficiales de las semanas
        String[] titulosSemanas = {
            "Semana 01: El proyecto web y su estructura",
            "Semana 02: Actores y organización del proyecto web",
            "Semana 03: Organización y conceptualización del proyecto",
            "Semana 04: Gestión de requerimientos del proyecto",
            "Semana 05: Diseño UI/UX y maquetación de bocetos",
            "Semana 06: Prototipado interactivo de la interfaz web",
            "Semana 07: Diseño e implementación de la Base de Datos",
            "Semana 08: Integración de Base de Datos y servicios de datos",
            "Semana 09: Desarrollo del Backend y API REST",
            "Semana 10: Desarrollo del Frontend y consumo de servicios",
            "Semana 11: Integración Frontend-Backend y pruebas de módulos",
            "Semana 12: Seguridad en aplicaciones web",
            "Semana 13: Control de calidad y pruebas de software",
            "Semana 14: Despliegue y configuración de entornos",
            "Semana 15: Documentación técnica y manuales del sistema",
            "Semana 16: Presentación, evaluación final y sustentación"
        };

        // 3. Ensamblaje de las 16 sesiones (Frontend ID: 1-16 <-> Supabase ID: 17-32)
        for (int i = 1; i <= 16; i++) {
            int idSupabase = i + 16;
            String codigo = String.format("S%02d", i);
            String tituloSesion = titulosSemanas[i - 1];
            String descripcion = "Contenido detallado y materiales correspondientes a la " + tituloSesion.toLowerCase() + ".";

            int indexRelativo = i - 1;
            double x = (indexRelativo % 4 - 1.5) * 2.5;
            double y = (indexRelativo / 4.0 - 2.0) * 1.8;
            double z = (indexRelativo % 2 == 0) ? 0.5 : -0.5;

            List<ArchivoDTO> archivosSesion = mapaMateriales.getOrDefault(idSupabase, new ArrayList<>());
            List<EntregableDTO> entregables = new ArrayList<>();
            entregables.add(new EntregableDTO("E" + i + "-1", "Recursos de la " + tituloSesion, archivosSesion));

            SesionDTO sesion = new SesionDTO(
                i, // ID para el frontend (1 al 16)
                codigo,
                tituloSesion,
                codigo + " // DECRYPTED",
                descripcion,
                new Posicion3D(x, y, z),
                entregables
            );

            sesiones.add(sesion);
        }

        return sesiones;
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\dao\UnidadDAO.java`

```java
package com.miempresa.miapp.dao;

import com.miempresa.miapp.config.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class UnidadDAO {

    /**
     * Obtiene las unidades didácticas filtradas por programa de estudios y semestre
     */
    public List<Map<String, Object>> obtenerUnidadesPorProgramaYSemestre(String codigoPrograma, int semestre) {
        List<Map<String, Object>> lista = new ArrayList<>();
        
        String sql = "SELECT ud.id, ud.tag, ud.nombre, ud.creditos, ud.forma_3d, ud.color_hex " +
                     "FROM unidades_didacticas ud " +
                     "JOIN programas_estudio pe ON ud.programa_estudio_id = pe.id " +
                     "WHERE pe.codigo = ? AND ud.semestre = ? " +
                     "ORDER BY ud.tag";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, codigoPrograma);
            stmt.setInt(2, semestre);

            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> unidad = new HashMap<>();
                    unidad.put("id", rs.getInt("id"));
                    unidad.put("tag", rs.getString("tag"));
                    unidad.put("nombre", rs.getString("nombre"));
                    unidad.put("creditos", rs.getInt("creditos"));
                    unidad.put("forma3d", rs.getString("forma_3d"));
                    unidad.put("colorHex", rs.getString("color_hex"));
                    lista.add(unidad);
                }
            }
        } catch (SQLException e) {
            System.err.println("Error al consultar unidades didácticas: " + e.getMessage());
        }
        return lista;
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\dao\UnitDAO.java`

```java
package com.miempresa.miapp.dao;

import com.miempresa.miapp.model.Unit;
import java.util.List;

public interface UnitDAO {
    List<Unit> findAll();
    Unit findById(int id);
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\dao\UnitDAOImpl.java`

```java
package com.miempresa.miapp.dao;

import com.miempresa.miapp.model.Unit;
import java.util.ArrayList;
import java.util.List;

public class UnitDAOImpl implements UnitDAO {

    @Override
    public List<Unit> findAll() {
        // En una etapa avanzada, aquí realizas la consulta SQL a la base de datos
        List<Unit> units = new ArrayList<>();
        units.add(new Unit(1, "UD01", "Arquitectura y Fundamentos Web", "icosahedron", "#00e5ff"));
        units.add(new Unit(2, "UD02", "Programación Estructurada y Algoritmos", "torus", "#0088ff"));
        units.add(new Unit(3, "UD03", "Bases de Datos y Modelamiento", "octahedron", "#7d2ae8"));
        units.add(new Unit(4, "UD04", "Desarrollo Frontend Avanzado", "dodecahedron", "#00ffaa"));
        units.add(new Unit(5, "UD05", "Backend y Servicios Web / APIs", "cylinder", "#ff007f"));
        units.add(new Unit(6, "UD06", "Seguridad, Deploy y DevOps", "torusKnot", "#ffaa00"));
        units.add(new Unit(7, "UD07", "Proyecto Integrador Profesional", "tetrahedron", "#00ffcc"));
        return units;
    }

    @Override
    public Unit findById(int id) {
        return findAll().stream()
                .filter(u -> u.getId() == id)
                .findFirst()
                .orElse(null);
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\dao\UsuarioDAO.java`

```java
package com.miempresa.miapp.dao;

import com.miempresa.miapp.config.DBConnection;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;


public class UsuarioDAO {

    /**
     * Valida la contraseña ingresada mediante hashing BCrypt.
     */
    public Map<String, Object> validarUsuario(String email, String password) {
        Map<String, Object> usuario = null;

        // 1. Buscamos al usuario únicamente por su correo electrónico y estado activo
        String sql = "SELECT u.id, u.email, u.password_hash, u.nombres, u.apellido_paterno, r.nombre AS rol " +
                     "FROM usuarios u " +
                     "JOIN roles r ON u.rol_id = r.id " +
                     "WHERE LOWER(u.email) = LOWER(?) AND u.estado = true";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, email.trim());

            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    String storedHash = rs.getString("password_hash");

                    // 2. Validación estricta con BCrypt
                    if (storedHash != null && BCrypt.checkpw(password.trim(), storedHash)) {
                        usuario = new HashMap<>();

                        Object rawId = rs.getObject("id");
                        if (rawId instanceof UUID) {
                            usuario.put("id", rawId);
                        } else if (rawId != null) {
                            usuario.put("id", UUID.fromString(rawId.toString()));
                        }

                        usuario.put("email", rs.getString("email"));
                        usuario.put("nombres", rs.getString("nombres"));
                        usuario.put("apellido", rs.getString("apellido_paterno"));
                        usuario.put("rol", rs.getString("rol"));

                        System.out.println("> [UsuarioDAO Debug] Autenticación BCrypt exitosa para: " + email);
                    } else {
                        System.out.println("> [UsuarioDAO Debug] La contraseña ingresada no coincide con el hash BCrypt.");
                    }
                } else {
                    System.out.println("> [UsuarioDAO Debug] No se encontró un usuario activo con el correo: " + email);
                }
            }
        } catch (SQLException e) {
            System.err.println("> [UsuarioDAO Error] Error al validar usuario: " + e.getMessage());
        }
        return usuario;
    }

    
    /**
     * Registra el log de acceso en la base de datos tras una autenticación exitosa.
     */
    public void registrarLogAcceso(UUID usuarioId, String ipOrigen, String navegadorInfo) {
        String sql = "INSERT INTO logs_acceso (usuario_id, ip_origen, navegador_info) VALUES (?, ?, ?)";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setObject(1, usuarioId);
            stmt.setString(2, ipOrigen);
            stmt.setString(3, navegadorInfo);

            stmt.executeUpdate();
        } catch (SQLException e) {
            System.err.println("> [UsuarioDAO Error] Error al registrar log de acceso: " + e.getMessage());
        }
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\model\SesionDTO.java`

```java
package com.miempresa.miapp.model;

import java.util.List;

/**
 * Clase DTO para transferir la información de las sesiones,
 * sus materiales y el estado de entrega del estudiante hacia el frontend.
 */
public class SesionDTO {
    private int id;
    private String codigo;
    private String titulo;
    private String tag;
    private String descripcion;
    private Posicion3D posicion3D;
    private List<EntregableDTO> entregables;

    // Campos añadidos para la gestión de entregas en PostgreSQL
    private int tareaId;
    private String estadoEntrega; // "pendiente" | "entregado"
    private Double nota;          // null si está SIN CALIFICAR
    private String miArchivoUrl;  // URL/Nombre del archivo subido por el estudiante

    // Ubicación 3D dentro del canvas Three.js
    public static class Posicion3D {
        private double x;
        private double y;
        private double z;

        public Posicion3D(double x, double y, double z) {
            this.x = x;
            this.y = y;
            this.z = z;
        }

        public double getX() { return x; }
        public double getY() { return y; }
        public double getZ() { return z; }
    }

    // Entregables correspondientes a la sesión
    public static class EntregableDTO {
        private String id;
        private String titulo;
        private List<ArchivoDTO> archivos;

        public EntregableDTO(String id, String titulo, List<ArchivoDTO> archivos) {
            this.id = id;
            this.titulo = titulo;
            this.archivos = archivos;
        }

        public String getId() { return id; }
        public String getTitulo() { return titulo; }
        public List<ArchivoDTO> getArchivos() { return archivos; }
    }

    // Archivos adjuntos descargables (Materiales de sesión)
    public static class ArchivoDTO {
        private String nombre;
        private String url;
        private String tipo;

        public ArchivoDTO(String nombre, String url, String tipo) {
            this.nombre = nombre;
            this.url = url;
            this.tipo = tipo;
        }

        public String getNombre() { return nombre; }
        public String getUrl() { return url; }
        public String getTipo() { return tipo; }
    }

    // Constructor principal original
    public SesionDTO(int id, String codigo, String titulo, String tag, String descripcion, Posicion3D posicion3D, List<EntregableDTO> entregables) {
        this.id = id;
        this.codigo = codigo;
        this.titulo = titulo;
        this.tag = tag;
        this.descripcion = descripcion;
        this.posicion3D = posicion3D;
        this.entregables = entregables;
        this.estadoEntrega = "pendiente";
        this.nota = null;
    }

    // Getters y Setters generales
    public int getId() { return id; }
    public String getCodigo() { return codigo; }
    public String getTitulo() { return titulo; }
    public String getTag() { return tag; }
    public String getDescripcion() { return descripcion; }
    public Posicion3D getPosicion3D() { return posicion3D; }
    public List<EntregableDTO> getEntregables() { return entregables; }

    // Getters y Setters de Entrega
    public int getTareaId() { return tareaId; }
    public void setTareaId(int tareaId) { this.tareaId = tareaId; }

    public String getEstadoEntrega() { return estadoEntrega; }
    public void setEstadoEntrega(String estadoEntrega) { this.estadoEntrega = estadoEntrega; }

    public Double getNota() { return nota; }
    public void setNota(Double nota) { this.nota = nota; }

    public String getMiArchivoUrl() { return miArchivoUrl; }
    public void setMiArchivoUrl(String miArchivoUrl) { this.miArchivoUrl = miArchivoUrl; }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\model\Unit.java`

```java
package com.miempresa.miapp.model;

public class Unit {
    private int id;
    private String tag;
    private String title;
    private String shape;
    private String color;

    public Unit() {}

    public Unit(int id, String tag, String title, String shape, String color) {
        this.id = id;
        this.tag = tag;
        this.title = title;
        this.shape = shape;
        this.color = color;
    }

    // Getters y Setters
    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getTag() { return tag; }
    public void setTag(String tag) { this.tag = tag; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getShape() { return shape; }
    public void setShape(String shape) { this.shape = shape; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\model\Usuario.java`

```java
package com.miempresa.miapp.model;

public class Usuario {
    private int id;
    private String nombre;
    private String email;
    private String password;

    public Usuario() {
    }

    public Usuario(int id, String nombre, String email, String password) {
        this.id = id;
        this.nombre = nombre;
        this.email = email;
        this.password = password;
    }

    // Getters y Setters
    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\service\UnitService.java`

```java
package com.miempresa.miapp.service;

import com.miempresa.miapp.model.Unit;
import java.util.List;

public interface UnitService {
    List<Unit> getAllUnits();
    Unit getUnitById(int id);
}
```

---

### 📄 `src\main\java\com\miempresa\miapp\service\UnitServiceImpl.java`

```java
package com.miempresa.miapp.service;

import com.miempresa.miapp.dao.UnitDAO;
import com.miempresa.miapp.dao.UnitDAOImpl;
import com.miempresa.miapp.model.Unit;
import java.util.List;

public class UnitServiceImpl implements UnitService {

    // Llama al trabajador de la base de datos (DAO)
    private final UnitDAO unitDAO = new UnitDAOImpl();

    @Override
    public List<Unit> getAllUnits() {
        return unitDAO.findAll();
    }

    @Override
    public Unit getUnitById(int id) {
        return unitDAO.findById(id);
    }
}
```

---

### 📄 `src\main\webapp\css\base.css`

```css
:root {
  --bg-color: #040914;
  --neuron-blue: #00e5ff;
  --neuron-active: #00ffaa;
  --neuron-glow: rgba(0, 229, 255, 0.4);
  --panel-bg: rgba(10, 20, 38, 0.85);
  --border-neon: #00e5ff;
  --text-primary: #e0f7fa;
  --text-muted: #80deea;
  --font-mono: 'Courier New', Courier, monospace;
}

* { 
  box-sizing: border-box; 
  margin: 0; 
  padding: 0; 
}

body {
  font-family: 'Segoe UI', system-ui, sans-serif;
  background-color: var(--bg-color);
  color: var(--text-primary);
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  user-select: none;
}
/* ==================== CORRECCIÓN DE POSICIONAMIENTO Z-INDEX ==================== */

#access-screen {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 9, 20, 0.85); /* Permite ver el Matrix al fondo sin tapar la tarjeta */
}

#matrix-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  pointer-events: none; /* Evita que el canvas capture clics destinados al formulario */
}

#access-card {
  position: relative;
  z-index: 1001; /* Asegura que la tarjeta siempre flote sobre el canvas Matrix */
  display: flex;
  max-width: 900px;
  width: 90%;
  background: rgba(8, 14, 28, 0.95);
  border: 1px solid rgba(0, 255, 170, 0.3);
  box-shadow: 0 0 30px rgba(0, 255, 170, 0.15);
  border-radius: 6px;
  overflow: hidden;
}
```

---

### 📄 `src\main\webapp\css\canvas-viewport.css`

```css
/* ==================== CANVASES Y NAVEGACIÓN ==================== */
#canvas-3d-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 1;
  pointer-events: auto;
}

#canvas-3d-container canvas {
  width: 100% !important;
  height: 100% !important;
  pointer-events: auto !important;
}

.viewport {
  width: 150vw;
  height: 150vh;
  position: absolute;
  top: 0;
  left: 0;
  overflow: hidden;
  z-index: 2;
  pointer-events: none;
  background-image: 
    radial-gradient(circle at 50% 50%, rgba(0, 229, 255, 0.05) 0%, transparent 70%),
    radial-gradient(rgba(0, 229, 255, 0.15) 1px, transparent 1px);
  background-size: 100% 100%, 40px 40px;
}

.viewport:active {
  cursor: grabbing;
}

#world, #neurons-container {
  pointer-events: none;
}

#synapse-svg {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  z-index: 1;
  pointer-events: none;
}

.synapse-path {
  stroke: rgba(0, 229, 255, 0.2);
  stroke-width: 3;
  fill: none;
  transition: all 0.5s ease;
  stroke-dasharray: 8 4;
}

.synapse-path.active {
  stroke: var(--neuron-active);
  stroke-width: 4;
  stroke-dasharray: none;
  filter: drop-shadow(0 0 10px var(--neuron-active));
}

/* ==================== NEURONA BIOLUMINISCENTE ==================== */
.neuron-group {
  pointer-events: auto;
}

.dendrites-svg {
  width: 100%; height: 100%;
  overflow: visible;
}

.dendrite-branch {
  stroke: rgba(0, 229, 255, 0.35);
  stroke-width: 2.5;
  fill: none;
  stroke-linecap: round;
  transition: all 0.4s ease;
}

.neuron-group:hover .dendrite-branch {
  stroke: var(--neuron-blue);
  filter: drop-shadow(0 0 6px var(--neuron-blue));
}

.neuron-group.active .dendrite-branch {
  stroke: var(--neuron-active);
  filter: drop-shadow(0 0 8px var(--neuron-active));
}

.soma {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 100px; height: 100px;
  border-radius: 50%;
  background: radial-gradient(circle, #ffffff 0%, var(--neuron-blue) 60%, transparent 100%);
  border: 2px solid var(--neuron-blue);
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-mono); font-weight: bold; font-size: 0.8rem;
  color: #040914;
  box-shadow: 0 0 25px var(--neuron-blue), inset 0 0 10px #ffffff;
  transition: all 0.3s ease;
  font-size: 1.1rem;
}

.neuron-group:hover .soma {
  transform: translate(-50%, -50%) scale(1.25);
  box-shadow: 0 0 35px var(--neuron-blue), inset 0 0 15px #ffffff;
}

.neuron-group.active .soma {
  background: radial-gradient(circle, #ffffff 0%, var(--neuron-active) 70%, transparent 100%);
  border-color: var(--neuron-active);
  box-shadow: 0 0 40px var(--neuron-active), inset 0 0 15px #ffffff;
}

.neuron-group.focused {
  z-index: 10;
}

.neuron-group.focused .soma {
  transform: translate(-50%, -50%) scale(2.1) !important;
  box-shadow: 0 0 50px var(--neuron-active), 0 0 80px rgba(0, 255, 170, 0.6), inset 0 0 20px #ffffff;
  border-color: #ffffff;
}

.neuron-group.focused .dendrite-branch {
  stroke: var(--neuron-active);
  stroke-width: 3.5;
  filter: drop-shadow(0 0 12px var(--neuron-active));
}
```

---

### 📄 `src\main\webapp\css\hud-panels.css`

```css
/* ==================== PANEL LATERAL HUD ==================== */
#session-panel {
  position: fixed;
  top: 50%;
  right: -500px;
  transform: translateY(-50%);
  width: 420px;
  max-width: 90vw;
  background: rgba(5, 12, 24, 0.92);
  border: 1px solid rgba(0, 255, 170, 0.4);
  box-shadow: 0 0 35px rgba(0, 255, 170, 0.2);
  backdrop-filter: blur(15px);
  padding: 1.5rem;
  border-radius: 8px;
  z-index: 100;
  opacity: 0;
  pointer-events: none;
  transition: right 0.5s cubic-bezier(0.16, 1, 0.3, 1), 
              opacity 0.4s ease, 
              transform 0.5s ease;
}

#session-panel.show,
#session-panel.active {
  right: 50px;
  opacity: 1;
  pointer-events: auto;
}

#session-panel::-webkit-scrollbar {
  width: 5px;
}
#session-panel::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
}
#session-panel::-webkit-scrollbar-thumb {
  background: var(--neuron-active);
  border-radius: 3px;
}

.panel-security-tag {
  font-size: 0.65rem;
  color: #ff5252;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
  display: flex;
  justify-content: space-between;
}

.panel-header {
  display: flex; 
  justify-content: space-between; 
  align-items: flex-start;
  gap: 10px;
  border-bottom: 1px dashed rgba(0, 255, 170, 0.3);
  padding-bottom: 0.6rem; 
  margin-bottom: 1rem;
}

.panel-title { 
  font-size: 1.4rem; 
  font-weight: 800; 
  color: #ffffff;
  text-shadow: 0 0 8px #00f3ff;
  word-break: break-word;
  flex: 1;
}

.panel-session-tag {
  font-size: 0.75rem;
  background: rgba(0, 255, 170, 0.1); 
  color: var(--neuron-active);
  border: 1px solid var(--neuron-active);
  padding: 2px 6px; 
  border-radius: 3px; 
  font-weight: bold;
  white-space: nowrap;
}

.panel-stats {
  font-size: 0.78rem;
  color: var(--text-muted); 
  line-height: 1.6; 
  margin-bottom: 1rem;
}

/* ==================== ENTREGABLES Y ARCHIVOS ==================== */
.deliverable-card {
  background: rgba(0, 229, 255, 0.05);
  border: 1px solid rgba(0, 229, 255, 0.2);
  border-radius: 6px;
  padding: 10px;
  margin-top: 10px;
}

.deliverable-title {
  font-size: 0.10rem;
  color: #ffffff;
  font-weight: bold;
  margin-bottom: 4px;
}

.files-list {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.btn-file {
  font-size: 0.65rem;
  padding: 4px 8px;
  background: rgba(0, 255, 170, 0.15);
  border: 1px solid var(--neuron-active);
  color: var(--neuron-active);
  border-radius: 3px;
  text-decoration: none;
  font-family: var(--font-mono);
}

.btn-file:hover {
  background: var(--neuron-active);
  color: #040914;
}
/* Permite que los clics atraviesen las capas transparentes del HUD hacia el Canvas 3D */
#hud-overlay, 
.matrix-container, 
.cyber-canvas-overlay {
    pointer-events: none !important;
}

/* Reactiva la interacción únicamente para botones, campos de texto y paneles interactivos */
#hud-overlay button,
#hud-overlay input,
.interactive-panel,
.deliverables-sidebar,
.cyber-btn {
    pointer-events: auto !important;
}
/* Botón "VOLVER A LAS UNIDADES" anclado arriba a la izquierda */
#back-hud-btn {
  position: fixed !important;
  top: 25px !important;
  left: 30px !important;
  bottom: auto !important;
  z-index: 1000 !important;
}

/* Contenedor HUD inferior (Barra completa en la base) */
#status-hud, 
.hud-header, 
.hud-container {
  position: fixed !important;
  bottom: 10px !important;
  top: auto !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  height: 30px !important;
  padding: 0 35px !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-direction: row !important;
  justify-content: space-between !important;
  align-items: center !important;
  background: transparent !important;
  z-index: 999 !important;
  pointer-events: none;
  background: rgba(72, 71, 71, 0.189) !important;
  backdrop-filter: blur(10px) !important;
}

/* Evitar que los spans colisionen entre sí */
#hud-user-role {
  font-family: 'Courier New', monospace !important;
  font-size: 13px !important;
  color: #00f3ff !important;
  letter-spacing: 1px !important;
  margin: 0 !important;
}

#hud-progress {
  font-family: 'Courier New', monospace !important;
  font-size: 13px !important;
  color: #00f3ff !important;
  letter-spacing: 1px !important;
  margin: 0 !important;
  text-align: right !important;
}
/* ESTILOS DEL MODAL DE SUBIDA CYBERPUNK */
.cyber-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(2, 6, 14, 0.85);
  backdrop-filter: blur(8px);
  z-index: 99999 !important; /* Garantizar que esté por encima del canvas Three.js */
  display: flex;
  justify-content: center;
  align-items: center;
  pointer-events: auto !important; /* Habilitar interacción de puntero */
}

.cyber-modal-content {
  background: #040d1a;
  border: 1px solid #00f3ff;
  box-shadow: 0 0 25px rgba(0, 243, 255, 0.3);
  width: 90%;
  max-width: 480px;
  padding: 20px;
  color: #fff;
  font-family: monospace;
  pointer-events: auto !important;
  position: relative;
  z-index: 100000 !important;
}

.modal-header {
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 1px dashed rgba(0, 243, 255, 0.3);
  padding-bottom: 8px; margin-bottom: 12px;
}

.drop-zone {
  border: 2px dashed rgba(0, 243, 255, 0.4);
  padding: 24px; text-align: center; cursor: pointer;
  background: rgba(0, 243, 255, 0.02);
  transition: all 0.3s ease;
}

.drop-zone:hover {
  border-color: #00f3ff;
  background: rgba(0, 243, 255, 0.08);
}

.file-preview {
  background: rgba(0, 255, 170, 0.05);
  border: 1px solid #00ffaa;
  padding: 12px; margin-top: 10px;
}

.btn-cyber-primary {
  background: rgba(0, 243, 255, 0.15); border: 1px solid #00f3ff;
  color: #00f3ff; padding: 8px 16px; font-family: monospace; cursor: pointer;
  width: 100%; text-align: center;
}
.btn-cyber-primary:disabled { opacity: 0.4; cursor: not-allowed; }

.btn-cyber-danger {
  background: rgba(255, 71, 87, 0.15); border: 1px solid #ff4757;
  color: #ff4757; padding: 4px 8px; font-family: monospace; cursor: pointer; font-size: 11px;
}

.btn-close {
  background: transparent;
  border: none;
  color: #ff4757;
  font-size: 22px;
  cursor: pointer;
  padding: 4px 8px;
  line-height: 1;
}

.btn-close {
  background: transparent;
  border: none;
  color: #ff4757;
  font-size: 22px;
  cursor: pointer;
  padding: 4px 8px;
  line-height: 1;
}
.modal-backdrop {
  position: fixed;
  top: 0; left: 0; width: 100vw; height: 100vh;
  background: rgba(2, 6, 12, 0.85);
  display: flex; align-items: center; justify-content: center;
  z-index: 9999;
}
.modal-container {
  background: #040d1a;
  border: 1px solid #00f3ff;
  box-shadow: 0 0 20px rgba(0, 243, 255, 0.2);
  width: 500px; max-width: 90%;
  padding: 20px; font-family: monospace;
}
.modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.modal-title { color: #00f3ff; font-weight: bold; font-size: 13px; }
.modal-close { background: none; border: none; color: #ff5555; font-size: 18px; cursor: pointer; }

.session-info-tag { font-size: 11px; color: #8a99ad; margin-bottom: 15px; border-bottom: 1px dashed rgba(0, 243, 255, 0.2); padding-bottom: 5px; }

.modal-tabs { display: flex; gap: 10px; margin-bottom: 15px; }
.tab-btn { flex: 1; background: rgba(0, 243, 255, 0.05); border: 1px solid rgba(0, 243, 255, 0.3); color: #8a99ad; padding: 6px; cursor: pointer; font-family: monospace; font-size: 11px; }
.tab-btn.active { background: rgba(0, 243, 255, 0.2); border-color: #00f3ff; color: #00f3ff; font-weight: bold; }

.drop-zone { border: 2px dashed rgba(0, 243, 255, 0.4); padding: 20px; text-align: center; cursor: pointer; margin-bottom: 10px; }
.preview-list { max-height: 120px; overflow-y: auto; margin-top: 10px; }
.preview-item { display: flex; justify-content: space-between; font-size: 11px; color: #00ffaa; margin-bottom: 4px; background: rgba(0, 255, 170, 0.05); padding: 4px 8px; border: 1px solid rgba(0, 255, 170, 0.2); }
.remove-file-btn { color: #ff5555; cursor: pointer; margin-left: 10px; }

.cyber-input { width: 100%; background: #020813; border: 1px solid #00f3ff; color: #00ffaa; padding: 8px; font-family: monospace; margin-top: 6px; box-sizing: border-border-box; }
.cyber-btn { width: 100%; background: rgba(0, 243, 255, 0.15); border: 1px solid #00f3ff; color: #00f3ff; padding: 10px; cursor: pointer; font-family: monospace; font-weight: bold; }
.cyber-btn:disabled { opacity: 0.4; cursor: not-allowed; }
```

---

### 📄 `src\main\webapp\css\styles.css`

```css
:root {
  --bg-color: #040914;
  --neuron-blue: #00e5ff;
  --neuron-active: #00ffaa;
  --neuron-glow: rgba(0, 229, 255, 0.4);
  --panel-bg: rgba(10, 20, 38, 0.85);
  --border-neon: #00e5ff;
  --text-primary: #e0f7fa;
  --text-muted: #80deea;
  --font-mono: 'Courier New', Courier, monospace;
}

* { 
  box-sizing: border-box; 
  margin: 0; 
  padding: 0; 
}

body {
  font-family: 'Segoe UI', system-ui, sans-serif;
  background-color: var(--bg-color);
  color: var(--text-primary);
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  user-select: none;
}

/* ==================== CANVASES Y NAVEGACIÓN ==================== */
#canvas-3d-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 1;
  pointer-events: auto; /* Permite capturar clics directamente en Three.js */
}
#canvas-3d-container canvas {
  width: 100% !important;
  height: 100% !important;
  pointer-events: auto !important;
}

.viewport {
  width: 100vw;
  height: 100vh;
  position: absolute;
  top: 0;
  left: 0;
  overflow: hidden;
  z-index: 2;
  pointer-events: none; /* PERMITE QUE LOS CLICS ATRAVIESEN AL CANVAS 3D */
  background-image: 
    radial-gradient(circle at 50% 50%, rgba(0, 229, 255, 0.05) 0%, transparent 70%),
    radial-gradient(rgba(0, 229, 255, 0.15) 1px, transparent 1px);
  background-size: 100% 100%, 40px 40px;
}

.viewport:active {
  cursor: grabbing;
}

#world, #neurons-container {
  pointer-events: none; /* No bloquea la escena 3D */
}

#synapse-svg {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  z-index: 1;
  pointer-events: none;
}

.synapse-path {
  stroke: rgba(0, 229, 255, 0.2);
  stroke-width: 3;
  fill: none;
  transition: all 0.5s ease;
  stroke-dasharray: 8 4;
}

.synapse-path.active {
  stroke: var(--neuron-active);
  stroke-width: 4;
  stroke-dasharray: none;
  filter: drop-shadow(0 0 10px var(--neuron-active));
}



/* ==================== NEURONA BIOLUMINISCENTE ==================== */
.neuron-group {
  pointer-events: auto; /* Mantiene la interactividad solo en los botones/nodos HTML */
}
.dendrites-svg {
  width: 100%; height: 100%;
  overflow: visible;
}

.dendrite-branch {
  stroke: rgba(0, 229, 255, 0.35);
  stroke-width: 2.5;
  fill: none;
  stroke-linecap: round;
  transition: all 0.4s ease;
}

.neuron-group:hover .dendrite-branch {
  stroke: var(--neuron-blue);
  filter: drop-shadow(0 0 6px var(--neuron-blue));
}

.neuron-group.active .dendrite-branch {
  stroke: var(--neuron-active);
  filter: drop-shadow(0 0 8px var(--neuron-active));
}

.soma {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 50px; height: 50px;
  border-radius: 50%;
  background: radial-gradient(circle, #ffffff 0%, var(--neuron-blue) 60%, transparent 100%);
  border: 2px solid var(--neuron-blue);
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-mono); font-weight: bold; font-size: 0.8rem;
  color: #040914;
  box-shadow: 0 0 25px var(--neuron-blue), inset 0 0 10px #ffffff;
  transition: all 0.3s ease;
}

.neuron-group:hover .soma {
  transform: translate(-50%, -50%) scale(1.25);
  box-shadow: 0 0 35px var(--neuron-blue), inset 0 0 15px #ffffff;
}

.neuron-group.active .soma {
  background: radial-gradient(circle, #ffffff 0%, var(--neuron-active) 70%, transparent 100%);
  border-color: var(--neuron-active);
  box-shadow: 0 0 40px var(--neuron-active), inset 0 0 15px #ffffff;
}

.neuron-group.focused {
  z-index: 10;
}

.neuron-group.focused .soma {
  transform: translate(-50%, -50%) scale(2.2) !important;
  box-shadow: 0 0 50px var(--neuron-active), 0 0 80px rgba(0, 255, 170, 0.6), inset 0 0 20px #ffffff;
  border-color: #ffffff;
}

.neuron-group.focused .dendrite-branch {
  stroke: var(--neuron-active);
  stroke-width: 3.5;
  filter: drop-shadow(0 0 12px var(--neuron-active));
}

/* ==================== PANEL LATERAL HUD ==================== */
#session-panel {
  position: fixed;
  top: 50%;
  right: -500px;
  transform: translateY(-50%);
  width: 420px;
  max-width: 90vw;
  background: rgba(5, 12, 24, 0.92);
  border: 1px solid rgba(0, 255, 170, 0.4);
  box-shadow: 0 0 35px rgba(0, 255, 170, 0.2);
  backdrop-filter: blur(15px);
  padding: 1.5rem;
  border-radius: 8px;
  z-index: 100;
  opacity: 0;
  pointer-events: none;
  /* TRANSICIÓN FLUIDA Y NOTORIA: 0.5s de duración */
  transition: right 0.5s cubic-bezier(0.16, 1, 0.3, 1), 
              opacity 0.4s ease, 
              transform 0.5s ease;
}


#session-panel.show,
#session-panel.active {
  right: 50px; /* Se muestra holgado a la derecha */
  opacity: 1;
  pointer-events: auto;
}

#session-panel::-webkit-scrollbar {
  width: 5px;
}
#session-panel::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
}
#session-panel::-webkit-scrollbar-thumb {
  background: var(--neuron-active);
  border-radius: 3px;
}

.panel-security-tag {
  font-size: 0.65rem;
  color: #ff5252;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
  display: flex;
  justify-content: space-between;
}

.panel-header {
  display: flex; 
  justify-content: space-between; 
  align-items: flex-start;
  gap: 10px;
  border-bottom: 1px dashed rgba(0, 255, 170, 0.3);
  padding-bottom: 0.6rem; 
  margin-bottom: 1rem;
}

.panel-title { 
  font-size: 1.4rem; 
  font-weight: 800; 
  color: #ffffff;
  text-shadow: 0 0 8px #00f3ff;
  word-break: break-word;
  flex: 1;
}

.panel-session-tag {
  font-size: 0.75rem;
  background: rgba(0, 255, 170, 0.1); 
  color: var(--neuron-active);
  border: 1px solid var(--neuron-active);
  padding: 2px 6px; 
  border-radius: 3px; 
  font-weight: bold;
  white-space: nowrap;
}

.panel-stats {
  font-size: 0.78rem;
  color: var(--text-muted); 
  line-height: 1.6; 
  margin-bottom: 1rem;
}

#p-desc {
  color: var(--neuron-active);
  font-style: italic;
  min-height: 40px;
  margin-bottom: 1rem;
  white-space: pre-wrap;
  word-break: break-word;
}

.data-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 6px;
  padding-bottom: 4px;
  border-bottom: 1px dotted rgba(255, 255, 255, 0.08);
}

.data-key { 
  color: rgba(255, 255, 255, 0.6); 
  white-space: nowrap;
}

.data-val { 
  color: var(--neuron-active); 
  font-weight: bold; 
  text-align: right;
  word-break: break-word;
}

.panel-actions { 
  display: flex; 
  gap: 0.6rem; 
  margin-top: 1.2rem; 
}

.btn-action {
  flex: 1; 
  padding: 0.6rem 0;
  background: rgba(0, 255, 170, 0.05);
  border: 1px solid var(--neuron-active);
  color: var(--neuron-active);
  font-family: var(--font-mono); 
  font-size: 0.72rem; 
  font-weight: bold;
  cursor: pointer; 
  text-align: center; 
  border-radius: 4px; 
  transition: all 0.25s ease;
}

.btn-action:hover {
  background: var(--neuron-active);
  color: #040914;
  box-shadow: 0 0 15px var(--neuron-active);
}

.btn-action.btn-close,
.btn-close {
  flex: 0 0 auto;
  min-width: 50px;
  background: rgba(255, 82, 82, 0.1);
  border: 1px solid #ff5252;
  color: #ff5252;
  cursor: pointer;
  z-index: 101;
  user-select: none;
}

.btn-action.btn-close:hover,
.btn-close:hover {
  background: #ff5252;
  color: #ffffff;
  box-shadow: 0 0 15px #ff5252;
}

#status-hud {
  position: fixed; bottom: 0; left: 0; width: 100%; height: 35px;
  background: rgba(4, 9, 20, 0.9); border-top: 1px solid rgba(0, 229, 255, 0.2);
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 20px; font-family: var(--font-mono); font-size: 0.75rem; color: var(--text-muted);
  z-index: 10;
}

@keyframes rescanning {
  0% { opacity: 0.3; transform: translateY(-50%) scale(0.95); }
  50% { opacity: 0.7; transform: translateY(-50%) scale(1.02); }
  100% { opacity: 1; transform: translateY(-50%) scale(1); }
}

#session-panel.rescanning {
  animation: rescanning 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

/* ==================== PANTALLA DE ACCESO / LOGIN TERMINAL ==================== */
#access-screen {
  position: fixed;
  top: 0; left: 0;
  width: 100vw; height: 100vh;
  background: radial-gradient(circle at 50% 50%, #081226 0%, #030710 100%);
  z-index: 100 !important;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.8s;
}

#access-screen.unlocked {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

#matrix-canvas {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  z-index: 1;
  opacity: 0.35;
}

.access-container {
  position: relative;
  z-index: 2;
  border: 1px solid rgba(0, 255, 170, 0.4);
  box-shadow: 0 0 50px rgba(0, 255, 170, 0.25);
  border-radius: 12px;
  background: rgba(6, 15, 30, 0.95);
  backdrop-filter: blur(20px);
  display: flex;
  overflow: hidden;
  transition: all 0.7s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.access-container.initial-state {
  width: 400px;
  height: 480px;
  cursor: pointer;
  animation: cardEntrance3D 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes cardEntrance3D {
  0% {
    opacity: 0;
    transform: scale(0.2) rotateY(180deg) rotateX(45deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotateY(0deg) rotateX(0deg);
  }
}

.access-container.initial-state:hover {
  transform: scale(1.03);
  box-shadow: 0 0 70px rgba(0, 255, 170, 0.5);
}

.access-container.initial-state .terminal-side {
  width: 0;
  opacity: 0;
  padding: 0;
  pointer-events: none;
  overflow: hidden;
  transition: all 0.5s ease;
}

.access-container.expanded {
  width: 900px;
  max-width: 92vw;
  height: 520px;
  cursor: default;
}

.access-container.expanded .terminal-side {
  flex: 1.2;
  opacity: 1;
  padding: 2rem;
  pointer-events: auto;
  transition: opacity 0.6s ease 0.3s;
}

.brain-preview-side {
  flex: 1;
  width: 100%;
  padding: 25px;
  background: rgba(4, 10, 22, 0.6);
  border-right: 1px solid rgba(0, 255, 170, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  position: relative;
  box-sizing: border-box;
}

.brain-status-badge {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #ff5252;
  background: rgba(255, 82, 82, 0.1);
  border: 1px solid #ff5252;
  padding: 4px 12px;
  border-radius: 4px;
  letter-spacing: 2px;
}

.brain-video-container {
  width: 240px;
  height: 240px;
  border-radius: 50%;
  border: 2px dashed var(--neuron-active);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 35px rgba(0, 255, 170, 0.3), inset 0 0 20px rgba(0, 255, 170, 0.2);
  background: #02060e;
  margin: 15px 0;
}

.brain-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  mix-blend-mode: screen;
  filter: drop-shadow(0 0 10px var(--neuron-active)) hue-rotate(10deg);
}

.synapse-overlay {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  border-radius: 50%;
  pointer-events: none;
  background: radial-gradient(circle, transparent 50%, rgba(0, 255, 170, 0.15) 100%);
  animation: pulseSynapse 2.5s ease-in-out infinite alternate;
}

@keyframes pulseSynapse {
  0% { box-shadow: inset 0 0 15px rgba(0, 255, 170, 0.2); }
  100% { box-shadow: inset 0 0 35px rgba(0, 229, 255, 0.6); }
}

.click-prompt {
  text-align: center;
  width: 100%;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--neuron-active);
  letter-spacing: 1.5px;
  animation: pulseText 1.5s infinite alternate;
}

@keyframes pulseText {
  0% { opacity: 0.4; }
  100% { opacity: 1; text-shadow: 0 0 10px var(--neuron-active); }
}

.terminal-side {
  flex: 1.2;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-family: var(--font-mono);
}

.terminal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(0, 255, 170, 0.25);
  padding-bottom: 8px;
}

.terminal-title {
  font-size: 0.75rem;
  color: var(--neuron-active);
  letter-spacing: 1px;
}

#term-status-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: #ff5252;
  box-shadow: 0 0 8px #ff5252;
}

.terminal-body {
  height: 120px;
  overflow-y: auto;
  font-size: 0.75rem;
  line-height: 1.6;
  margin: 12px 0;
  padding: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
}

.log-line.text-muted { color: rgba(255, 255, 255, 0.5); }
.log-line.text-alert { color: #ff5252; }
.log-line.text-active { color: var(--neuron-active); }
.log-line.text-success { color: #00ffaa; font-weight: bold; }

.input-group {
  margin-bottom: 1rem;
}

.input-label {
  display: block;
  font-size: 0.7rem;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.term-input {
  width: 100%;
  padding: 0.6rem 0.8rem;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(0, 255, 170, 0.3);
  border-radius: 4px;
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  outline: none;
  transition: all 0.3s;
}

.term-input:focus {
  border-color: var(--neuron-active);
  box-shadow: 0 0 15px rgba(0, 255, 170, 0.3);
}

.credentials-hint {
  font-size: 0.68rem;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 1rem;
}

.btn-hack {
  width: 100%;
  padding: 0.8rem 0;
  background: rgba(0, 255, 170, 0.1);
  border: 1px solid var(--neuron-active);
  color: var(--neuron-active);
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: bold;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.3s ease;
  letter-spacing: 1px;
}

.btn-hack:hover {
  background: var(--neuron-active);
  color: #040914;
  box-shadow: 0 0 25px var(--neuron-active);
}

/* ==================== TARJETAS Y FICHAS CONFIDENCIALES ==================== */
.deliverable-card {
  background: rgba(0, 229, 255, 0.05);
  border: 1px solid rgba(0, 229, 255, 0.2);
  border-radius: 6px;
  padding: 10px;
  margin-top: 10px;
}

.deliverable-title {
  font-size: 0.8rem;
  color: #ffffff;
  font-weight: bold;
  margin-bottom: 4px;
}

.files-list {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.btn-file {
  font-size: 0.65rem;
  padding: 4px 8px;
  background: rgba(0, 255, 170, 0.15);
  border: 1px solid var(--neuron-active);
  color: var(--neuron-active);
  border-radius: 3px;
  text-decoration: none;
  font-family: var(--font-mono);
}

.btn-file:hover {
  background: var(--neuron-active);
  color: #040914;
}

.confidential-header {
  background: rgba(255, 82, 82, 0.08);
  border: 1px solid rgba(255, 82, 82, 0.3);
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 12px;
  font-family: var(--font-mono);
}

.confidential-stamp {
  font-size: 0.65rem;
  color: #ff5252;
  font-weight: bold;
  letter-spacing: 2px;
  margin-bottom: 4px;
}

.student-info {
  font-size: 0.72rem;
  color: var(--text-primary);
  line-height: 1.4;
}

.info-label {
  color: var(--text-muted);
}

.status-active {
  color: var(--neuron-active);
  font-weight: bold;
}

.btn-close-card {
  background: transparent;
  border: 1px solid rgba(255, 82, 82, 0.4);
  color: #ff5252;
  font-size: 1.1rem;
  line-height: 1;
  padding: 2px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.btn-close-card:hover {
  background: #ff5252;
  color: #040914;
  box-shadow: 0 0 10px #ff5252;
}

```

---

### 📄 `src\main\webapp\css\terminal.css`

```css
/* ==================== KEYFRAMES Y ANIMACIONES ==================== */

@keyframes folderEntrance {
  0% {
    opacity: 0;
    transform: scale(0.9) translateY(30px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes pulseText {
  0% { opacity: 0.35; text-shadow: none; }
  100% { opacity: 1; text-shadow: 0 0 10px #00ffaa; }
}

@keyframes brainRingGlow {
  0% { 
    box-shadow: 0 0 15px rgba(0, 255, 170, 0.3), inset 0 0 15px rgba(0, 255, 170, 0.2);
    border-color: rgba(0, 255, 170, 0.5);
  }
  100% { 
    box-shadow: 0 0 30px rgba(0, 255, 170, 0.6), inset 0 0 25px rgba(0, 255, 170, 0.4);
    border-color: rgba(0, 255, 170, 0.9);
  }
}

@keyframes fadeInTerminal {
  from {
    opacity: 0;
    transform: translateX(15px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

/* ==================== ESTRUCTURA DEL EXPEDIENTE / CARPETA 3D ==================== */

#access-screen {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 9, 20, 0.88);
  backdrop-filter: blur(6px);
}

/* Tarjeta contenedora con forma y corte superior de Carpeta Cyberpunk */
.access-container {
  display: flex;
  height: 560px !important;
  background: rgba(6, 12, 24, 0.96);
  border: 1px solid rgba(0, 255, 170, 0.4);
  /* Esquina cortada / Pestaña de Carpeta de Expediente */
  clip-path: polygon(
    0 0, 
    calc(100% - 35px) 0, 
    100% 35px, 
    100% 100%, 
    0 100%
  );
  border-radius: 6px;
  position: relative;
  z-index: 1001;
  box-shadow: 0 0 40px rgba(0, 255, 170, 0.25);
  animation: folderEntrance 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  transition: width 0.45s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s ease;
}

/* Borde Neón superior adaptado al corte diagonal de la carpeta */
.access-container::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 35px;
  height: 35px;
  background: linear-gradient(135deg, transparent 50%, rgba(0, 255, 170, 0.3) 50%);
  border-bottom: 1px solid rgba(0, 255, 170, 0.5);
  border-left: 1px solid rgba(0, 255, 170, 0.5);
  pointer-events: none;
}

.access-container:hover {
  box-shadow: 0 0 50px rgba(0, 255, 170, 0.35);
}

/* ESTADO 1: COLAPSADO (Ficha de Expediente Cerrada) */
.access-container.initial-state {
  width: 420px !important;
  cursor: pointer !important;
}

.access-container.initial-state .terminal-side {
  display: none !important;
  opacity: 0;
}

.access-container.initial-state .click-prompt {
  display: flex !important;
}

/* ESTADO 2: EXPANDIDO (Expediente Abierto Horizontalmente) */
.access-container.expanded {
  width: 880px !important;
  cursor: default !important;
}

.access-container.expanded .click-prompt {
  display: none !important;
}

.access-container.expanded .terminal-side {
  display: flex !important;
  flex: 1;
  opacity: 1;
  animation: fadeInTerminal 0.4s ease-in-out forwards;
}

/* ==================== LADO IZQUIERDO: SECCIÓN DEL EXPEDIENTE Y CEREBRO ==================== */

.brain-preview-side {
  width: 420px;
  min-width: 420px;
  height: 100%;
  box-sizing: border-box;
  padding: 1.6rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  border-right: 1px solid rgba(0, 255, 170, 0.2);
  background: rgba(4, 9, 20, 0.4);
}

.brain-status-badge {
  width: 100%;
  text-align: center;
  font-size: 0.75rem;
  color: #00ffaa;
  letter-spacing: 2px;
  font-family: monospace;
  margin-top: 4px;
}

/* Ficha Confidencial Roja Superior */
.confidential-header {
  width: 100%;
  box-sizing: border-box;
  background: rgba(255, 82, 82, 0.06);
  border: 1px solid rgba(255, 82, 82, 0.35);
  padding: 12px;
  border-radius: 6px;
  font-family: monospace;
  text-align: left;
}

.confidential-stamp {
  font-size: 0.68rem;
  color: #ff5252;
  font-weight: bold;
  letter-spacing: 2px;
  margin-bottom: 6px;
}

.student-info {
  font-size: 0.72rem;
  color: #ffffff;
  line-height: 1.5;
}

.info-label {
  color: rgba(255, 255, 255, 0.5);
}

.status-active {
  color: #00ffaa;
  font-weight: bold;
}

/* Círculo Neón Punteado para el Cerebro 3D */
.brain-video-container {
  position: relative;
  width: 220px;
  height: 220px;
  border-radius: 50% !important;
  border: 2px dashed rgba(0, 255, 170, 0.6);
  margin: 10px auto;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.3);
  animation: brainRingGlow 2.5s infinite alternate ease-in-out;
}

.brain-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.synapse-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  pointer-events: none;
  background: radial-gradient(circle, rgba(0,255,170,0.05) 0%, rgba(4,9,20,0.5) 85%);
}

/* Botón/Aviso [ HAGA CLIC PARA DESBLOQUEAR ] */
.click-prompt {
  width: 100%;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;
  padding: 10px;
  background: rgba(0, 255, 170, 0.05);
  border: 1px solid rgba(0, 255, 170, 0.3);
  border-radius: 4px;
  color: #00ffaa;
  font-family: monospace;
  font-size: 0.78rem;
  letter-spacing: 2px;
  animation: pulseText 1.5s infinite alternate;
}

/* ==================== LADO DERECHO: TERMINAL ==================== */

.terminal-side {
  height: 100%;
  box-sizing: border-box;
  padding: 1.8rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-family: monospace;
  background: rgba(2, 6, 14, 0.6);
}

.terminal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(0, 255, 170, 0.25);
  padding-bottom: 8px;
}

.terminal-title {
  font-size: 0.75rem;
  color: #00ffaa;
  letter-spacing: 1px;
}

#term-status-dot {
  width: 8px; 
  height: 8px;
  border-radius: 50%;
  background: #ff5252;
  box-shadow: 0 0 8px #ff5252;
}

.terminal-body {
  height: 130px !important;
  overflow-y: auto !important;
  font-size: 0.75rem !important;
  line-height: 1.6 !important;
  margin: 12px 0 !important;
  padding: 8px !important;
  background: rgba(0, 0, 0, 0.65) !important;
  border: 1px solid rgba(0, 255, 170, 0.15) !important;
  border-radius: 4px !important;
}

.terminal-body::-webkit-scrollbar {
  width: 5px;
}
.terminal-body::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.3);
}
.terminal-body::-webkit-scrollbar-thumb {
  background: rgba(0, 255, 170, 0.4);
  border-radius: 2px;
}

.log-line.text-muted { color: rgba(255, 255, 255, 0.5); }
.log-line.text-alert { color: #ff5252; }
.log-line.text-active { color: #00ffaa; }
.log-line.text-success { color: #00ffaa; font-weight: bold; }

.input-group {
  margin-bottom: 0.9rem;
}

.input-label {
  display: block;
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 4px;
}

.term-input {
  width: 100% !important;
  box-sizing: border-box !important;
  padding: 0.6rem 0.8rem !important;
  background: rgba(4, 9, 20, 0.85) !important;
  border: 1px solid rgba(0, 255, 170, 0.3) !important;
  border-radius: 4px !important;
  color: #00ffaa !important;
  font-family: monospace !important;
  font-size: 0.85rem !important;
  outline: none !important;
  transition: all 0.3s ease !important;
  box-shadow: inset 0 0 8px rgba(0, 255, 170, 0.1) !important;
}

.term-input:focus {
  border-color: #00ffaa !important;
  box-shadow: 0 0 15px rgba(0, 255, 170, 0.4), inset 0 0 10px rgba(0, 255, 170, 0.2) !important;
  background: rgba(4, 9, 20, 0.95) !important;
}

.term-input:-webkit-autofill,
.term-input:-webkit-autofill:hover, 
.term-input:-webkit-autofill:focus {
  -webkit-text-fill-color: #00ffaa !important;
  -webkit-box-shadow: 0 0 0px 1000px #040914 inset !important;
  transition: background-color 5000s ease-in-out 0s !important;
}

.credentials-hint {
  font-size: 0.68rem;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 0.8rem;
}

.btn-hack {
  width: 100%;
  padding: 0.8rem 0;
  background: rgba(0, 255, 170, 0.1);
  border: 1px solid #00ffaa;
  color: #00ffaa;
  font-family: monospace;
  font-size: 0.85rem;
  font-weight: bold;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.3s ease;
  letter-spacing: 1px;
}

.btn-hack:hover {
  background: #00ffaa;
  color: #040914;
  box-shadow: 0 0 25px #00ffaa;
}

.btn-close-card {
  background: transparent;
  border: 1px solid rgba(255, 82, 82, 0.4);
  color: #ff5252;
  font-size: 1.1rem;
  line-height: 1;
  padding: 2px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.btn-close-card:hover {
  background: #ff5252;
  color: #040914;
  box-shadow: 0 0 10px #ff5252;
}
```

---

### 📄 `src\main\webapp\js\api.js`

```javascript
import { UNITS_CONFIG, SYSTEM_STATE, CURRICULUM_DATA } from "./config.js";

/**
 * Normaliza la respuesta JSON del Servlet de Java / PostgreSQL
 * al formato de datos estricto que requiere scene3d.js y ui.js.
 */
function normalizeUnitData(rawData) {
  const unitsArray = Array.isArray(rawData)
    ? rawData
    : rawData.unidades || rawData.data || [];

  if (!Array.isArray(unitsArray) || unitsArray.length === 0) {
    console.warn(
      "> [API Adaptador] Formato no válido o array vacío recibido del Servlet.",
    );
    return UNITS_CONFIG;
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
      item.color_hex || item.colorHex || item.color || item.hexColor;
    if (dynamicColor !== undefined && dynamicColor !== null) {
      if (typeof dynamicColor === "string") {
        dynamicColor = dynamicColor.trim();
        if (!dynamicColor.startsWith("#")) {
          dynamicColor = "#" + dynamicColor.replace(/^0x/i, "");
        }
      } else if (typeof dynamicColor === "number") {
        dynamicColor = "#" + dynamicColor.toString(16).padStart(6, "0");
      }
    } else {
      dynamicColor = "#00f3ff";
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
      description:
        item.descripcion || item.description || "Sin descripción disponible.",
      sessions: [],
      sesiones: [],
    };
  });
}

/**
 * Petición de autenticación enviada al Servlet de Java
 */
export async function loginBackend(username, password) {
  const pathSegments = window.location.pathname.split("/").filter(Boolean);
  const CONTEXT_PATH = pathSegments.length > 0 ? `/${pathSegments[0]}` : "";
  const url = `${CONTEXT_PATH}/auth-login`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("> [API Error] Fallo en la autenticación:", error);
    throw error;
  }
}

/**
 * CARGA UNIFICADA, ATÓMICA Y SINCRONIZADA:
 * Obtiene las unidades y las inyecta tanto en UNITS_CONFIG como en CURRICULUM_DATA
 * para garantizar que ui_2.js y scene3d.js lean los datos reales de Supabase.
 */
export async function fetchUnidadesBackend() {
  try {
    const [resUnidades, resSesiones] = await Promise.allSettled([
      fetch("./api/unidades", { headers: { Accept: "application/json" } }),
      fetch("./api/sesiones", { headers: { Accept: "application/json" } }),
    ]);

    let normalizedUnits = UNITS_CONFIG;

    if (resUnidades.status === "fulfilled" && resUnidades.value.ok) {
      const jsonUnidades = await resUnidades.value.json();
      normalizedUnits = normalizeUnitData(jsonUnidades);
    }

    // Inyección de las sesiones de Supabase al árbol de la UI y CURRICULUM_DATA
    if (resSesiones.status === "fulfilled" && resSesiones.value.ok) {
      const sesionesArray = await resSesiones.value.json();
      if (normalizedUnits.length > 0) {
        // Asignación directa para ui_2.js
        normalizedUnits[0].sessions = sesionesArray;
        normalizedUnits[0].sesiones = sesionesArray;

        // Sincronización estricta con CURRICULUM_DATA que usa scene3d.js y ui_2.js
        const unitId = normalizedUnits[0].id || 1;
        if (!CURRICULUM_DATA[unitId]) {
          CURRICULUM_DATA[unitId] = { ...normalizedUnits[0], sessions: {} };
        }

        // Mapear cada sesión del array de Supabase en formato de objeto y array
        const sessionsMap = {};
        sesionesArray.forEach((sess) => {
          sessionsMap[sess.id] = {
            id: sess.id,
            title: sess.titulo,
            name: sess.titulo,
            nombre: sess.titulo,
            tag: sess.tag,
            desc: sess.descripcion,
            descripcion: sess.descripcion,
            estadoEntrega: sess.estadoEntrega,
            nota: sess.nota,
            miArchivoUrl: sess.miArchivoUrl,
            deliverables: sess.entregables || [],
            entregables: sess.entregables || [],
          };
        });
        CURRICULUM_DATA[unitId].sessions = sessionsMap;
      }
    }

    // Actualización unificada y limpia del estado global
    if (Array.isArray(UNITS_CONFIG)) {
      UNITS_CONFIG.length = 0;
      UNITS_CONFIG.push(...normalizedUnits);
    }
    if (SYSTEM_STATE) {
      SYSTEM_STATE.units = normalizedUnits;
    }

    return normalizedUnits;
  } catch (error) {
    console.warn(
      "> [API Warning] Fallo al sincronizar unidades/sesiones. Usando respaldo.",
      error,
    );
    return UNITS_CONFIG;
  }
}

/**
 * Envío multipart del archivo entregable al Servlet Java.
 */
export async function uploadEntregableBackend(
  sessionId,
  tareaId,
  files = [],
  url = null,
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

/**
 * Cancelación de entrega en el backend.
 */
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

/**
 * Alias retrocompatible.
 */
export async function cargarSesionesDesdeAPI() {
  return await fetchUnidadesBackend();
}

// Inicializador único de la aplicación al cargar el DOM
window.addEventListener("DOMContentLoaded", async () => {
  await fetchUnidadesBackend();
  console.log(
    "> [API] Malla curricular y sesiones de Supabase sincronizadas exitosamente.",
  );
});

```

---

### 📄 `src\main\webapp\js\app.js`

```javascript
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
```

---

### 📄 `src\main\webapp\js\config.js`

```javascript
// ==========================================
// CONFIG.JS - ESTADO Y CONSTANTES
// ==========================================

export const SYSTEM_STATE = {
  isAuthenticated: false,
  user: null, // Guardará { id, nombres, apellido, email, rol }
  userRole: "ESTUDIANTE",
  currentUnitId: null,
  currentSession: null,
  viewMode: "GLOBAL", // 'GLOBAL' | 'UNIT_DETAIL'
  isZoomed: false,
};

export let UNITS_CONFIG = [];
export const CURRICULUM_DATA = {};

export function hexToThreeColor(hexStr) {
  if (!hexStr) return 0x00e5ff;
  return parseInt(hexStr.replace("#", "0x"), 16);
}

export function setUnitsConfigFromAPI(apiData) {
  UNITS_CONFIG = apiData.map((u) => ({
    id: u.id,
    tag: u.tag || `UD${String(u.id).padStart(2, "0")}`,
    title: u.nombre || u.title,
    shape: u.forma3d || u.shape || "icosahedron",
    color: typeof u.colorHex === "string" ? hexToThreeColor(u.colorHex) : (u.color || 0x00e5ff),
    creditos: u.creditos || 0
  }));

  UNITS_CONFIG.forEach((unit) => {
    const sessions = {};
    for (let i = 1; i <= 16; i++) {
      const num = i < 10 ? `0${i}` : `${i}`;
      sessions[i] = {
        title: `Sesión ${num}: ${unit.title} - Módulo ${num}`,
        tag: `${unit.tag}-S${num} // DECRYPTED`,
        desc: `Contenido técnico práctico de la Sesión ${num} enfocado en los estándares de la ${unit.title}.`,
        deliverables: [
          `Entregable A - S${num}`,
          `Documentación técnica S${num}`,
          `Código fuente verificado`,
        ],
      };
    }
    CURRICULUM_DATA[unit.id] = { ...unit, sessions };
  });
}

export const SCENE_CONFIG = {
  totalNodes: 16,
  initialPos: { x: 0, y: 0, z: 22 },
};

export const GEOMETRIC_POSITIONS = [
  { x: 0, y: 4, z: 0 },
  { x: 2.8, y: 2.5, z: 1.6 },
  { x: -2.8, y: 2.5, z: 1.6 },
  { x: 0, y: 2.5, z: -3.2 },
  { x: 3.8, y: 0.5, z: 0 },
  { x: 1.9, y: 0.5, z: 3.3 },
  { x: -1.9, y: 0.5, z: 3.3 },
  { x: -3.8, y: 0.5, z: 0 },
  { x: -1.9, y: 0.5, z: -3.3 },
  { x: 1.9, y: 0.5, z: -3.3 },
  { x: 2.8, y: -2.0, z: 1.6 },
  { x: -2.8, y: -2.0, z: 1.6 },
  { x: 0, y: -2.0, z: -3.2 },
  { x: 1.9, y: -3.0, z: 0 },
  { x: -1.9, y: -3.0, z: 0 },
  { x: 0, y: -4.5, z: 0 },
];

export const GEOMETRIC_CONNECTIONS = [
  [0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1],
  [1, 4], [1, 5], [2, 6], [2, 7], [3, 8], [3, 9],
  [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 4],
  [5, 10], [6, 11], [8, 12], [4, 10], [7, 11], [9, 12],
  [10, 13], [11, 14], [12, 13], [12, 14], [13, 15], [14, 15],
  [10, 15], [11, 15]
];

// Posiciones de las tarjetas de las unidades en la vista de cuadrícula
export const CARDS_GRID_POSITIONS = [
  { x: -12.5, y: 4.5, z: 0 }, // UD01
  { x: -4.2, y: 4.5, z: 0 },  // UD02
  { x: 4.2, y: 4.5, z: 0 },   // UD03
  { x: 12.5, y: 4.5, z: 0 },  // UD04
  { x: -8.3, y: -4.5, z: 0 }, // UD05
  { x: 0.0, y: -4.5, z: 0 },  // UD06
  { x: 8.3, y: -4.5, z: 0 },  // UD07
];
```

---

### 📄 `src\main\webapp\js\red-neuronal.js`

```javascript
// ==========================================
// 1. ESTADO GLOBAL Y DATOS DE LAS 7 UNIDADES (16 SESIONES C/U)
// ==========================================
const SYSTEM_STATE = {
  isAuthenticated: false,
  userRole: null,
  currentUnitId: null,
  currentSession: null,
  viewMode: "GLOBAL", // 'GLOBAL' (Carpetas 3D) | 'UNIT_DETAIL' (16 Nodos)
  isZoomed: false,
};

// Configuración de las 7 Unidades Didácticas con geometrías y colores distintivos
const UNITS_CONFIG = [
  {
    id: 1,
    tag: "UD01",
    title: "Unidad 1: Arquitectura y Fundamentos Web",
    shape: "icosahedron",
    color: 0x00e5ff,
  },
  {
    id: 2,
    tag: "UD02",
    title: "Unidad 2: Programación Estructurada y Algoritmos",
    shape: "torus",
    color: 0x0088ff,
  },
  {
    id: 3,
    tag: "UD03",
    title: "Unidad 3: Bases de Datos y Modelamiento",
    shape: "octahedron",
    color: 0x7d2ae8,
  },
  {
    id: 4,
    tag: "UD04",
    title: "Unidad 4: Desarrollo Frontend Avanzado",
    shape: "dodecahedron",
    color: 0x00ffaa,
  },
  {
    id: 5,
    tag: "UD05",
    title: "Unidad 5: Backend y Servicios Web / APIs",
    shape: "cylinder",
    color: 0xff007f,
  },
  {
    id: 6,
    tag: "UD06",
    title: "Unidad 6: Seguridad, Deploy y DevOps",
    shape: "torusKnot",
    color: 0xffaa00,
  },
  {
    id: 7,
    tag: "UD07",
    title: "Unidad 7: Proyecto Integrador Profesional",
    shape: "tetrahedron",
    color: 0x00ffcc,
  },
];

// Mapeo automático de 16 Sesiones por cada Unidad Didáctica
const CURRICULUM_DATA = {};
UNITS_CONFIG.forEach((unit) => {
  const sessions = {};
  for (let i = 1; i <= 16; i++) {
    const num = i < 10 ? `0${i}` : `${i}`;
    sessions[i] = {
      title: `Sesión ${num}: ${unit.title} - Módulo ${num}`,
      tag: `${unit.tag}-S${num} // DECRYPTED`,
      desc: `Contenido técnico práctico de la Sesión ${num} enfocado en los estándares de la ${unit.title}.`,
      deliverables: [
        `Entregable A - S${num}`,
        `Documentación técnica S${num}`,
        `Código fuente verificado`,
      ],
    };
  }
  CURRICULUM_DATA[unit.id] = { ...unit, sessions };
});

// ==========================================
// 2. CONFIGURACIÓN THREE.JS Y ESCENARIO
// ==========================================
let scene, camera, renderer, raycaster, mouse;

const globalCardsGroup = new THREE.Group();
const unitDetailGroup = new THREE.Group();

const clickableCardsMeshes = [];
const clickableSessionMeshes = [];
const nodesData = [];
let linesMesh = null;
let activeSelectedNode = null;

const CONFIG = {
  totalNodes: 16,
  initialPos: { x: 0, y: 0, z: 22 },
};

// Coordenadas fijas para los 16 Nodos
const GEOMETRIC_POSITIONS = [
  { x: 0, y: 4, z: 0 }, // Node 1 (S01)
  { x: 2.8, y: 2.5, z: 1.6 }, // Node 2 (S02)
  { x: -2.8, y: 2.5, z: 1.6 }, // Node 3 (S03)
  { x: 0, y: 2.5, z: -3.2 }, // Node 4 (S04)
  { x: 3.8, y: 0.5, z: 0 }, // Node 5 (S05)
  { x: 1.9, y: 0.5, z: 3.3 }, // Node 6 (S06)
  { x: -1.9, y: 0.5, z: 3.3 }, // Node 7 (S07)
  { x: -3.8, y: 0.5, z: 0 }, // Node 8 (S08)
  { x: -1.9, y: 0.5, z: -3.3 }, // Node 9 (S09)
  { x: 1.9, y: 0.5, z: -3.3 }, // Node 10 (S10)
  { x: 2.8, y: -2.0, z: 1.6 }, // Node 11 (S11)
  { x: -2.8, y: -2.0, z: 1.6 }, // Node 12 (S12)
  { x: 0, y: -2.0, z: -3.2 }, // Node 13 (S13)
  { x: 1.9, y: -3.0, z: 0 }, // Node 14 (S14)
  { x: -1.9, y: -3.0, z: 0 }, // Node 15 (S15)
  { x: 0, y: -4.5, z: 0 }, // Node 16 (S16)
];

const GEOMETRIC_CONNECTIONS = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [2, 3],
  [3, 1],
  [1, 4],
  [1, 5],
  [2, 6],
  [2, 7],
  [3, 8],
  [3, 9],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 4],
  [5, 10],
  [6, 11],
  [8, 12],
  [4, 10],
  [7, 11],
  [9, 12],
  [10, 13],
  [11, 14],
  [12, 13],
  [12, 14],
  [13, 15],
  [14, 15],
  [10, 15],
  [11, 15],
];

// GRID AJUSTADO A 2 FILAS (4 ARRIBA / 3 ABAJO)
const CARDS_GRID_POSITIONS = [
  { x: -10.5, y: 4.0, z: 0 }, // UD01
  { x: -3.5, y: 4.0, z: 0 }, // UD02
  { x: 3.5, y: 4.0, z: 0 }, // UD03
  { x: 10.5, y: 4.0, z: 0 }, // UD04
  { x: -7.0, y: -4.0, z: 0 }, // UD05
  { x: 0.0, y: -4.0, z: 0 }, // UD06
  { x: 7.0, y: -4.0, z: 0 }, // UD07
];

function createGeometryByShape(shapeType) {
  switch (shapeType) {
    case "icosahedron":
      return new THREE.IcosahedronGeometry(0.8, 0);
    case "torus":
      return new THREE.TorusGeometry(0.6, 0.25, 16, 32);
    case "octahedron":
      return new THREE.OctahedronGeometry(0.85, 0);
    case "dodecahedron":
      return new THREE.DodecahedronGeometry(0.75, 0);
    case "cylinder":
      return new THREE.CylinderGeometry(0.55, 0.55, 1.2, 16);
    case "torusKnot":
      return new THREE.TorusKnotGeometry(0.5, 0.18, 64, 8);
    case "tetrahedron":
      return new THREE.TetrahedronGeometry(0.9, 0);
    default:
      return new THREE.SphereGeometry(0.75, 32, 32);
  }
}

// ==========================================
// 3. GENERACIÓN DE TEXTURAS EN ALTA RESOLUCIÓN
// ==========================================
function createFolderTitleTexture(tag, title) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(4, 16, 36, 0.88)";
  ctx.strokeStyle = "#00f3ff";
  ctx.lineWidth = 4;

  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(12, 12, canvas.width - 24, canvas.height - 24, 16);
  } else {
    ctx.rect(12, 12, canvas.width - 24, canvas.height - 24);
  }
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(0, 243, 255, 0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 105);
  ctx.lineTo(canvas.width - 30, 105);
  ctx.stroke();

  ctx.fillStyle = "#00f3ff";
  ctx.font = "bold 36px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tag, canvas.width / 2, 60);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";

  const cleanTitle = title.includes(":") ? title.split(":")[1].trim() : title;

  const words = cleanTitle.split(" ");
  let line1 = "";
  let line2 = "";

  words.forEach((word) => {
    if ((line1 + word).length < 24) {
      line1 += word + " ";
    } else {
      line2 += word + " ";
    }
  });

  if (line2.trim() === "") {
    ctx.fillText(line1.trim(), canvas.width / 2, 165);
  } else {
    ctx.fillText(line1.trim(), canvas.width / 2, 145);
    ctx.fillText(line2.trim(), canvas.width / 2, 185);
  }

  return new THREE.CanvasTexture(canvas);
}

function createNodeBadgeTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(4, 12, 24, 0.85)";
  ctx.strokeStyle = "#00f3ff";
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 8);
  } else {
    ctx.rect(8, 8, canvas.width - 16, canvas.height - 16);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#00f3ff";
  ctx.font = "bold 40px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  return new THREE.CanvasTexture(canvas);
}

// ==========================================
// 4. MODELADO PROCEDIMENTAL DE CARPETA HOLOGRÁFICA
// ==========================================
function createFolderShape(width = 5.0, height = 3.6, radius = 0.25) {
  const shape = new THREE.Shape();
  const w = width / 2;
  const h = height / 2;
  const tabW = 1.6;
  const tabH = 0.45;

  shape.moveTo(-w + radius, -h);
  shape.lineTo(w - radius, -h);
  shape.quadraticCurveTo(w, -h, w, -h + radius);
  shape.lineTo(w, h - radius);
  shape.quadraticCurveTo(w, h, w - radius, h);

  shape.lineTo(-w + tabW + 0.3, h);
  shape.lineTo(-w + tabW, h + tabH);
  shape.lineTo(-w + radius, h + tabH);
  shape.quadraticCurveTo(-w, h + tabH, -w, h + tabH - radius);
  shape.lineTo(-w, -h + radius);
  shape.quadraticCurveTo(-w, -h, -w + radius, -h);

  return shape;
}

function init3D() {
  const container = document.getElementById("canvas-3d-container");
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x040914, 0.015);

  camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000,
  );
  camera.position.set(
    CONFIG.initialPos.x,
    CONFIG.initialPos.y,
    CONFIG.initialPos.z,
  );

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  scene.add(globalCardsGroup);
  scene.add(unitDetailGroup);

  const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
  scene.add(ambientLight);

  buildGlobalCards();
  setupBackButtonHUD();

  window.removeEventListener("click", onGraphClick);
  window.addEventListener("click", onGraphClick);
  window.addEventListener("resize", onWindowResize);

  animate();
}

// ==========================================
// 5. CONSTRUCCIÓN DE LAS CARPETAS HOLOGRÁFICAS
// ==========================================
function buildGlobalCards() {
  globalCardsGroup.clear();
  clickableCardsMeshes.length = 0;

  const folderShape = createFolderShape(5.2, 3.8);
  const extrudeSettings = {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  };

  const folderGeo = new THREE.ExtrudeGeometry(folderShape, extrudeSettings);
  folderGeo.center();

  UNITS_CONFIG.forEach((unit, index) => {
    const folderGroup = new THREE.Group();
    const pos = CARDS_GRID_POSITIONS[index];
    folderGroup.position.set(pos.x, pos.y, pos.z);

    const baseColor = unit.color || 0x00f3ff;

    // Material Neón Semitransparente
    const glassMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.18,
      roughness: 0.1,
      metalness: 0.9,
      side: THREE.DoubleSide,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    });

    // 1. Lámina Trasera
    const backCover = new THREE.Mesh(folderGeo, glassMat);
    const backWire = new THREE.Mesh(folderGeo, wireMat);
    backCover.add(backWire);
    backCover.position.set(0, 0, -0.4);
    folderGroup.add(backCover);

    // 2. Láminas Intermedias en Abanico
    for (let i = 1; i <= 3; i++) {
      const midSheet = new THREE.Mesh(folderGeo, glassMat);
      const midWire = new THREE.Mesh(folderGeo, wireMat);
      midSheet.add(midWire);
      midSheet.scale.set(0.96 - i * 0.02, 0.96 - i * 0.02, 1);
      midSheet.position.set(0, -i * 0.05, -0.4 + i * 0.2);
      midSheet.rotation.x = i * 0.06;
      folderGroup.add(midSheet);
    }

    // 3. Lámina Frontal
    const frontCover = new THREE.Mesh(folderGeo, glassMat);
    const frontWire = new THREE.Mesh(folderGeo, wireMat);
    frontCover.add(frontWire);
    frontCover.position.set(0, -0.1, 0.45);
    frontCover.rotation.x = 0.22;
    folderGroup.add(frontCover);

    // 4. Partículas Flotantes Internas
    const particlesCount = 80;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particlesCount * 3);

    for (let p = 0; p < particlesCount * 3; p += 3) {
      particlePositions[p] = (Math.random() - 0.5) * 4.2;
      particlePositions[p + 1] = (Math.random() - 0.5) * 3.0;
      particlePositions[p + 2] = (Math.random() - 0.5) * 0.8;
    }

    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3),
    );
    const particleMat = new THREE.PointsMaterial({
      color: baseColor,
      size: 0.12,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const dataParticles = new THREE.Points(particleGeo, particleMat);
    folderGroup.add(dataParticles);

    // 5. Cristal 3D Emblemático
    const geom = createGeometryByShape(unit.shape);
    const shapeMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.85,
    });
    const shapeMesh = new THREE.Mesh(geom, shapeMat);
    shapeMesh.scale.set(0.9, 0.9, 0.9);
    shapeMesh.position.set(0, 0.1, 0.1);
    folderGroup.add(shapeMesh);

    // 6. Placa Holográfica con Código y Nombre Completo
    const titleTexture = createFolderTitleTexture(unit.tag, unit.title);
    const spriteMat = new THREE.SpriteMaterial({
      map: titleTexture,
      transparent: true,
      opacity: 0.95,
    });
    const badgeSprite = new THREE.Sprite(spriteMat);
    badgeSprite.scale.set(4.8, 2.4, 1);
    badgeSprite.position.set(0, -1.6, 0.6);
    folderGroup.add(badgeSprite);

    // Referencias para Raycaster
    folderGroup.userData = { unitId: unit.id, frontCover: frontCover };
    frontCover.userData = { unitId: unit.id, parentFolder: folderGroup };
    backCover.userData = { unitId: unit.id, parentFolder: folderGroup };
    shapeMesh.userData = { unitId: unit.id, parentFolder: folderGroup };

    clickableCardsMeshes.push(frontCover, backCover, shapeMesh);
    globalCardsGroup.add(folderGroup);
  });
}

// ==========================================
// 6. CONSTRUCCIÓN DE LOS 16 NODOS (DETALLE DE LA UNIDAD)
// ==========================================
function build16NodesGraphForUnit(unitId) {
  unitDetailGroup.clear();
  clickableSessionMeshes.length = 0;
  nodesData.length = 0;

  const unit = CURRICULUM_DATA[unitId];
  if (!unit) return;

  const shapeGeom = createGeometryByShape(unit.shape);

  for (let i = 0; i < CONFIG.totalNodes; i++) {
    const sessionId = i + 1;
    const sessionData = unit.sessions[sessionId];

    const material = new THREE.MeshStandardMaterial({
      color: unit.color,
      emissive: unit.color,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    });

    const mesh = new THREE.Mesh(shapeGeom, material);
    mesh.scale.set(0.45, 0.45, 0.45);

    const pos = GEOMETRIC_POSITIONS[i] || { x: 0, y: 0, z: 0 };
    mesh.position.set(pos.x, pos.y, pos.z);

    mesh.userData = {
      id: i,
      sessionId: sessionId,
      unitId: unitId,
      sessionData: sessionData,
      originalColor: unit.color,
    };

    nodesData.push(mesh);
    clickableSessionMeshes.push(mesh);

    const badgeNum = i < 9 ? `S0${i + 1}` : `S${i + 1}`;
    const spriteMaterial = new THREE.SpriteMaterial({
      map: createNodeBadgeTexture(badgeNum),
      transparent: true,
      depthTest: false,
    });

    const badgeSprite = new THREE.Sprite(spriteMaterial);
    badgeSprite.scale.set(1.6, 0.8, 1);
    badgeSprite.position.set(0, 0.65, 0);

    mesh.userData.badge = badgeSprite;
    mesh.add(badgeSprite);

    unitDetailGroup.add(mesh);
  }

  updateConnections(unit.color);
}

function updateConnections(unitColor) {
  if (linesMesh) unitDetailGroup.remove(linesMesh);

  const linePositions = [];

  GEOMETRIC_CONNECTIONS.forEach(([p1Index, p2Index]) => {
    const nodeA = nodesData[p1Index];
    const nodeB = nodesData[p2Index];

    if (nodeA && nodeB) {
      linePositions.push(
        nodeA.position.x,
        nodeA.position.y,
        nodeA.position.z,
        nodeB.position.x,
        nodeB.position.y,
        nodeB.position.z,
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(linePositions, 3),
  );

  const material = new THREE.LineDashedMaterial({
    color: unitColor,
    transparent: true,
    opacity: 0.45,
    dashSize: 0.3,
    gapSize: 0.15,
    scale: 1.0,
  });

  linesMesh = new THREE.LineSegments(geometry, material);
  linesMesh.computeLineDistances();
  unitDetailGroup.add(linesMesh);
}

// ==========================================
// 7. INTERACCIÓN Y NAVEGACIÓN
// ==========================================
function onGraphClick(event) {
  if (
    !SYSTEM_STATE.isAuthenticated ||
    event.target.closest("#access-screen") ||
    event.target.closest("#session-panel") ||
    event.target.closest("#back-hud-btn")
  ) {
    return;
  }

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  if (SYSTEM_STATE.viewMode === "GLOBAL") {
    const intersects = raycaster.intersectObjects(clickableCardsMeshes);
    if (intersects.length > 0) {
      const hitObj = intersects[0].object;
      const unitId =
        hitObj.userData.unitId ||
        (hitObj.userData.parentFolder &&
          hitObj.userData.parentFolder.userData.unitId);
      if (unitId) openUnitDetailView(unitId);
    }
  } else if (SYSTEM_STATE.viewMode === "UNIT_DETAIL") {
    const intersects = raycaster.intersectObjects(clickableSessionMeshes);
    if (intersects.length > 0) {
      const selectedNode = intersects[0].object;
      focusOnGraphNode(selectedNode);
    }
  }
}

function openUnitDetailView(unitId) {
  SYSTEM_STATE.viewMode = "UNIT_DETAIL";
  SYSTEM_STATE.currentUnitId = unitId;

  let selectedFolder = null;
  globalCardsGroup.children.forEach((group) => {
    if (group.userData && group.userData.unitId === unitId) {
      selectedFolder = group;
    }
  });

  if (!selectedFolder) return;

  globalCardsGroup.children.forEach((group) => {
    if (group !== selectedFolder) {
      gsap.to(group.position, {
        y: group.position.y - 18,
        duration: 0.5,
        ease: "power2.in",
      });
      group.traverse((child) => {
        if (child.material) {
          gsap.to(child.material, { opacity: 0, duration: 0.4 });
        }
      });
    }
  });

  if (selectedFolder.userData.frontCover) {
    gsap.to(selectedFolder.userData.frontCover.rotation, {
      x: 0.85,
      duration: 0.6,
      ease: "power2.out",
    });
  }

  gsap.to(selectedFolder.position, {
    x: 0,
    y: 0,
    z: 11,
    duration: 0.9,
    ease: "power3.inOut",
  });

  gsap.to(selectedFolder.rotation, {
    y: Math.PI * 2,
    duration: 1.0,
    ease: "power2.inOut",
  });

  gsap.to(selectedFolder.scale, {
    x: 2.8,
    y: 2.8,
    z: 2.8,
    duration: 0.9,
    ease: "power2.in",
  });

  selectedFolder.traverse((child) => {
    if (child.material) {
      gsap.to(child.material, {
        opacity: 0,
        duration: 0.6,
        delay: 0.3,
      });
    }
  });

  build16NodesGraphForUnit(unitId);
  unitDetailGroup.position.set(0, 0, 0);
  unitDetailGroup.rotation.set(0, 0, 0);
  unitDetailGroup.scale.set(0.001, 0.001, 0.001);
  unitDetailGroup.visible = true;

  gsap.to(unitDetailGroup.scale, {
    x: 1,
    y: 1,
    z: 1,
    duration: 1.1,
    delay: 0.65,
    ease: "back.out(1.5)",
  });

  const btnBack = document.getElementById("back-hud-btn");
  if (btnBack) btnBack.style.display = "flex";

  const hudProgress = document.getElementById("hud-progress");
  if (hudProgress)
    hudProgress.textContent = `> EXPEDIENTE UNIDAD 0${unitId} DESPLEGADO (16 NODOS)`;
}

window.resetCameraView = function () {
  SYSTEM_STATE.isZoomed = false;
  SYSTEM_STATE.currentSession = null;

  if (activeSelectedNode) {
    gsap.to(activeSelectedNode.scale, {
      x: 0.45,
      y: 0.45,
      z: 0.45,
      duration: 0.5,
      ease: "power2.out",
    });
    nodesData.forEach((n) => {
      if (n.userData.badge) n.userData.badge.material.opacity = 1.0;
    });
    activeSelectedNode = null;
  }

  gsap.to(unitDetailGroup.position, {
    x: 0,
    y: 0,
    z: 0,
    duration: 0.9,
    ease: "power3.inOut",
  });

  gsap.to(unitDetailGroup.rotation, {
    x: 0,
    y: unitDetailGroup.rotation.y,
    z: 0,
    duration: 0.9,
    ease: "power3.inOut",
  });

  const panel = document.getElementById("session-panel");
  if (panel) panel.classList.remove("show", "active");
};

window.returnToGlobalView = function () {
  window.resetCameraView();
  SYSTEM_STATE.viewMode = "GLOBAL";
  SYSTEM_STATE.currentUnitId = null;

  gsap.to(unitDetailGroup.scale, {
    x: 0,
    y: 0,
    z: 0,
    duration: 0.4,
    ease: "power2.in",
    onComplete: () => {
      unitDetailGroup.visible = false;
    },
  });

  buildGlobalCards();
  globalCardsGroup.position.set(0, 0, 0);
  globalCardsGroup.visible = true;

  const btnBack = document.getElementById("back-hud-btn");
  if (btnBack) btnBack.style.display = "none";

  const hudProgress = document.getElementById("hud-progress");
  if (hudProgress) hudProgress.textContent = "> 7 PORTAFOLIOS DISPONIBLES";
};

// ==========================================
// 8. ANIMACIONES Y DECODIFICADOR
// ==========================================
function focusOnGraphNode(node) {
  if (activeSelectedNode && activeSelectedNode !== node) {
    gsap.to(activeSelectedNode.scale, {
      x: 0.45,
      y: 0.45,
      z: 0.45,
      duration: 0.4,
      ease: "power2.out",
    });
    nodesData.forEach((n) => {
      if (n.userData.badge) {
        n.userData.badge.material.opacity = n === node ? 1.0 : 0.25;
      }
    });
  }

  activeSelectedNode = node;
  SYSTEM_STATE.isZoomed = true;
  SYSTEM_STATE.currentSession = node.userData.sessionId;

  gsap.to(node.scale, {
    x: 2.2,
    y: 2.2,
    z: 2.2,
    duration: 0.8,
    ease: "back.out(1.7)",
  });

  const pos = node.position;
  const targetRotationY = -Math.atan2(pos.x, pos.z);
  const distanceXZ = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
  const targetRotationX = Math.atan2(pos.y, distanceXZ);

  gsap.to(unitDetailGroup.rotation, {
    x: targetRotationX,
    y: targetRotationY,
    z: 0,
    duration: 1.0,
    ease: "power3.inOut",
  });

  const nodeRadius = pos.length();
  gsap.to(unitDetailGroup.position, {
    x: -3.5,
    y: 0,
    z: CONFIG.initialPos.z - nodeRadius - 12.0,
    duration: 1.0,
    ease: "power3.inOut",
  });

  openDecodedPanel(node.userData.sessionId);
}

function setupBackButtonHUD() {
  let btn = document.getElementById("back-hud-btn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "back-hud-btn";
    btn.style.cssText = `
            position: fixed;
            top: 25px;
            left: 25px;
            z-index: 999;
            display: none;
            align-items: center;
            gap: 8px;
            background: rgba(4, 16, 36, 0.88);
            border: 1px solid #00f3ff;
            color: #00f3ff;
            padding: 10px 18px;
            border-radius: 6px;
            font-family: monospace;
            font-weight: bold;
            cursor: pointer;
            box-shadow: 0 0 15px rgba(0,243,255,0.3);
            transition: all 0.3s ease;
        `;
    btn.innerHTML = "◄ VOLVER A LAS 7 UNIDADES";
    btn.addEventListener("click", window.returnToGlobalView);
    document.body.appendChild(btn);
  }
}

function animate() {
  requestAnimationFrame(animate);

  if (SYSTEM_STATE.viewMode === "GLOBAL") {
    globalCardsGroup.children.forEach((folderGroup) => {
      const shapeMesh = folderGroup.children[5];
      if (shapeMesh) {
        shapeMesh.rotation.y += 0.015;
        shapeMesh.rotation.x += 0.008;
      }
    });
  } else if (SYSTEM_STATE.viewMode === "UNIT_DETAIL") {
    if (!SYSTEM_STATE.isZoomed) {
      unitDetailGroup.rotation.y += 0.0012;
      unitDetailGroup.rotation.x += 0.0005;
    } else {
      const time = Date.now() * 0.0015;
      unitDetailGroup.position.y = Math.sin(time) * 0.3;
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function onWindowResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ==========================================
// 9. PANEL Y EFECTOS MATRIX
// ==========================================
const activeDecodeIntervals = {};

function openDecodedPanel(sessionId) {
  const unit = CURRICULUM_DATA[SYSTEM_STATE.currentUnitId];
  if (!unit) return;
  const data = unit.sessions[sessionId];
  if (!data) return;

  const panel = document.getElementById("session-panel");
  if (!panel) return;

  if (panel.classList.contains("show")) {
    panel.classList.remove("show", "active");
    Object.keys(activeDecodeIntervals).forEach((key) =>
      clearInterval(activeDecodeIntervals[key]),
    );

    setTimeout(() => {
      renderAndShowPanelContent(panel, data);
    }, 500);
  } else {
    renderAndShowPanelContent(panel, data);
  }
}

function renderAndShowPanelContent(panel, data) {
  const roleBadge = document.getElementById("panel-role-badge");
  if (roleBadge) {
    roleBadge.textContent = `// ROLE: ${SYSTEM_STATE.userRole || "DOCENTE"} (EXTRACTION MODE)`;
  }

  const titleElem = document.getElementById("p-title");
  const tagElem = document.getElementById("p-tag");
  const descElem = document.getElementById("p-desc");
  const delivContainer = document.getElementById("deliverables-container");

  if (titleElem) titleElem.textContent = "";
  if (tagElem) tagElem.textContent = "";
  if (descElem) descElem.textContent = "";
  if (delivContainer) delivContainer.innerHTML = "";

  panel.classList.add("show", "active");

  runTextDecodeEffect(titleElem, data.title, "title");
  runTextDecodeEffect(tagElem, data.tag, "tag");
  runTypewriterEffect(descElem, data.desc, "desc");

  if (delivContainer) {
    delivContainer.innerHTML =
      '<strong style="color:#00f3ff; display:block; margin-bottom:8px;">[ ARCHIVOS RECOVERED ]:</strong>';
    const ul = document.createElement("ul");
    ul.style.listStyle = "none";
    ul.style.paddingLeft = "0";
    ul.style.marginTop = "8px";

    delivContainer.appendChild(ul);

    data.deliverables.forEach((item, index) => {
      const li = document.createElement("li");
      li.style.marginBottom = "6px";
      li.style.opacity = "0";
      li.style.transform = "translateX(-10px)";
      li.style.transition = "all 0.3s ease";
      li.innerHTML = `<span style="color:#00ffaa;">></span> ${item}`;
      ul.appendChild(li);

      setTimeout(
        () => {
          li.style.opacity = "1";
          li.style.transform = "translateX(0)";
        },
        300 + index * 150,
      );
    });
  }
}

function runTextDecodeEffect(element, finalText, key) {
  if (!element) return;
  if (activeDecodeIntervals[key]) clearInterval(activeDecodeIntervals[key]);

  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/#$_";
  let iterations = 0;

  activeDecodeIntervals[key] = setInterval(() => {
    element.textContent = finalText
      .split("")
      .map((char, index) => {
        if (index < iterations) return finalText[index];
        return chars[Math.floor(Math.random() * chars.length)];
      })
      .join("");

    if (iterations >= finalText.length) {
      clearInterval(activeDecodeIntervals[key]);
    }
    iterations += 1 / 2;
  }, 25);
}

function runTypewriterEffect(element, finalText, key) {
  if (!element) return;
  if (activeDecodeIntervals[key]) clearInterval(activeDecodeIntervals[key]);

  element.textContent = "";
  let index = 0;

  activeDecodeIntervals[key] = setInterval(() => {
    if (index < finalText.length) {
      element.textContent += finalText.charAt(index);
      index++;
    } else {
      clearInterval(activeDecodeIntervals[key]);
    }
  }, 15);
}

let matrixInterval = null;

function initMatrixCanvas() {
  const canvas = document.getElementById("matrix-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const katakana =
    "アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブヅプ";
  const latin = "0123456789ABCDEF<>/#_";
  const alphabet = katakana + latin;

  const fontSize = 14;
  const columns = Math.floor(canvas.width / fontSize);
  const rainDrops = Array(columns).fill(1);

  function draw() {
    ctx.fillStyle = "rgba(4, 9, 20, 0.05)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#00f3ff";
    ctx.font = fontSize + "px monospace";

    for (let i = 0; i < rainDrops.length; i++) {
      const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      ctx.fillText(text, i * fontSize, rainDrops[i] * fontSize);

      if (rainDrops[i] * fontSize > canvas.height && Math.random() > 0.975) {
        rainDrops[i] = 0;
      }
      rainDrops[i]++;
    }
  }

  if (matrixInterval) clearInterval(matrixInterval);
  matrixInterval = setInterval(draw, 33);
}

window.revealLoginForm = function () {
  const card = document.getElementById("access-card");
  const prompt = document.getElementById("click-prompt");
  if (card && card.classList.contains("initial-state")) {
    card.classList.remove("initial-state");
    card.classList.add("expanded");
    if (prompt) prompt.style.display = "none";
    appendLogLine("> TERMINAL UNLOCKED. READY FOR CREDENTIALS.");
  }
};

window.updateRoleHint = function () {
  const roleSelect = document.getElementById("user-role");
  const hintBox = document.getElementById("role-hint");
  if (!roleSelect || !hintBox) return;

  if (roleSelect.value === "DOCENTE") {
    hintBox.innerHTML =
      "<span>[ HINT DOCENTE ]: Clave -> <strong>HACK_BRAIN</strong></span>";
  } else {
    hintBox.innerHTML =
      "<span>[ HINT ESTUDIANTE ]: Clave -> <strong>CORE_16S</strong></span>";
  }
};

window.handleInfiltration = async function (event) {
  event.preventDefault();

  const role = document.getElementById("user-role").value;
  const key = document.getElementById("user-key").value;
  const statusDot = document.getElementById("term-status-dot");

  appendLogLine(`> AUTENTICANDO CON EL SERVIDOR JAVA... [ROLE: ${role}]`);

  try {
    // Petición HTTP POST al Servlet en Java
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role: role, key: key }),
    });

    const data = await response.json();

    if (data.success) {
      SYSTEM_STATE.isAuthenticated = true;
      SYSTEM_STATE.userRole = data.role;

      if (statusDot) statusDot.style.backgroundColor = "#00ff66";
      appendLogLine("> ACCESO CONCEDIDO POR EL SERVIDOR. CARGANDO DATOS 3D...");

      setTimeout(() => {
        const accessScreen = document.getElementById("access-screen");
        if (accessScreen) {
          accessScreen.style.display = "none";
          startSystem(); // Inicia Three.js
        }
      }, 1000);
    } else {
      if (statusDot) statusDot.style.backgroundColor = "#ff4757";
      appendLogLine(`> ERROR DEL SERVIDOR: ${data.message}`);
    }
  } catch (error) {
    if (statusDot) statusDot.style.backgroundColor = "#ff4757";
    appendLogLine("> ERROR DE CONEXIÓN CON EL BACKEND JAVA");
    console.error("Error en login:", error);
  }
};
async function loadUnitsFromBackend() {
  try {
    const response = await fetch("/api/units");
    const unitsData = await response.json();

    // Asignas los datos recibidos de Java a tu variable global
    window.UNITS_CONFIG = unitsData;

    // Generas la escena 3D con la información real del Servidor
    buildGlobalCards();
  } catch (error) {
    console.error("No se pudieron obtener las unidades desde Java", error);
  }
}

function appendLogLine(text) {
  const logsContainer = document.getElementById("terminal-logs");
  if (!logsContainer) return;
  const p = document.createElement("p");
  p.className = "log-line text-active";
  p.textContent = text;
  logsContainer.appendChild(p);
  logsContainer.scrollTop = logsContainer.scrollHeight;
}

function startSystem() {
  const hudRole = document.getElementById("hud-user-role");
  const hudProgress = document.getElementById("hud-progress");

  if (hudRole)
    hudRole.textContent = `SYSTEM: ONLINE // ROLE: ${SYSTEM_STATE.userRole}`;
  if (hudProgress) hudProgress.textContent = "> 7 PORTAFOLIOS DISPONIBLES";

  init3D();
}

document.addEventListener("DOMContentLoaded", () => {
  initMatrixCanvas();

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (SYSTEM_STATE.isZoomed) {
        window.resetCameraView();
      } else if (SYSTEM_STATE.viewMode === "UNIT_DETAIL") {
        window.returnToGlobalView();
      }
    }
  });

  const btnCloseAccess = document.getElementById("btn-close-access-card");
  if (btnCloseAccess) {
    btnCloseAccess.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = document.getElementById("access-card");
      if (card) {
        card.classList.remove("expanded");
        card.classList.add("initial-state");
      }
      const prompt = document.getElementById("click-prompt");
      if (prompt) prompt.style.display = "block";
    });
  }
});

```

---

### 📄 `src\main\webapp\js\scene3d.js`

```javascript
// ==========================================
// SCENE3D.JS - MOTOR THREE.JS Y GRAFO 3D
// ==========================================
import { showDeliverablesPanel, hideDeliverablesPanel } from "./ui.js";
import {
  SYSTEM_STATE,
  UNITS_CONFIG,
  CURRICULUM_DATA,
  SCENE_CONFIG,
  GEOMETRIC_POSITIONS,
  GEOMETRIC_CONNECTIONS,
  CARDS_GRID_POSITIONS,
} from "./config.js";

import { openDecodedPanel } from "./ui.js";

let scene, camera, renderer, raycaster, mouse;
const globalCardsGroup = new THREE.Group();
const unitDetailGroup = new THREE.Group();

const clickableCardsMeshes = [];
const clickableSessionMeshes = [];
const nodesData = [];
let linesMesh = null;
let activeSelectedNode = null;

function createGeometryByShape(shapeType) {
  const shape = (shapeType || "").toLowerCase();

  switch (shape) {
    case "icosahedron":
      return new THREE.IcosahedronGeometry(0.8, 0);
    case "torus":
      return new THREE.TorusGeometry(0.6, 0.25, 16, 32);
    case "octahedron":
      return new THREE.OctahedronGeometry(0.85, 0);
    case "dodecahedron":
      return new THREE.DodecahedronGeometry(0.75, 0);
    case "cylinder":
      return new THREE.CylinderGeometry(0.55, 0.55, 1.2, 16);
    case "torusknot": // Cubre "torusKnot" al convertir a toLowerCase()
      return new THREE.TorusKnotGeometry(0.5, 0.18, 64, 8);
    case "tetrahedron":
      return new THREE.TetrahedronGeometry(0.9, 0);
    default:
      return new THREE.SphereGeometry(0.75, 32, 32);
  }
}

function createFolderShape(width = 5.0, height = 3.6, radius = 0.25) {
  const shape = new THREE.Shape();
  const w = width / 2;
  const h = height / 2;
  const tabW = 1.6;
  const tabH = 0.45;

  shape.moveTo(-w + radius, -h);
  shape.lineTo(w - radius, -h);
  shape.quadraticCurveTo(w, -h, w, -h + radius);
  shape.lineTo(w, h - radius);
  shape.quadraticCurveTo(w, h, w - radius, h);
  shape.lineTo(-w + tabW + 0.3, h);
  shape.lineTo(-w + tabW, h + tabH);
  shape.lineTo(-w + radius, h + tabH);
  shape.quadraticCurveTo(-w, h + tabH, -w, h + tabH - radius);
  shape.lineTo(-w, -h + radius);
  shape.quadraticCurveTo(-w, -h, -w + radius, -h);

  return shape;
}

function createFolderTitleTexture(tag, nombre) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; // Mayor resolución para evitar pixelación
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(4, 16, 36, 0.92)";
  ctx.strokeStyle = "#00f3ff";
  ctx.lineWidth = 6;

  ctx.beginPath();
  if (ctx.roundRect)
    ctx.roundRect(20, 20, canvas.width - 40, canvas.height - 40, 24);
  else ctx.rect(20, 20, canvas.width - 40, canvas.height - 40);
  ctx.fill();
  ctx.stroke();

  // Línea divisoria interna
  ctx.strokeStyle = "rgba(0, 243, 255, 0.4)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(50, 180);
  ctx.lineTo(canvas.width - 50, 180);
  ctx.stroke();

  // Código de la unidad (Ej: UD-01) - Texto Grande
  ctx.fillStyle = "#00f3ff";
  ctx.font = "bold 64px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tag, canvas.width / 2, 100);

  // Título de la unidad - Texto grande, claro y distribuido en 2 líneas si es largo
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px sans-serif";

  const cleanTitle = nombre.includes(":")
    ? nombre.split(":")[1].trim()
    : nombre;
  const words = cleanTitle.split(" ");
  let line1 = "",
    line2 = "";

  words.forEach((word) => {
    if ((line1 + word).length < 20) line1 += word + " ";
    else line2 += word + " ";
  });

  if (line2.trim() === "") {
    ctx.fillText(line1.trim(), canvas.width / 2, 310);
  } else {
    ctx.fillText(line1.trim(), canvas.width / 2, 275);
    ctx.fillText(line2.trim(), canvas.width / 2, 345);
  }

  return new THREE.CanvasTexture(canvas);
}

function createNodeBadgeTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 254;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "rgba(4, 12, 24, 0.85)";
  ctx.strokeStyle = "#00f3ff";
  ctx.lineWidth = 4;

  ctx.beginPath();
  if (ctx.roundRect)
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 8);
  else ctx.rect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#00f3ff";
  ctx.font = "bold 36px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  return new THREE.CanvasTexture(canvas);
}

export function init3D() {
  const container = document.getElementById("canvas-3d-container");
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x040914, 0.015);

  camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000,
  );
  camera.position.set(
    SCENE_CONFIG.initialPos.x,
    SCENE_CONFIG.initialPos.y,
    SCENE_CONFIG.initialPos.z,
  );

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  scene.add(globalCardsGroup);
  scene.add(unitDetailGroup);

  const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
  scene.add(ambientLight);

  buildGlobalCards();
  setupBackButtonHUD();
  setupHeaderHUD();

  window.removeEventListener("click", onGraphClick);
  window.addEventListener("click", onGraphClick);
  window.addEventListener("resize", onWindowResize);

  animate();
}

export function buildGlobalCards() {
  globalCardsGroup.clear();
  clickableCardsMeshes.length = 0;

  const folderShape = createFolderShape(6.8, 4.8);
  const extrudeSettings = {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  };

  const folderGeo = new THREE.ExtrudeGeometry(folderShape, extrudeSettings);
  folderGeo.center();

  UNITS_CONFIG.forEach((unit, index) => {
    const folderGroup = new THREE.Group();
    const pos = CARDS_GRID_POSITIONS[index] || { x: 0, y: 0, z: 0 };
    folderGroup.position.set(pos.x, pos.y, pos.z);

    // 1. EXTRAER CAMPOS REALES DE POSTGRESQL
    const unitTag = unit.tag || unit.code || `UD-0${index + 1}`;
    const unitName =
      unit.nombre || unit.name || unit.title || `Unidad ${index + 1}`;
    const baseColor = unit.color_hex || unit.color || "#00f3ff";
    const shapeType = (unit.forma_3d || unit.shape || "icosahedron")
      .toLowerCase()
      .trim();

    const glassMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.18,
      roughness: 0.1,
      metalness: 0.9,
      side: THREE.DoubleSide,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    });

    // Tapa posterior
    const backCover = new THREE.Mesh(folderGeo, glassMat);
    const backWire = new THREE.Mesh(folderGeo, wireMat);
    backCover.add(backWire);
    backCover.position.set(0, 0, -0.4);
    folderGroup.add(backCover);

    // Hojas centrales
    for (let i = 1; i <= 3; i++) {
      const midSheet = new THREE.Mesh(folderGeo, glassMat);
      const midWire = new THREE.Mesh(folderGeo, wireMat);
      midSheet.add(midWire);
      midSheet.scale.set(0.96 - i * 0.02, 0.96 - i * 0.02, 1);
      midSheet.position.set(0, -i * 0.05, -0.4 + i * 0.2);
      midSheet.rotation.x = i * 0.06;
      folderGroup.add(midSheet);
    }

    // Tapa frontal
    const frontCover = new THREE.Mesh(folderGeo, glassMat);
    const frontWire = new THREE.Mesh(folderGeo, wireMat);
    frontCover.add(frontWire);
    frontCover.position.set(0, -0.1, 0.45);
    frontCover.rotation.x = 0.22;
    folderGroup.add(frontCover);

    // Partículas de datos neón
    const particlesCount = 80;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particlesCount * 3);

    for (let p = 0; p < particlesCount * 3; p += 3) {
      particlePositions[p] = (Math.random() - 0.5) * 4.2;
      particlePositions[p + 1] = (Math.random() - 0.5) * 3.0;
      particlePositions[p + 2] = (Math.random() - 0.5) * 0.8;
    }

    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3),
    );
    const particleMat = new THREE.PointsMaterial({
      color: baseColor,
      size: 0.12,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const dataParticles = new THREE.Points(particleGeo, particleMat);
    folderGroup.add(dataParticles);

    // 2. FORMA 3D CENTRAL DINÁMICA
    const geom = createGeometryByShape(shapeType);
    const shapeMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.85,
    });
    const shapeMesh = new THREE.Mesh(geom, shapeMat);
    shapeMesh.scale.set(0.9, 0.9, 0.9);
    shapeMesh.position.set(0, 0.1, 0.1);
    folderGroup.add(shapeMesh);

    // 3. ETIQUETA / SPRITE CON NOMBRE DE PROGRAMA REAL (Escalado Proporcional)
    const titleTexture = createFolderTitleTexture(unitTag, unitName);
    const spriteMat = new THREE.SpriteMaterial({
      map: titleTexture,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const badgeSprite = new THREE.Sprite(spriteMat);
    badgeSprite.scale.set(7.5, 3.6, 1); // <--- Escala amplia para que cubra perfectamente y la letra luzca grande
    badgeSprite.position.set(0, -1.7, 0.8); // Posición centrada debajo de la carpeta
    folderGroup.add(badgeSprite);

    folderGroup.userData = { unitId: unit.id, frontCover: frontCover };
    frontCover.userData = { unitId: unit.id, parentFolder: folderGroup };
    backCover.userData = { unitId: unit.id, parentFolder: folderGroup };
    shapeMesh.userData = { unitId: unit.id, parentFolder: folderGroup };

    clickableCardsMeshes.push(frontCover, backCover, shapeMesh);
    globalCardsGroup.add(folderGroup);
  });
}

export function build16NodesGraphForUnit(unitId) {
  unitDetailGroup.clear();
  clickableSessionMeshes.length = 0;
  nodesData.length = 0;

  const unit = CURRICULUM_DATA[unitId];
  if (!unit) return;

  const shapeGeom = createGeometryByShape(unit.shape);

  for (let i = 0; i < SCENE_CONFIG.totalNodes; i++) {
    const sessionId = i + 1;
    const sessionData = unit.sessions[sessionId];

    const material = new THREE.MeshStandardMaterial({
      color: unit.color,
      emissive: unit.color,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    });

    const mesh = new THREE.Mesh(shapeGeom, material);
    mesh.scale.set(0.6, 0.6, 0.6);

    const pos = GEOMETRIC_POSITIONS[i] || { x: 0, y: 0, z: 0 };
    mesh.position.set(pos.x, pos.y, pos.z);

    mesh.userData = {
      id: i,
      sessionId: sessionId,
      unitId: unitId,
      sessionData: sessionData,
      originalColor: unit.color,
    };

    nodesData.push(mesh);
    clickableSessionMeshes.push(mesh);

    const badgeNum = i < 9 ? `S0${i + 1}` : `S${i + 1}`;
    const spriteMaterial = new THREE.SpriteMaterial({
      map: createNodeBadgeTexture(badgeNum),
      transparent: true,
      depthTest: false,
    });

    const badgeSprite = new THREE.Sprite(spriteMaterial);
    badgeSprite.scale.set(2.2, 1.1, 1);
    badgeSprite.position.set(0, 0.75, 0);

    mesh.userData.badge = badgeSprite;
    mesh.add(badgeSprite);

    unitDetailGroup.add(mesh);
  }

  updateConnections(unit.color);
}

function updateConnections(unitColor) {
  if (linesMesh) unitDetailGroup.remove(linesMesh);

  const linePositions = [];
  GEOMETRIC_CONNECTIONS.forEach(([p1Index, p2Index]) => {
    const nodeA = nodesData[p1Index];
    const nodeB = nodesData[p2Index];
    if (nodeA && nodeB) {
      linePositions.push(
        nodeA.position.x,
        nodeA.position.y,
        nodeA.position.z,
        nodeB.position.x,
        nodeB.position.y,
        nodeB.position.z,
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(linePositions, 3),
  );

  const material = new THREE.LineDashedMaterial({
    color: new THREE.Color(unitColor || "#00f3ff"), // Convierte el hex string de PostgreSQL
    transparent: true,
    opacity: 0.45,
    dashSize: 0.3,
    gapSize: 0.15,
    scale: 1.0,
  });

  linesMesh = new THREE.LineSegments(geometry, material);
  linesMesh.computeLineDistances();
  unitDetailGroup.add(linesMesh);
}

function onGraphClick(event) {
  if (
    !SYSTEM_STATE.isAuthenticated ||
    event.target.closest("#access-screen") ||
    event.target.closest("#session-panel") ||
    event.target.closest("#back-hud-btn")
  ) {
    return;
  }

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  if (SYSTEM_STATE.viewMode === "GLOBAL") {
    const intersects = raycaster.intersectObjects(clickableCardsMeshes);
    if (intersects.length > 0) {
      const hitObj = intersects[0].object;
      const unitId =
        hitObj.userData.unitId ||
        (hitObj.userData.parentFolder &&
          hitObj.userData.parentFolder.userData.unitId);
      if (unitId) openUnitDetailView(unitId);
    }
  } else if (SYSTEM_STATE.viewMode === "UNIT_DETAIL") {
    const intersects = raycaster.intersectObjects(clickableSessionMeshes);
    if (intersects.length > 0) {
      focusOnGraphNode(intersects[0].object);
    }
  }
}

export function openUnitDetailView(unitId) {
  SYSTEM_STATE.viewMode = "UNIT_DETAIL";
  SYSTEM_STATE.currentUnitId = unitId;
  // --- OCULTAR TÍTULO GLOBAL Y MOSTRAR TÍTULO CENTRAL DE LA UNIDAD ---
  const globalTitle = document.getElementById("header-global-title");
  const unitTitleContainer = document.getElementById(
    "header-unit-title-container",
  );
  const unitTitleText = document.getElementById("header-unit-title-text");

  if (globalTitle) globalTitle.style.opacity = "0";
  if (unitTitleContainer) unitTitleContainer.style.opacity = "1";

  const currentUnit =
    UNITS_CONFIG.find((u) => u.id === unitId || u.id == unitId) ||
    UNITS_CONFIG[unitId - 1];
  if (currentUnit && unitTitleText) {
    const tag = currentUnit.tag || currentUnit.code || `UD-0${unitId}`;
    const nombre = (
      currentUnit.nombre ||
      currentUnit.title ||
      currentUnit.name ||
      ""
    ).toUpperCase();
    unitTitleText.textContent = `${tag}: ${nombre}`;
  }

  let selectedFolder = null;
  globalCardsGroup.children.forEach((group) => {
    if (group.userData && group.userData.unitId === unitId)
      selectedFolder = group;
  });

  if (!selectedFolder) return;

  // 1. Ocultar carpetas no seleccionadas y guardar su opacidad original
  globalCardsGroup.children.forEach((group) => {
    if (group !== selectedFolder) {
      gsap.to(group.position, {
        y: group.position.y - 18,
        duration: 0.5,
        ease: "power2.in",
      });
      group.traverse((child) => {
        if (child.material) {
          // Guardar opacidad por defecto antes de animar a 0
          if (child.userData.originalOpacity === undefined) {
            child.userData.originalOpacity = child.material.opacity;
          }
          gsap.to(child.material, { opacity: 0, duration: 0.4 });
        }
      });
    }
  });

  // 2. Abrir tapa frontal
  if (selectedFolder.userData.frontCover) {
    gsap.to(selectedFolder.userData.frontCover.rotation, {
      x: 0.85,
      duration: 0.6,
      ease: "power2.out",
    });
  }

  // 3. Zoom y desvanecimiento de la carpeta seleccionada
  gsap.to(selectedFolder.position, {
    x: 0,
    y: 0,
    z: 11,
    duration: 0.9,
    ease: "power3.inOut",
  });
  gsap.to(selectedFolder.rotation, {
    y: Math.PI * 2,
    duration: 1.0,
    ease: "power2.inOut",
  });
  gsap.to(selectedFolder.scale, {
    x: 2.8,
    y: 2.8,
    z: 2.8,
    duration: 0.9,
    ease: "power2.in",
  });

  selectedFolder.traverse((child) => {
    if (child.material) {
      if (child.userData.originalOpacity === undefined) {
        child.userData.originalOpacity = child.material.opacity;
      }
      gsap.to(child.material, { opacity: 0, duration: 0.6, delay: 0.3 });
    }
  });

  // 4. Generación y animación de entrada del grafo de 16 nodos
  build16NodesGraphForUnit(unitId);
  unitDetailGroup.position.set(0, 0, 0);
  unitDetailGroup.rotation.set(0, 0, 0);
  unitDetailGroup.scale.set(0.001, 0.001, 0.001);
  unitDetailGroup.visible = true;

  // Cambiar el zoom final de 1 a 2.2 o 2.5 en openUnitDetailView
  gsap.to(unitDetailGroup.scale, {
    x: 1.5,
    y: 1.5,
    z: 1.5,
    duration: 1.1,
    delay: 0.65,
    ease: "back.out(1.4)",
  });

  // 5. Interfaz HUD
  const btnBack = document.getElementById("back-hud-btn");
  if (btnBack) btnBack.style.display = "flex";

  const hudProgress = document.getElementById("hud-progress");
  if (hudProgress) {
    // Buscar los datos reales de la unidad en UNITS_CONFIG
    const currentUnit =
      UNITS_CONFIG.find((u) => u.id === unitId || u.id == unitId) ||
      UNITS_CONFIG[unitId - 1];

    if (currentUnit) {
      const tag = currentUnit.tag || currentUnit.code || `UD-0${unitId}`;
      const nombre = (
        currentUnit.nombre ||
        currentUnit.title ||
        currentUnit.name ||
        `UNIDAD ${unitId}`
      ).toUpperCase();

      hudProgress.textContent = `> EXPEDIENTE ${tag}: ${nombre} DESPLEGADO (16 NODOS)`;
    } else {
      hudProgress.textContent = `> EXPEDIENTE UNIDAD 0${unitId} DESPLEGADO (16 NODOS)`;
    }
  }
}

export function resetCameraView() {
  SYSTEM_STATE.isZoomed = false;
  SYSTEM_STATE.currentSession = null;

  if (activeSelectedNode) {
    gsap.to(activeSelectedNode.scale, {
      x: 0.45,
      y: 0.45,
      z: 0.45,
      duration: 0.5,
      ease: "power2.out",
    });
    nodesData.forEach((n) => {
      if (n.userData.badge) n.userData.badge.material.opacity = 1.0;
    });
    activeSelectedNode = null;
  }

  gsap.to(unitDetailGroup.position, {
    x: 0,
    y: 0,
    z: 0,
    duration: 0.9,
    ease: "power3.inOut",
  });
  gsap.to(unitDetailGroup.rotation, {
    x: 0,
    y: unitDetailGroup.rotation.y,
    z: 0,
    duration: 0.9,
    ease: "power3.inOut",
  });

  const panel = document.getElementById("session-panel");
  if (panel) panel.classList.remove("show", "active");
}

/**
 * Restablece la cámara 3D a la vista global de carpetas holográficas
 * e interactúa directamente con el objeto global window.
 */
export function returnToGlobalView() {
  if (SYSTEM_STATE.viewMode === "GLOBAL") return;

  // 1. Restablecer flags de estado
  SYSTEM_STATE.viewMode = "GLOBAL";
  SYSTEM_STATE.currentUnitId = null;
  SYSTEM_STATE.isZoomed = false;

  // --- RESTAURAR TÍTULO GLOBAL Y OCULTAR TÍTULO CENTRAL ---
  const globalTitle = document.getElementById("header-global-title");
  const unitTitleContainer = document.getElementById(
    "header-unit-title-container",
  );

  if (globalTitle) globalTitle.style.opacity = "1";
  if (unitTitleContainer) unitTitleContainer.style.opacity = "0";

  // 2. Colapsar y ocultar el grupo de nodos 3D de la unidad
  gsap.to(unitDetailGroup.scale, {
    x: 0.001,
    y: 0.001,
    z: 0.001,
    duration: 0.4,
    ease: "power2.in",
    onComplete: () => {
      unitDetailGroup.visible = false;
      unitDetailGroup.clear();
    },
  });

  // 3. Ocultar HUDs y botones de retorno
  const btnBack = document.getElementById("back-hud-btn");
  if (btnBack) btnBack.style.display = "none";

  const panel = document.getElementById("session-panel");
  if (panel) panel.classList.remove("show", "active");

  if (typeof hideDeliverablesPanel === "function") {
    hideDeliverablesPanel();
  }

  // 4. Restaurar cada carpeta a su posición, rotación, escala y opacidad original
  globalCardsGroup.children.forEach((group, index) => {
    const originalPos = CARDS_GRID_POSITIONS[index] || { x: 0, y: 0, z: 0 };

    // Posición, rotación y escala del grupo completo
    gsap.to(group.position, {
      x: originalPos.x,
      y: originalPos.y,
      z: originalPos.z,
      duration: 0.8,
      delay: index * 0.04,
      ease: "power3.out",
    });

    gsap.to(group.rotation, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.8,
      ease: "power2.out",
    });

    gsap.to(group.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.8,
      ease: "power2.out",
    });

    // Cerrar la tapa frontal
    if (group.userData && group.userData.frontCover) {
      gsap.to(group.userData.frontCover.rotation, {
        x: 0.22,
        duration: 0.5,
        ease: "power2.out",
      });
    }

    // Restaurar opacidades respetando la opacidad original guardada o fallback explícito
    group.traverse((child) => {
      if (child.material) {
        let targetOpacity = child.userData.originalOpacity;

        if (targetOpacity === undefined) {
          if (child.isSprite) {
            targetOpacity = 0.95;
          } else if (child.isPoints) {
            targetOpacity = 0.85;
          } else if (child.material.wireframe) {
            targetOpacity = 0.65;
          } else if (
            child.geometry &&
            child.geometry.type === "ExtrudeGeometry"
          ) {
            targetOpacity = 0.22;
          } else {
            targetOpacity = 0.85; // Geometría 3D central (Icosaedro, etc.)
          }
        }

        gsap.to(child.material, {
          opacity: targetOpacity,
          duration: 0.6,
        });
      }
    });
  });

  // 5. Actualizar el indicador del HUD
  const hudProgress = document.getElementById("hud-progress");
  if (hudProgress) {
    hudProgress.textContent = "> VISTA GLOBAL: SELECCIONE UNA UNIDAD DIDÁCTICA";
  }
}

// Exposición explícita en window para compatibilidad con eventos inline del DOM y listeners globales
window.returnToGlobalView = returnToGlobalView;
window.resetCameraView = returnToGlobalView;

/**
 * Manejador de clics del Raycaster sobre los nodos 3D
 */
export function handleNodeInteractions(intersects) {
  if (!intersects || intersects.length === 0) return;

  const hitObject = intersects[0].object;

  // 1. Clic sobre una Carpeta Holográfica (Unidad Didáctica)
  if (hitObject.userData && hitObject.userData.type === "unit_card") {
    const unitId =
      hitObject.userData.unitId ||
      (hitObject.userData.data && hitObject.userData.data.id);
    if (unitId && typeof openUnitDetailView === "function") {
      openUnitDetailView(unitId);
    }
    return;
  }

  // 2. Clic sobre un Nodo de Sesión (Grafo de 16 Nodos)
  if (hitObject.userData && hitObject.userData.type === "session_node") {
    // Extraer el id numérico o el objeto devuelto por el Raycaster
    const rawSession =
      hitObject.userData.sessionId ||
      hitObject.userData.id ||
      hitObject.userData.data;
    const sessionId =
      typeof rawSession === "object"
        ? rawSession.id || rawSession.sessionId
        : rawSession;

    SYSTEM_STATE.selectedNode = sessionId;
    SYSTEM_STATE.currentSession = sessionId;

    // Abrir panel lateral con la información enviada al rol de Estudiante
    if (typeof openDecodedPanel === "function") {
      openDecodedPanel(sessionId);
    } else if (typeof showDeliverablesPanel === "function") {
      showDeliverablesPanel(sessionId);
    }
  }
}

function focusOnGraphNode(node) {
  if (activeSelectedNode && activeSelectedNode !== node) {
    gsap.to(activeSelectedNode.scale, {
      x: 0.45,
      y: 0.45,
      z: 0.45,
      duration: 0.4,
      ease: "power2.out",
    });
    nodesData.forEach((n) => {
      if (n.userData.badge)
        n.userData.badge.material.opacity = n === node ? 1.0 : 0.25;
    });
  }

  activeSelectedNode = node;
  SYSTEM_STATE.isZoomed = true;
  SYSTEM_STATE.currentSession = node.userData.sessionId;

  gsap.to(node.scale, {
    x: 1.35,
    y: 1.35,
    z: 1.35,
    duration: 0.8,
    ease: "back.out(1.7)",
  });

  const pos = node.position;
  const targetRotationY = -Math.atan2(pos.x, pos.z);
  const distanceXZ = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
  const targetRotationX = Math.atan2(pos.y, distanceXZ);

  gsap.to(unitDetailGroup.rotation, {
    x: targetRotationX,
    y: targetRotationY,
    z: 0,
    duration: 1.0,
    ease: "power3.inOut",
  });

  const nodeRadius = pos.length();
  gsap.to(unitDetailGroup.position, {
    x: -3.5,
    y: 0,
    z: SCENE_CONFIG.initialPos.z - nodeRadius - 12.0,
    duration: 1.0,
    ease: "power3.inOut",
  });

  openDecodedPanel(node.userData.sessionId);
}

function setupBackButtonHUD() {
  let btn = document.getElementById("back-hud-btn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "back-hud-btn";
    btn.style.cssText = `
      position: fixed; top: 25px; left: 25px; z-index: 999; display: none;
      align-items: center; gap: 8px; background: rgba(4, 16, 36, 0.88);
      border: 1px solid #00f3ff; color: #00f3ff; padding: 10px 18px;
      border-radius: 6px; font-family: monospace; font-weight: bold; cursor: pointer;
      box-shadow: 0 0 15px rgba(0,243,255,0.3); transition: all 0.3s ease;
    `;
    btn.innerHTML = "◄ VOLVER A LAS UNIDADES";
    btn.addEventListener("click", returnToGlobalView);
    document.body.appendChild(btn);
  }
}

function animate() {
  requestAnimationFrame(animate);

  if (SYSTEM_STATE.viewMode === "GLOBAL") {
    globalCardsGroup.children.forEach((folderGroup) => {
      const shapeMesh = folderGroup.children[5];
      if (shapeMesh) {
        shapeMesh.rotation.y += 0.015;
        shapeMesh.rotation.x += 0.008;
      }
    });
  } else if (SYSTEM_STATE.viewMode === "UNIT_DETAIL") {
    if (!SYSTEM_STATE.isZoomed) {
      unitDetailGroup.rotation.y += 0.0012;
      unitDetailGroup.rotation.x += 0.0005;
    } else {
      const time = Date.now() * 0.0015;
      unitDetailGroup.position.y = Math.sin(time) * 0.3;
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function onWindowResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
// función para configurar el HUD del encabezado con título y botón de cerrar sesión
function setupHeaderHUD() {
  let header = document.getElementById("holo-program-header");
  if (!header) {
    header = document.createElement("div");
    header.id = "holo-program-header";
    header.style.cssText = `
      position: fixed; top: 20px; left: 30px; right: 30px; z-index: 998;
      display: flex; justify-content: space-between; align-items: center;
      pointer-events: none; font-family: monospace;
    `;
    header.innerHTML = `
      <!-- Título Izquierda (Vista Global) -->
      <div id="header-global-title" style="pointer-events: auto; transition: opacity 0.3s ease;">
        <span style="display: block; font-size: 11px; color: rgba(0, 243, 255, 0.7); letter-spacing: 2px; margin-bottom: 2px;">PROGRAMA DE ESTUDIOS</span>
        <h1 style="font-size: 18px; font-weight: bold; color: #ffffff; letter-spacing: 1px; margin: 0; text-shadow: 0 0 10px rgba(0,243,255,0.5);">DISEÑO Y PROGRAMACIÓN WEB</h1>
      </div>

      <!-- Título Dinámico Central (Vista de Detalle de Unidad) -->
      <div id="header-unit-title-container" style="position: absolute; left: 50%; transform: translateX(-50%); text-align: center; opacity: 0; pointer-events: none; transition: opacity 0.3s ease;">
        <span style="display: block; font-size: 10px; color: rgba(0, 243, 255, 0.7); letter-spacing: 2px;">UNIDAD DIDÁCTICA ACTIVA</span>
        <h2 id="header-unit-title-text" style="font-size: 16px; font-weight: bold; color: #00f3ff; margin: 0; text-shadow: 0 0 10px rgba(0,243,255,0.6);">---</h2>
      </div>

      <!-- Botón Cerrar Sesión -->
      <button id="logout-session-btn" style="
        pointer-events: auto; background: rgba(4, 16, 36, 0.88); border: 1px solid #ff5555;
        color: #ff5555; padding: 8px 16px; border-radius: 6px; font-family: monospace;
        font-weight: bold; font-size: 11px; cursor: pointer; box-shadow: 0 0 15px rgba(255,85,85,0.2);
        transition: all 0.3s ease; display: flex; align-items: center; gap: 6px;
      ">
        ⏻ CERRAR SESIÓN
      </button>
    `;
    document.body.appendChild(header);

    document
      .getElementById("logout-session-btn")
      .addEventListener("click", () => {
        if (confirm("¿Estás seguro de cerrar la sesión actual?")) {
          localStorage.clear();
          sessionStorage.clear();
          window.location.reload();
        }
      });
  }
}

```

---

### 📄 `src\main\webapp\js\ui.js`

```javascript
// ==========================================
// UI.JS - EFECTOS VISUALES Y TERMINAL
// ==========================================

import { UNITS_CONFIG, SYSTEM_STATE } from "./config.js";
import { uploadEntregableBackend, cancelarEntregableBackend } from "./api.js";

const activeDecodeIntervals = {};
let matrixInterval = null;

// Variables de estado interno para el modal de carga
let selectedFiles = [];
let activeTab = "files"; // "files" | "url"

export function appendLogLine(text) {
  const logsContainer = document.getElementById("terminal-logs");
  if (!logsContainer) return;
  const p = document.createElement("p");
  p.className = "log-line text-active";
  p.textContent = text;
  logsContainer.appendChild(p);
  logsContainer.scrollTop = logsContainer.scrollHeight;
}

export function initMatrixCanvas() {
  const canvas = document.getElementById("matrix-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const katakana =
    "アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブヅプ";
  const latin = "0123456789ABCDEF<>/#_";
  const alphabet = katakana + latin;

  const fontSize = 14;
  const columns = Math.floor(canvas.width / fontSize);
  const rainDrops = Array(columns).fill(1);

  function draw() {
    ctx.fillStyle = "rgba(4, 9, 20, 0.05)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#00f3ff";
    ctx.font = fontSize + "px monospace";

    for (let i = 0; i < rainDrops.length; i++) {
      const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      ctx.fillText(text, i * fontSize, rainDrops[i] * fontSize);

      if (rainDrops[i] * fontSize > canvas.height && Math.random() > 0.975) {
        rainDrops[i] = 0;
      }
      rainDrops[i]++;
    }
  }

  if (matrixInterval) clearInterval(matrixInterval);
  matrixInterval = setInterval(draw, 33);
}

export function initUIEventListeners() {
  // Escuchar la tecla ESCAPE de manera global
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" || event.code === "Escape") {
      closeUploadModal();
      if (typeof window.returnToGlobalView === "function") {
        window.returnToGlobalView();
      }
    }
  });

  // Escuchar clic en el botón físico del HUD si existe
  const backBtn = document.getElementById("back-hud-btn");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      if (typeof window.returnToGlobalView === "function") {
        window.returnToGlobalView();
      }
    });
  }

  // Inicializar eventos del modal de carga de entregables
  initUploadModalEvents();
}

export function hideDeliverablesPanel() {
  const panel = document.getElementById("session-panel");
  if (panel) {
    panel.classList.remove("show", "active");
  }
  Object.keys(activeDecodeIntervals).forEach((key) =>
    clearInterval(activeDecodeIntervals[key]),
  );
}

// Alias de compatibilidad
export const closeSessionPanel = hideDeliverablesPanel;
export function showDeliverablesPanel(sessionId) {
  openDecodedPanel(sessionId);
}

export function openDecodedPanel(sessionId) {
  const unitsList = UNITS_CONFIG || SYSTEM_STATE.units || [];

  const unit =
    unitsList.find(
      (u) =>
        u.id === SYSTEM_STATE.currentUnitId ||
        u.id == SYSTEM_STATE.currentUnitId,
    ) || unitsList[0];
  if (!unit) return;

  const sessions = unit.sessions || unit.sesiones || [];
  let data = null;

  if (Array.isArray(sessions)) {
    data = sessions.find(
      (s) =>
        s.id === sessionId || s.id == sessionId || s.sessionId === sessionId,
    );
  } else if (typeof sessions === "object") {
    data = sessions[sessionId];
  }

  if (!data) {
    const sIdPad = String(sessionId).padStart(2, "0");
    data = {
      id: sessionId,
      title: `SESIÓN ${sIdPad}: ${unit.nombre || unit.title}`,
      tag: `SESIÓN-${sIdPad}`,
      descripcion: `Contenido de la sesión ${sIdPad} correspondiente a ${unit.nombre}.`,
      deliverables: [
        `Guia_Practica_S${sIdPad}.pdf`,
        `Laboratorio_Evaluable_S${sIdPad}.zip`,
      ],
    };
  }

  const panel = document.getElementById("session-panel");
  if (!panel) return;

  if (panel.classList.contains("show")) {
    panel.classList.remove("show", "active");
    Object.keys(activeDecodeIntervals).forEach((key) =>
      clearInterval(activeDecodeIntervals[key]),
    );
    setTimeout(() => renderAndShowPanelContent(panel, data), 400);
  } else {
    renderAndShowPanelContent(panel, data);
  }
}

function renderAndShowPanelContent(panel, data) {
  const roleBadge = document.getElementById("panel-role-badge");
  if (roleBadge) {
    roleBadge.textContent = `// ROLE: ${SYSTEM_STATE.userRole || "ESTUDIANTE"} (EXTRACTION MODE)`;
  }

  const titleElem = document.getElementById("p-title");
  const tagElem = document.getElementById("p-tag");
  const descElem = document.getElementById("p-desc");
  const delivContainer = document.getElementById("deliverables-container");

  if (titleElem) titleElem.textContent = "";
  if (tagElem) tagElem.textContent = "";
  if (descElem) descElem.textContent = "";
  if (delivContainer) delivContainer.innerHTML = "";

  panel.classList.add("show", "active");

  runTextDecodeEffect(
    titleElem,
    data.title || data.nombre || data.titulo || "SESIÓN",
    "title",
  );
  runTextDecodeEffect(tagElem, data.tag || "DETALLE", "tag");
  runTypewriterEffect(descElem, data.desc || data.descripcion || "", "desc");

  if (delivContainer) {
    // Evaluar estado real proveniente de PostgreSQL
    const estadoReal = (
      data.estadoEntrega ||
      data.status ||
      data.estado ||
      "pendiente"
    ).toLowerCase();
    const isSubmitted =
      estadoReal === "entregado" || estadoReal === "completado";

    const statusColor = isSubmitted ? "#00ffaa" : "#ffaa00";
    const statusText = isSubmitted ? "ENTREGADO" : "PENDIENTE DE ENTREGA";

    const notaTexto =
      data.nota !== undefined && data.nota !== null
        ? `${data.nota} / 20`
        : "SIN CALIFICAR";
    const miArchivo = data.miArchivoUrl ? data.miArchivoUrl : null;

    let htmlContent = `
      <div style="border-top: 1px dashed rgba(0, 243, 255, 0.3); padding-top: 10px; margin-top: 10px;">
        <strong style="color:#00f3ff; display:block; margin-bottom:6px;">[ RECURSOS DE LA SESIÓN ]:</strong>
        <ul style="list-style: none; padding-left: 0; margin-top: 4px;" id="ul-deliverables"></ul>
      </div>

      <div style="background: rgba(4, 20, 40, 0.6); border: 1px solid rgba(0, 243, 255, 0.2); padding: 10px; border-radius: 4px; margin-top: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-size: 11px; color: #8a99ad;">ESTADO DE ENTREGA:</span>
          <span style="font-weight: bold; font-size: 11px; color: ${statusColor}; text-transform: uppercase;">[ ${statusText} ]</span>
        </div>

        ${
          miArchivo
            ? `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 11px; color: #8a99ad;">MI ARCHIVO:</span>
            <a href="${miArchivo}" target="_blank" style="font-size: 11px; color: #00ffaa; text-decoration: underline; text-overflow: ellipsis; overflow: hidden; max-width: 180px; white-space: nowrap;">
              🔗 Ver Adjunto / Enlace
            </a>
          </div>
        `
            : ""
        }

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-size: 11px; color: #8a99ad;">CALIFICACIÓN:</span>
          <span style="font-weight: bold; font-size: 12px; color: #00f3ff;">${notaTexto}</span>
        </div>

        <div style="margin-top: 10px; display: flex; gap: 8px;">
          ${
            isSubmitted
              ? `<button id="btn-cancel-assignment" style="flex: 1; background: rgba(255, 85, 85, 0.15); border: 1px solid #ff5555; color: #ff5555; padding: 6px; font-family: monospace; font-size: 10px; cursor: pointer; border-radius: 2px;">
                  > CANCELAR ENTREGA
                </button>`
              : `<button id="btn-upload-assignment" style="flex: 1; background: rgba(0, 243, 255, 0.1); border: 1px solid #00f3ff; color: #00f3ff; padding: 6px; font-family: monospace; font-size: 10px; cursor: pointer; border-radius: 2px;">
                  > SUBIR PRÁCTICA
                </button>`
          }
          <button id="btn-view-feedback" style="flex: 1; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.2); color: #fff; padding: 6px; font-family: monospace; font-size: 10px; cursor: pointer; border-radius: 2px;">
            > FEEDBACK
          </button>
        </div>
      </div>
    `;

    // 1. Primero inyectamos el HTML principal del panel (incluyendo el contenedor ul-deliverables vacío)
    // 1. Inyectamos el HTML principal del panel
    delivContainer.innerHTML = htmlContent;

    // 2. Buscamos el contenedor de materiales de la sesión
    const ul = document.getElementById("ul-deliverables");
    if (ul) {
      ul.innerHTML = ""; // Limpiamos elementos previos

      // Recorremos los entregables/bloques que contienen los materiales de Supabase
      const entregablesList = data.entregables || [];

      if (entregablesList.length === 0) {
        ul.innerHTML = `<li style="color: #888; font-size: 12px; font-family: monospace; padding: 6px;">No hay materiales registrados para esta sesión.</li>`;
      } else {
        entregablesList.forEach((entregable) => {
          const materiales = entregable.archivos || [];

          if (materiales.length === 0) {
            ul.innerHTML += `<li style="color: #ffaa00; font-size: 12px; font-family: monospace; padding: 6px;">⏳ Materiales de esta sesión en proceso de carga...</li>`;
            return;
          }

          materiales.forEach((material) => {
            const li = document.createElement("li");
            li.style.marginBottom = "8px";
            li.style.fontSize = "12px";

            // Leemos nombre, url y tipo que envía el backend
            const tituloMaterial = material.nombre || material.titulo || "Material";
            const urlMaterial = material.url || material.archivo_url || "#";
            const tipoMaterial = (material.tipo || "FILE").toUpperCase();

            li.innerHTML = `
              <div class="resource-action-box" style="
                color: #00ffaa; 
                cursor: pointer;
                display: flex; 
                align-items: center; 
                justify-content: space-between;
                background: rgba(0, 255, 170, 0.08); 
                padding: 8px 12px; 
                border: 1px solid rgba(0, 255, 170, 0.4); 
                border-radius: 4px; 
                font-family: monospace;
              ">
                <span style="display: flex; align-items: center; gap: 8px;">
                  <span>⤓</span> <strong>${tituloMaterial}</strong>
                </span>
                <span style="font-size: 10px; background: rgba(0, 243, 255, 0.2); color: #00f3ff; border: 1px solid #00f3ff; padding: 2px 6px; border-radius: 3px;">
                  [ ${tipoMaterial} ]
                </span>
              </div>
            `;

            li.querySelector(".resource-action-box").onclick = () => {
              if (urlMaterial && urlMaterial !== "#") {
                window.open(urlMaterial, "_blank");
              } else {
                alert("Este material no cuenta con una URL válida asignada.");
              }
            };

            ul.appendChild(li);
          });
        });
      }
    }

    function abrirVentanaRecurso(nombreRecurso, sessionData) {
      // Puedes definir una URL real del archivo o simular una ventana modal de visualización
      const archivoUrl = sessionData.fileUrl || `#`; // Ruta de tu backend o servidor Java para descargar el archivo

      // Opción A: Si deseas abrir una sub-ventana o modal flotante de previsualización
      const modalConfirmar = confirm(
        `¿Deseas descargar o visualizar el recurso:\n"${nombreRecurso}"?`,
      );

      if (modalConfirmar) {
        // Si tienes una ruta de descarga real en tu Servlet de Java, la abres:
        // window.open(`/tu-contexto-java/api/recursos/descargar?archivo=${encodeURIComponent(nombreRecurso)}`, '_blank');

        // Simulación de acción de descarga directa
        const dummyLink = document.createElement("a");
        dummyLink.href = archivoUrl !== "#" ? archivoUrl : "#";
        dummyLink.setAttribute("download", nombreRecurso);
        document.body.appendChild(dummyLink);

        if (archivoUrl === "#") {
          alert(`Generando enlace seguro de descarga para: ${nombreRecurso}`);
        }
      }
    }
    // Evento para SUBIR PRÁCTICA
    const btnUpload = document.getElementById("btn-upload-assignment");
    if (btnUpload) {
      btnUpload.addEventListener("click", () => {
        appendLogLine(
          `> INICIANDO MÓDULO DE CARGA EN SESIÓN ${data.id || SYSTEM_STATE.currentSession}`,
        );
        openUploadModalForSession(data.id || SYSTEM_STATE.currentSession);
      });
    }

    // Evento para CANCELAR ENTREGA
    const btnCancel = document.getElementById("btn-cancel-assignment");
    if (btnCancel) {
      btnCancel.addEventListener("click", async () => {
        if (
          confirm(
            "¿Estás seguro de cancelar la entrega? Los archivos subidos se eliminarán para permitir una nueva entrega.",
          )
        ) {
          try {
            btnCancel.disabled = true;
            btnCancel.textContent = "> ELIMINANDO...";

            const res = await cancelarEntregableBackend(
              data.id || SYSTEM_STATE.currentSession,
              SYSTEM_STATE.currentUnitId,
            );
            if (res && res.status === "success") {
              alert(
                "Entrega cancelada correctamente. Ahora puedes subir un nuevo entregable.",
              );
              // Actualizar modelo local
              data.estadoEntrega = "pendiente";
              data.status = "pendiente";
              data.estado = "pendiente";
              data.miArchivoUrl = null;
              openDecodedPanel(data.id || SYSTEM_STATE.currentSession);
            } else {
              alert(
                "Error al cancelar la entrega: " +
                  (res ? res.message : "Desconocido"),
              );
              btnCancel.disabled = false;
              btnCancel.textContent = "> CANCELAR ENTREGA";
            }
          } catch (err) {
            console.error(err);
            alert("Error de conexión al intentar cancelar.");
            btnCancel.disabled = false;
            btnCancel.textContent = "> CANCELAR ENTREGA";
          }
        }
      });
    }
  }
}

// ==========================================
// MÓDULO DE CONTROL DEL MODAL DE SUBIDA
// ==========================================

export function initUploadModalEvents() {
  const modal = document.getElementById("upload-modal");
  const btnClose = document.getElementById("btn-close-upload-modal");
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const btnConfirmUpload = document.getElementById("btn-confirm-upload");

  const tabFilesBtn = document.getElementById("tab-files-btn");
  const tabUrlBtn = document.getElementById("tab-url-btn");
  const sectionFiles = document.getElementById("upload-section-files");
  const sectionUrl = document.getElementById("upload-section-url");
  const urlInput = document.getElementById("input-entregable-url");

  if (!modal) return;

  // Botón X para cerrar modal
  if (btnClose) {
    btnClose.onclick = (e) => {
      e.stopPropagation();
      closeUploadModal();
    };
  }

  // Clic fuera del contenido (Backdrop) para cerrar modal
  modal.onclick = (e) => {
    if (e.target === modal) {
      closeUploadModal();
    }
  };

  // Pestañas ARCHIVOS / URL
  if (tabFilesBtn && tabUrlBtn) {
    tabFilesBtn.onclick = (e) => {
      e.stopPropagation();
      activeTab = "files";
      if (sectionFiles) sectionFiles.style.display = "block";
      if (sectionUrl) sectionUrl.style.display = "none";
      tabFilesBtn.classList.add("active");
      tabUrlBtn.classList.remove("active");
      validateConfirmButton();
    };

    tabUrlBtn.onclick = (e) => {
      e.stopPropagation();
      activeTab = "url";
      if (sectionFiles) sectionFiles.style.display = "none";
      if (sectionUrl) sectionUrl.style.display = "block";
      tabUrlBtn.classList.add("active");
      tabFilesBtn.classList.remove("active");
      validateConfirmButton();
    };
  }

  if (urlInput) {
    urlInput.oninput = () => validateConfirmButton();
  }

  // Clic y Selección Múltiple de Archivos
  if (dropZone && fileInput) {
    dropZone.onclick = (e) => {
      e.stopPropagation();
      fileInput.click();
    };

    fileInput.onchange = (e) => {
      if (e.target.files && e.target.files.length > 0) {
        addFiles(Array.from(e.target.files));
        fileInput.value = "";
      }
    };

    dropZone.ondragover = (e) => {
      e.preventDefault();
      dropZone.style.borderColor = "#00ffaa";
    };

    dropZone.ondragleave = (e) => {
      e.preventDefault();
      dropZone.style.borderColor = "rgba(0, 243, 255, 0.4)";
    };

    dropZone.ondrop = (e) => {
      e.preventDefault();
      dropZone.style.borderColor = "rgba(0, 243, 255, 0.4)";
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        addFiles(Array.from(e.dataTransfer.files));
      }
    };
  }

  // Confirmación de Subida
  if (btnConfirmUpload) {
    btnConfirmUpload.onclick = async (e) => {
      e.stopPropagation();
      const sessionId = SYSTEM_STATE.currentSession;
      const unitId = SYSTEM_STATE.currentUnitId;

      try {
        btnConfirmUpload.disabled = true;
        btnConfirmUpload.textContent = "> PROCESANDO SUBIDA...";

        let result;
        if (activeTab === "files") {
          result = await uploadEntregableBackend(
            sessionId,
            unitId,
            selectedFiles,
            null,
          );
        } else {
          const urlVal = urlInput ? urlInput.value.trim() : "";
          result = await uploadEntregableBackend(sessionId, unitId, [], urlVal);
        }

        if (result && result.status === "success") {
          alert("Entregable registrado correctamente en PostgreSQL.");
          closeUploadModal();

          // Refrescar vistas o reabrir el panel dinámicamente
          if (typeof window.cargarSesionesDesdeAPI === "function") {
            await window.cargarSesionesDesdeAPI();
          }
          openDecodedPanel(sessionId);
        } else {
          alert(`Error: ${result ? result.message : "Error desconocido."}`);
        }
      } catch (err) {
        console.error(err);
        alert("Error de conexión con el servidor Java.");
      } finally {
        btnConfirmUpload.disabled = false;
        btnConfirmUpload.textContent = "> SUBIR A POSTGRESQL";
      }
    };
  }
}

function addFiles(newFiles) {
  selectedFiles = [...selectedFiles, ...newFiles];
  renderFilesList();
  validateConfirmButton();
}

function renderFilesList() {
  const container = document.getElementById("file-preview-container");
  if (!container) return;

  container.innerHTML = "";
  selectedFiles.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "preview-item";
    item.style.cssText =
      "display: flex; justify-content: space-between; font-size: 11px; color: #00ffaa; margin-bottom: 4px; background: rgba(0, 255, 170, 0.05); padding: 4px 8px; border: 1px solid rgba(0, 255, 170, 0.2);";
    item.innerHTML = `
      <span>📄 ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)</span>
      <span class="remove-file-btn" data-index="${index}" style="color: #ff5555; cursor: pointer; margin-left: 10px;">[ELIMINAR]</span>
    `;
    container.appendChild(item);
  });

  container.querySelectorAll(".remove-file-btn").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.getAttribute("data-index"), 10);
      selectedFiles.splice(idx, 1);
      renderFilesList();
      validateConfirmButton();
    };
  });
}

function validateConfirmButton() {
  const btnConfirm = document.getElementById("btn-confirm-upload");
  const urlInput = document.getElementById("input-entregable-url");
  if (!btnConfirm) return;

  if (activeTab === "files") {
    btnConfirm.disabled = selectedFiles.length === 0;
  } else {
    btnConfirm.disabled = !urlInput || urlInput.value.trim() === "";
  }
}

export function openUploadModalForSession(sessionId) {
  const modal = document.getElementById("upload-modal");
  const infoText = document.getElementById("upload-session-info");

  if (infoText) {
    const sIdPad = String(sessionId).padStart(2, "0");
    const uIdPad = String(SYSTEM_STATE.currentUnitId || 1).padStart(2, "0");
    infoText.textContent = `UNIDAD: UD-${uIdPad} | SESIÓN: S-${sIdPad}`;
  }

  resetUploadModal();
  if (modal) {
    modal.style.display = "flex";
  }
}

export function closeUploadModal() {
  const modal = document.getElementById("upload-modal");
  if (modal) {
    modal.style.display = "none";
  }
  resetUploadModal();
}

function resetUploadModal() {
  selectedFiles = [];
  activeTab = "files";

  const fileInput = document.getElementById("file-input");
  if (fileInput) fileInput.value = "";

  const urlInput = document.getElementById("input-entregable-url");
  if (urlInput) urlInput.value = "";

  const container = document.getElementById("file-preview-container");
  if (container) container.innerHTML = "";

  const sectionFiles = document.getElementById("upload-section-files");
  const sectionUrl = document.getElementById("upload-section-url");
  const tabFilesBtn = document.getElementById("tab-files-btn");
  const tabUrlBtn = document.getElementById("tab-url-btn");

  if (sectionFiles) sectionFiles.style.display = "block";
  if (sectionUrl) sectionUrl.style.display = "none";
  if (tabFilesBtn) tabFilesBtn.classList.add("active");
  if (tabUrlBtn) tabUrlBtn.classList.remove("active");

  validateConfirmButton();
}

// ==========================================
// EFECTOS VISUALES DE TEXTO (DECODE & TYPEWRITER)
// ==========================================
function runTextDecodeEffect(element, finalText, key) {
  if (!element) return;
  if (activeDecodeIntervals[key]) clearInterval(activeDecodeIntervals[key]);

  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/#$_";
  let iterations = 0;

  activeDecodeIntervals[key] = setInterval(() => {
    element.textContent = finalText
      .split("")
      .map((char, index) => {
        if (index < iterations) return finalText[index];
        return chars[Math.floor(Math.random() * chars.length)];
      })
      .join("");

    if (iterations >= finalText.length) {
      clearInterval(activeDecodeIntervals[key]);
    }
    iterations += 1 / 2;
  }, 25);
}

function runTypewriterEffect(element, finalText, key) {
  if (!element) return;
  if (activeDecodeIntervals[key]) clearInterval(activeDecodeIntervals[key]);

  element.textContent = "";
  let index = 0;

  activeDecodeIntervals[key] = setInterval(() => {
    if (index < finalText.length) {
      element.textContent += finalText.charAt(index);
      index++;
    } else {
      clearInterval(activeDecodeIntervals[key]);
    }
  }, 15);
}

```

---

### 📄 `src\main\webapp\uploads\9b059d81-a44e-4c66-98b4-3c689a884039_auxiliar_notas.sql`

```sql
// Error al leer el archivo: 'utf-8' codec can't decode byte 0x84 in position 85: invalid start byte
```

---
