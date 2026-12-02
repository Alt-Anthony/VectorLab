# Proyecto : VectorLab

# Descripción de la aplicación web
Nuestra aplicación web será una plataforma educativa basada en inteligencia artificial que ayudará a estudiantes de secundaria a prepararse para el ingreso a la universidad mediante la resolución y explicación detallada del área de ciencias matemáticas(física, geometría, trigonometría, etc.) preuniversitaria.

El objetivo principal no será simplemente proporcionar respuestas correctas, sino enseñar al estudiante a comprender los conceptos físicos, interpretar los enunciados y aprender a resolver problemas por su cuenta.

| Equipo | Rol | Porcentaje |
| :--- | :--- | :---: |
| Anthony Moises Condori Choccata | Desarrolladores | 33% |
| Maria Quispe Sinticala  | Desarrolladores | 33% |
|Mark Hancco Vargas | Desarrolladores | 34% |
| | **Total** | **100%** |

| Entregables | URL |
| :--- | :--- |
| Despliegue |(https://vectorlab-rq6x.onrender.com/) |
| **Informes**[^1] | |
|Drive |(https://drive.google.com/drive/folders/1BrEoBdWFqoWk3aOLWGFIJcoq1tg-aXyH)|



# Tecnología utilizada[^2]

| Ítem | Tecnología |
| :--- | :--- |
| **Desarrollo** | GNU/Linux |
| | Git |
| | Github |
| | Vim |
| **Frontend** | HTML5 |
| | CSS3 |
| | JavaScript |
| **Backend** | NodeJS |
| | Express |
| | zod |
| **BD** | SQL |
| | Supabase |
| **Despliegue** | Docker |
| | Netlify |
| | Vercel |
| | Render |
| | Railway |


# Modelo de Datos (DIAGRAMA E-R)[^3]
![Modelo Utilizado](informes/E-R.jpg)

# Estructura del proyecto
```bash
VectorLab/
├── backend/                          # API REST y lógica del servidor (Node.js / Express)
│   ├── controllers/                  # Controladores y lógica de negocio
│   │   ├── adminController.js        # Administración de estudiantes
│   │   ├── authController.js         # Autenticación y registro de usuarios
│   │   ├── cursoController.js        # Gestión de cursos, temas y preguntas
│   │   ├── estudianteController.js   # Operaciones e intentos del estudiante
│   │   └── panelController.js        # Estadísticas y métricas del panel
│   ├── data/                         # Capa de acceso a datos y consultas SQL
│   │   ├── conversaciones.js         # Persistencia del historial de chat con IA
│   │   ├── cursos.js                 # Consultas de cursos, temas y ejercicios
│   │   ├── panelEstudiante.js        # Consultas de progreso y rendimiento
│   │   └── users.js                  # Consultas de usuarios y roles
│   ├── ia/                           # Módulo de Inteligencia Artificial (Tutor)
│   │   ├── gemini.js                 # Integración con la API de Gemini
│   │   ├── instrucciones.js          # Prompts y reglas pedagógicas del tutor
│   │   └── tutor.js                  # Orquestador de respuestas y contexto
│   ├── middlewares/                  # Interceptores de seguridad
│   │   └── authMiddleware.js         # Verificación de sesión y permisos por rol
│   ├── routes/                       # Enrutadores Express.js
│   │   ├── auth.js                   # Rutas públicas de autenticación (/api/auth)
│   │   ├── cursos.js                 # Rutas de cursos y resolución (/api/cursos)
│   │   ├── estudiantes.js            # Rutas de administración (/api/estudiantes)
│   │   ├── ia.js                     # Rutas del tutor virtual (/api/ia)
│   │   ├── panelEstudiante.js        # Rutas del dashboard (/api/panel)
│   │   └── perfil.js                 # Rutas protegidas de perfil (/api/perfil)
│   ├── test/                         # Pruebas automatizadas y casos de validación
│   │   ├── figuras/                  # Datos JSON de prueba para figuras
│   │   │   └── angulos.json
│   │   ├── ayuda.js                  # Utilidades auxiliares para tests
│   │   ├── circuitos.test.js         # Pruebas del simulador de circuitos
│   │   ├── dibujo-geometria.test.js  # Pruebas de renderizado geométrico
│   │   ├── geometria.test.js         # Pruebas del motor de geometría
│   │   ├── ia.test.js                # Pruebas de integración del tutor IA
│   │   ├── laboratorio.test.js       # Pruebas del motor de física y laboratorio
│   │   └── plantillas-geometria.test.js
│   ├── db.js                         # Configuración y pool de conexión a PostgreSQL
│   ├── server.js                     # Punto de entrada principal del servidor
│   └── package.json                  # Dependencias y scripts de Node.js
├── bd/                               # Scripts SQL de base de datos
│   ├── 01_estudiantes.sql            # Esquema de usuarios y roles
│   ├── 02_cursos_y_preguntas.sql     # Tablas de cursos, temas y banco de preguntas
│   ├── 03_preguntas_datos.sql        # Poblado inicial de ejercicios y enunciados
│   ├── 06_intentos.sql               # Registro de respuestas e intentos
│   └── 07_conversaciones_ia.sql      # Tablas para sesiones y mensajes del tutor IA
├── frontend/                         # Cliente Web (HTML, CSS, Vanilla JS)
│   ├── priv/                         # Vistas y módulos protegidos por sesión
│   │   ├── datos/                    # Configuraciones y escenas predefinidas
│   │   │   └── demo-varilla.json
│   │   ├── img/
│   │   │   └── preguntas/            # Ilustraciones gráficas de los ejercicios (*.png)
│   │   ├── js/
│   │   │   ├── geometria/            # Motor interactivo de geometría y trigonometría
│   │   │   │   ├── capa-geometria.js
│   │   │   │   ├── dibujo-geometria.js
│   │   │   │   ├── motor-geometria.js
│   │   │   │   └── plantillas-geometria.js
│   │   │   ├── laboratorio/          # Simulador interactivo de física y circuitos
│   │   │   │   ├── cargar-figura.js
│   │   │   │   ├── cargas.js
│   │   │   │   ├── circuitos.js
│   │   │   │   ├── cota.js
│   │   │   │   ├── dibujo-circuitos.js
│   │   │   │   ├── dibujo-piezas.js
│   │   │   │   ├── editor-lienzo.js
│   │   │   │   ├── efectos-simulacion.js
│   │   │   │   ├── engranajes.js
│   │   │   │   ├── mecanismos.js
│   │   │   │   ├── motor-fisica.js
│   │   │   │   ├── proyectiles.js
│   │   │   │   └── solucion-pasos.js
│   │   │   ├── api.js                # Cliente HTTP centralizado (fetch)
│   │   │   ├── curso.js              # Vista detallada de un curso y sus temas
│   │   │   ├── cursos.js             # Catálogo general de cursos
│   │   │   ├── estudiantes.js        # Gestión administrativa de alumnos
│   │   │   ├── inicio.js             # Lógica de pantalla principal privada
│   │   │   ├── logout.js             # Cierre de sesión
│   │   │   ├── menu-usuario.js       # Navegación y menú lateral/superior
│   │   │   ├── panelEstudiante.js    # Gráficos y estadísticas del estudiante
│   │   │   ├── perfil.js             # Edición de datos del perfil
│   │   │   ├── resolver.js           # Interfaz de resolución y chat con tutor IA
│   │   │   └── tema.js               # Visualización de teoría y lista de ejercicios
│   │   └── pages/                    # Vistas HTML autenticadas
│   │       ├── curso.html
│   │       ├── dashboard.html
│   │       ├── estudiantes.html
│   │       ├── laboratorio.html
│   │       ├── perfil.html
│   │       ├── resolver.html
│   │       └── tema.html
│   └── pub/                          # Recursos y vistas de acceso público
│       ├── css/                      # Hojas de estilo modulares
│       │   ├── chat.css
│       │   ├── comun.css
│       │   ├── geometria.css
│       │   ├── laboratorio.css
│       │   ├── portada.css
│       │   └── tema.css
│       ├── img/                      # Recursos gráficos públicos, logos y portadas
│       ├── js/
│       │   ├── apariencia.js         # Control de tema visual (claro/oscuro)
│       │   └── auth.js               # Lógica cliente para login y registro
│       └── pages/                    # Páginas públicas de entrada
│           ├── index.html
│           ├── login.html
│           └── registro.html
├── informes/                         # Diagramas y documentación visual del proyecto
│   ├── diagram.png
│   └── image.png
├── .gitignore
└── README.md
```

# Referencias
- https://askubuntu.com/
- https://git-scm.com/
- https://github.com/
- https://www.vim.org/
- https://neovim.io/
- https://html.spec.whatwg.org/multipage/
- https://www.w3.org/TR/2001/WD-css3-roadmap-20010523/
- https://javascript.info/
- https://supabase.com/
- https://www.docker.com/
- https://www.netlify.com/
- https://vercel.com/
- https://render.com/
- https://railway.com/

[^1]: Los informes deben estar en el repositorio del grupo en un subdirectorio llamado 'informes'.
[^2]: Se debe utilizar tecnología para frontend: HTML5, CSS3, JS nativo, flexbox, Bootstrap y para backend: NodeJS + express.
[^3]: La base de datos debe estar en la nomenclatura y estándares explicados en clase, se puede usar, MySQL, PostgreSQL o Supabase.
