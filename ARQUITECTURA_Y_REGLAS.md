# Arquitectura Gratuita, Matriz de Puntajes y Tabla de Lavado — Casa Ritter

> **Proyecto:** Web App Colaborativa "Organización de Casa" (Familia Ritter-Lizondo)  
> **Pilar Antigravity:** `13 🏠 Organización de Casa`  
> **Frontend Público:** `https://hritterh.github.io/casa-ritter/` (GitHub Pages · Cuenta `HRitterH`)  
> **Google Sheet Oficial:** `Casa Ritter - Base de Datos Hogar (Pilar 13)` *(privada en Google Drive de la familia)*  
> **Costo Mensual:** `$0 CLP / mes` (100% gratuito y permanente)

---

## 1. Decisión de Arquitectura de Datos Compartidos (Fase A)

### Comparativa Técnica

| Criterio | **Google Sheets + Apps Script API (ELEGIDA)** | Supabase (Plan Gratis) | Firebase Firestore (Spark) |
| :--- | :--- | :--- | :--- |
| **Costo permanente** | **$0 para siempre** | $0 (se pausa tras 7 días inactivo) | $0 (cuotas diarias) |
| **Riesgo de pausa automática** | **Cero** | Alto (requiere reactivación manual) | Bajo |
| **Propiedad y control familiar** | **100% en Google Drive de Helmut** | Consola externa | Consola Google Cloud |
| **Edición / respaldo visual** | Directo en planilla (Excel/Sheets) | Panel SQL | Consola NoSQL |
| **Complejidad de despliegue** | 3 pasos (60 segundos, sin tarjeta) | Cuenta + proyecto + políticas RLS | Cuenta + proyecto + reglas |
| **Compatibilidad GitHub Pages** | Total (JSON `GET`/`POST` sin servidor) | Total | Total |

### Arquitectura Dual (Offline-First + Tiempo Real)
1. **Frontend Estático (GitHub Pages):** HTML5 + CSS3 (Bento Grid mobile-first) + JS Vanilla modular + Chart.js. Carga en < 1 segundo en cualquier celular sin instalar nada (compatible con *"Agregar a pantalla de inicio"*).
2. **Backend Gratuito (Google Sheets + Apps Script Web App):** Archivo `backend/Code.gs` desplegado como Web App (`Acceso: Cualquier persona` con token familiar opcional). Almacena el estado maestro sincronizado y mantiene un registro histórico limpio en pestañas separadas (`Estado_JSON`, `Usuarios`, `Registro_Tareas`, `Compras_Extras`, `Historial_Semanal`).
3. **Modo Dual Inmediato + Enlace Mágico:**
   - Funciona de inmediato en modo local (`localStorage`) si aún no se pega la URL de Apps Script.
   - Al guardar la URL de Apps Script en **Admin → Sincronización**, la app sincroniza cada cambio al instante y refresca cada 20 segundos.
   - Con el botón **"Copiar Enlace Mágico Familiar"** (`?api=<URL_CODIFICADA>`), Helmut envía el link por WhatsApp y el teléfono de cada integrante se conecta automáticamente en el primer toque.

---

## 2. Estructura de Puntajes y Gamificación

Cada tarea entrega puntos equilibrados según esfuerzo, frecuencia y carga invisible del hogar (incluyendo cocina diaria y Taller Cocina 20 m² de Dulcería Caroliz).

| Nivel | Puntaje | Tareas Asociadas (Reglas 1–20) |
| :--- | :---: | :--- |
| **Nivel 1 · Hábito Rápido** | **+5 pts** | Control remoto TV en mesa de centro (#11), cierre de ventanas al atardecer (#12), orden diario de habitación propia (#8). |
| **Nivel 2 · Rutina Diaria** | **+15 pts** | Poner la mesa (#2a), retirar y ordenar la mesa (#2b), revisión/orden Living al cierre (#10), comida y agua Matte & Kal-El (#13), sacar basura (#7), lavado de ropa en tu día fijo (#19). |
| **Nivel 3 · Aseo Profundo / Mascotas** | **+25 pts** | Aseo piso casa cada 2 días (#5), aseo Baño de Pasillo semanal (#9), limpieza patio desechos perros (#15), areneros CATIO día por medio (#17), gestión/compras supermercado o Vega (#4). |
| **Nivel 4 · Alto Esfuerzo / Especial** | **+30 pts** | Preparación comidas del hogar (#3 · Carolina), reconocimiento jornada Taller Cocina 20 m² Dulcería Caroliz (#14 · Carolina), limpieza de veredas/maleza semanal (#16 · Helmut), atención inmediata incidente de orina de gatos (#18 · Carolina). |

### Bonificaciones y Medallas Amistosas
- **Relevo de Turno (`+15 pts` extra):** Cuando alguien cubre comida/agua de perros, basura o patio mientras **Helmut está en Turno**.
- **Racha 3 días al 100% (`+10 pts`):** Constancia diaria.
- **Semana Estrella ≥ 90% (`+25 pts`):** Cumplimiento semanal sobresaliente.
- **Medallas:** 🏆 *Líder Semanal*, 🔥 *Racha Imparable*, 🐾 *Guardián de Matte & Kal-El*, 🐱 *Heroína del Catio*, 🧁 *Chef & Taller Pro*, ✨ *Casa Brillante*, 🤝 *Relevo Estrella*.

---

## 3. Tabla Oficial de Días de Lavado (Regla #19)

Cada integrante lava su propia ropa en su día fijo semanal (editable en cualquier momento desde **Panel Admin**):

| Día | Responsable Base | Regla Especial / Transición |
| :--- | :--- | :--- |
| **Lunes** | **Carolina** | Ropa personal / laboral |
| **Martes** | **Josefa** | Ropa personal / universidad |
| **Miércoles** | **Namon** | Horario flexible en verano (Ene–Mar) |
| **Jueves** | **Maximiliano (Maxi)** | Horario flexible en verano (Ene–Mar) |
| **Viernes** | **Helmut** | Si está en modo *"Helmut en Turno"*, queda libre como comodín |
| **Sábado** | **Mabel** *(desde 1.ª sem. marzo)* | Antes de marzo funciona como día libre/comodín |
| **Domingo** | **Libre / Comodín** | Ropa de casa (sábanas, toallas), cortinas o emergencias de gatos |

---

## 4. Activación de Sincronización en 3 Pasos (60 segundos)

1. Abre la planilla **Casa Ritter - Base de Datos Hogar (Pilar 13)** en Google Sheets.
2. Ve a **Extensiones → Apps Script**, borra el código de ejemplo, pega el contenido completo de `backend/Code.gs` y guarda (`Ctrl+S`).
3. Haz clic en **Implementar → Nueva implementación → Tipo: Aplicación web**:
   - **Ejecutar como:** `Yo (tu cuenta Google)`
   - **Quién tiene acceso:** `Cualquier persona`
   - Copia la **URL de la aplicación web** (`https://script.google.com/macros/s/.../exec`), pégala en **Admin → Sincronización Google Sheets** dentro de la app y pulsa **Copiar Enlace Mágico Familiar**.
