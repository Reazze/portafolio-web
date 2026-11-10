import os

def generate_full_readme():
    project_root = os.getcwd()
    readme_path = os.path.join(project_root, "README.md")

    # Extensiones de archivos a incluir en la documentación (Backend + Frontend + Config)
    valid_extensions = (
        ".java", ".sql", ".properties", ".yml", ".yaml",  # Backend & DB
        ".js", ".jsx", ".ts", ".tsx", ".html", ".css",    # Frontend
        ".json"                                           # Configuración
    )

    # Carpetas que queremos ignorar (para no saturar con librerías compiladas)
    ignore_dirs = {
        "node_modules", "target", ".git", ".idea", ".vscode", 
        "build", "dist", ".next", "out"
    }

    content = []
    content.append("# 🚀 Documentación Completa del Código - Portafolio Web (Full-Stack)\n")
    content.append("Este documento fue generado automáticamente y contiene la arquitectura y el código completo de la aplicación, abarcando tanto el **Backend en Java** como el **Frontend** y archivos de configuración del proyecto.\n")
    content.append("---\n")
    content.append("## 📂 Archivos Fuente del Proyecto\n")

    file_count = 0

    # Recorrer de forma recursiva todas las carpetas desde la raíz del proyecto
    for root, dirs, files in os.walk(project_root):
        # Excluir carpetas pesadas/inútiles
        dirs[:] = [d for d in dirs if d not in ignore_dirs]

        for file in files:
            if file.endswith(valid_extensions) and file != "package-lock.json":
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, project_root)

                # Mapeo de sintaxis para los bloques de código en Markdown
                ext = os.path.splitext(file)[1].lower()
                lang_map = {
                    ".java": "java",
                    ".sql": "sql",
                    ".properties": "yaml",
                    ".yml": "yaml",
                    ".yaml": "yaml",
                    ".js": "javascript",
                    ".jsx": "jsx",
                    ".ts": "typescript",
                    ".tsx": "tsx",
                    ".html": "html",
                    ".css": "css",
                    ".json": "json"
                }
                lang = lang_map.get(ext, "")

                content.append(f"### 📄 `{rel_path}`\n")
                content.append(f"```{lang}")

                try:
                    with open(full_path, "r", encoding="utf-8") as f:
                        code_content = f.read()
                        content.append(code_content)
                except Exception as e:
                    content.append(f"// Error al leer el archivo: {str(e)}")

                content.append("```\n")
                content.append("---\n")
                file_count += 1

    with open(readme_path, "w", encoding="utf-8") as readme_file:
        readme_file.write("\n".join(content))

    print(f"¡Listo! Se escanearon {file_count} archivos (Backend y Frontend) y se generó el README.md en la raíz.")

if __name__ == "__main__":
    generate_full_readme()