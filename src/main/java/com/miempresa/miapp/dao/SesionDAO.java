package com.miempresa.miapp.dao;

import com.miempresa.miapp.model.SesionDTO;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class SesionDAO {

    // Método para obtener una sesión específica con sus archivos reales desde Supabase
    public SesionDTO obtenerSesionConMateriales(int sesionId, Connection conexion) {
        SesionDTO sesion = null;
        List<SesionDTO.ArchivoDTO> listaArchivos = new ArrayList<>();

        // 1. Consultar los materiales asociados a esta sesión en tu tabla de Supabase
        String sql = "SELECT titulo, tipo, archivo_url FROM material_sesion WHERE sesion_id = ?";

        try (PreparedStatement pstmt = conexion.prepareStatement(sql)) {
            pstmt.setInt(1, sesionId);
            try (ResultSet rs = pstmt.executeQuery()) {
                while (rs.next()) {
                    String titulo = rs.getString("titulo");
                    String tipo = rs.getString("tipo");
                    String url = rs.getString("archivo_url");

                    // Creamos el DTO del archivo con los datos reales de Supabase
                    listaArchivos.add(new SesionDTO.ArchivoDTO(titulo, url, tipo));
                }
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }

        // 2. Construimos la lista de entregables que espera el SesionDTO
        List<SesionDTO.EntregableDTO> listaEntregables = new ArrayList<>();
        if (!listaArchivos.isEmpty()) {
            // Agrupamos los archivos en un entregable dinámico
            listaEntregables.add(new SesionDTO.EntregableDTO("entregable-1", "Recursos de la Sesión", listaArchivos));
        }

        // 3. Definimos posición 3D por defecto (puedes ajustarla según tu lógica)
        SesionDTO.Posicion3D pos3D = new SesionDTO.Posicion3D(0.0, 0.0, 0.0);

        // 4. Instanciamos el SesionDTO con los datos dinámicos
        sesion = new SesionDTO(
            sesionId, 
            "S" + sesionId, 
            "SESIÓN " + sesionId, 
            "SESIÓN-" + sesionId, 
            "Contenido dinámico sincronizado desde Supabase.", 
            pos3D, 
            listaEntregables
        );

        return sesion;
    }
}