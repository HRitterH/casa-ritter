# Casa Ritter — Organización del Hogar (Familia Ritter-Lizondo)

Web App colaborativa mobile-first, bilingüe (**ES / EN**) y gamificada para la organización de turnos, convivencia, mascotas y compras del hogar Ritter-Lizondo.

- **Web App en vivo (GitHub Pages):** `https://hritterh.github.io/casa-ritter/`
- **Documentación de Arquitectura, Puntajes y Lavado:** [ARQUITECTURA_Y_REGLAS.md](./ARQUITECTURA_Y_REGLAS.md)
- **Guía Rápida Bilingüe (ES / EN):** [GUIA_RAPIDA_FAMILIA.md](./GUIA_RAPIDA_FAMILIA.md)
- **Backend Gratuito Google Sheets:** [backend/Code.gs](./backend/Code.gs)

## Características Principales
- **6 perfiles con PIN** (Helmut Super-Admin, Carolina y Josefa Admins; Namon, Maxi y Mabel activable desde marzo).
- **Las 20 reglas operativas del hogar** integradas en un motor determinístico de rotaciones (mesa poner/retirar, piso cada 2 días, Baño de Pasillo exclusivo Josefa/Maxi/+Mabel, areneros CATIO día por medio estricto Josefa↔Carolina, días fijos de lavadora, control remoto TV, cierre de ventanas al atardecer, Taller Cocina 20 m² Dulcería Caroliz y alertas rápidas de incidentes de gatos).
- **Modo "Helmut en Turno":** delegación automática de comida/agua de Matte y Kal-El, basura y patio perros con bono de relevo (`+15 pts`).
- **Gamificación y Gráficos:** podio semanal, rachas, medallas, puntos semanales y gráficos interactivos de cumplimiento semanal vs. mensual y tendencia de 7 días.
- **Reporte Semanal por WhatsApp (1 clic · Gratis):** mensajes personalizados ES/EN vía `wa.me` + prompt listo para automatizar los domingos con `/schedule`.
- **Sincronización Gratuita Permanente:** Google Sheets + Google Apps Script API (`$0/mes`) con modo local offline-first y Enlace Mágico Familiar (`?api=...`).
