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