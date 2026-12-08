package com.miempresa.miapp.config;

import io.github.cdimascio.dotenv.Dotenv;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DBConnection {

    private static final String URL;
    private static final String USER;
    private static final String PASSWORD;

    static {
        Dotenv dotenv = Dotenv.configure()
                .ignoreIfMissing()
                .load();

        URL = resolveConfig("DB_URL", dotenv);
        USER = resolveConfig("DB_USER", dotenv);
        PASSWORD = resolveConfig("DB_PASSWORD", dotenv);

        try {
            Class.forName("org.postgresql.Driver");
            System.out.println("Driver de PostgreSQL cargado correctamente.");
        } catch (ClassNotFoundException e) {
            System.err.println("ERROR CRITICO: No se encontró el Driver de PostgreSQL: " + e.getMessage());
        }
    }

    private static String resolveConfig(String key, Dotenv dotenv) {
        String envValue = System.getenv(key);
        if (envValue != null && !envValue.isBlank()) {
            return envValue.trim();
        }
        String dotEnvValue = dotenv.get(key);
        return (dotEnvValue != null) ? dotEnvValue.trim() : null;
    }

    public static Connection getConnection() throws SQLException {
        if (URL == null || URL.isBlank() || USER == null || USER.isBlank() || PASSWORD == null) {
            throw new SQLException("Faltan variables de configuración de base de datos (DB_URL, DB_USER, DB_PASSWORD).");
        }
        try {
            System.out.println("Intentando conectar a Supabase...");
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