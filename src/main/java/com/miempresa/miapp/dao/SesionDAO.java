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