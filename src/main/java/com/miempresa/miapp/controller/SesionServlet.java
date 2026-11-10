package com.miempresa.miapp.controller;

import com.google.gson.Gson;
import com.miempresa.miapp.config.DBConnection;
import com.miempresa.miapp.dao.SesionDAO;
import com.miempresa.miapp.model.SesionDTO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.Connection;

@WebServlet("/api/sesion")
public class SesionServlet extends HttpServlet {
    
    private SesionDAO sesionDAO = new SesionDAO();

    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        
        String idParam = request.getParameter("id");
        int sesionId = idParam != null ? Integer.parseInt(idParam) : 1;

        // Aquí debes usar tu clase o método de conexión existente hacia PostgreSQL/Supabase
        try (Connection conexion = DBConnection.getConnection()) { 
            
            SesionDTO sesion = sesionDAO.obtenerSesionConMateriales(sesionId, conexion);

            Gson gson = new Gson();
            String jsonResponse = gson.toJson(sesion);
            
            response.getWriter().write(jsonResponse);
            
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
        }
    }
}