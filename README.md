# 🍅 Cofu.io — Plataforma Minimalista de Productividad & Deep Work Gamificado

> **Cofu.io** es una plataforma web minimalista diseñada para erradicar la procrastinación, forjar hábitos inquebrantables y elevar la concentración profunda (*deep work*) mediante la convergencia de metodologías científicas de gestión del tiempo y dinámicas inmersivas de videojuegos de rol (RPG) éticos.

![Cofu.io UI Mockup](./mockups/01_concentracion.jpg)

---

## 📌 1. Filosofía de Diseño Minimalista

A diferencia de las aplicaciones tradicionales saturadas de menús complejos o formularios que generan fatiga de decisión, **Cofu.io** se rige por una arquitectura limpia de **cero fricción**:

1. **Alta Relación Señal/Ruido:** Interfaz despejada, tipografía legible (estilo Geist / JetBrains Mono para temporizadores), modo Zen/Oscuro por defecto y paleta de acentos armónicos.
2. **Regla de los 3 Clics:** Cualquier acción crítica (iniciar un bloque de foco, tachar una tarea prioritaria o revisar el hábito de hoy) toma máximo 2 clics.
3. **Gamificación Intrínseca y Ética:** El esfuerzo individual aporta a una prueba de trabajo real. El progreso y los guardianes de mérito **no se compran con dinero real**; se forjan únicamente con minutos verificados de concentración.

```mermaid
flowchart TD
    subgraph Core["🏛️ Los 7 Pilares de Cofu.io"]
        P1["🎯 1. Concentración\n(Pomodoro, 5 Minutos, Cómete la Rana)"]
        P2["📋 2. Organizador\n(Tareas, Hábitos, Objetivos, Planificación)"]
        P3["👥 3. Comunidad\n(Raid Jefe Semanal, Rankings, Reconocimientos, Temporadas)"]
        P4["📊 4. Progreso\n(Estadísticas, Historial, Evolución & Heatmaps)"]
        P5["🛡️ 5. Perfil\n(Mis Datos, Guardianes RPG, Insignias, Logros)"]
        P6["🪙 6. Tienda\n(Pro Coins, Cronómetros, Audio Zen, Recompensas)"]
        P7["⚙️ 7. Ajustes\n(Preferencias, Tiempos, Notificaciones, Configuración)"]
    end

    P1 <--> P2
    P1 --> P4
    P1 --> P3
    P1 --> P6
    P4 --> P5
    P7 -.-> Core
```

---

## 🏛️ 2. Especificación Detallada de los 7 Pilares

---

### 🎯 PILAR 1: Concentración
*El núcleo operativo de Cofu.io. Diseñado para ingresar al estado de flujo (*flow state*) en segundos libre de dispersión.*

![Pilar 1 - Concentración](./mockups/01_concentracion.jpg)

#### A. Metodologías Científicas Integradas
| Metodología | Fundamento & Aplicación | Bonificación en la Plataforma |
| :--- | :--- | :--- |
| **🍅 Pomodoro Clásico & Extendido** | Francesco Cirillo: Intervalos de 25, 45 o 60 min de trabajo profundo seguidos de pausas activas breves. | Generación estándar de **Tomates** de enfoque y **Pro Coins** según duración efectiva. |
| **⚡ Regla de los 5 Minutos** | David Allen: Barrera cero contra la inercia mental. Cuenta atrás de 5 min: «*Solo 5 minutos; si al sonar quieres parar eres libre; si entraste en flujo, continúa a un Pomodoro completo*». | Destraba la fricción inicial; al continuar la sesión computa para la racha y monedas normalmente. |
| **🐸 Cómete la Rana (*Eat That Frog*)** | Brian Tracy: Designar la tarea más intimidante o postergada como la prioridad absoluta antes de iniciar el bloque. | **Golpe Crítico Garantizado** contra el Jefe Comunitario ($\ge 300$ DMG) y **+50% de Pro Coins** al completarla. |

#### B. Dinámicas de Sesión y Reglas de Disciplina
- **Asignación Matemática de Tomates y Monedas:**
  - `< 25 minutos`: 0 tomates, no suma racha, 2 Pro Coins fijas (recompensa de consuelo).
  - `25 a 44 minutos`: 1 tomate, suma/mantiene racha diaria, monedas base según guardián.
  - `45 a 69 minutos`: 2 tomates, suma/mantiene racha, monedas $\times 2$.
  - `≥ 70 minutos`: $\lfloor(\text{minutos} + 5) / 25\rfloor$ tomates, racha garantizada.
- **Pausa de Emergencia Estricta:** Tolerancia máxima de **2 minutos**. Si no se reanuda antes de agotar el plazo, la sesión finaliza automáticamente por abandono.
- **Penalización por Abandono:** Interrumpir deliberadamente o exceder la pausa descuenta monedas de penalización (`coins_penalized`), pierde los tomates de la sesión y no suma para la racha diaria.
- **Audio Zen Integrado:** Generador de sonido continuo (Lluvia nórdica, Teclado ASMR, Ruido blanco, Chimenea, Templo Zen) sin necesidad de pestañas secundarias.
- **Modo Inmersivo (Zen):** Oculta la barra de navegación para dejar en pantalla únicamente el cronómetro minimalista y la tarea activa.

---

### 📋 PILAR 2: Organizador
*Gestión integral de la carga mental bajo el principio «Mente como Agua» (*Getting Things Done*).*

![Pilar 2 - Organizador](./mockups/02_organizador.jpg)

```mermaid
flowchart LR
    Inbox["📥 Entrada Rápida"] --> T["✅ Tareas\n(Prioridad Hoy / Próximas / Backlog)"]
    Inbox --> H["⏰ Hábitos\n(Hora fija, frecuencia, racha individual)"]
    Inbox --> O["🎯 Objetivos\n(Metas mayores que acumulan horas)"]
    T & H & O --> P["📅 Planificación\n(Time Blocking minimalista)"]
    P --> Focus["🎯 Enviar a Concentración en 1 clic"]
```

#### A. Los 4 Componentes del Organizador
1. **✅ Tareas:**
   - Lista dinámica de pendientes agrupada en: *Hoy*, *Esta Semana* y *Bandeja de Entrada*.
   - Botón directo de **«Enfocar ahora»** junto a cada tarea para vincularla a la Arena de Concentración en 1 clic.
2. **⏰ Hábitos:**
   - Rutinas con hora fija programada (`schedule_time`, ej: `07:30`) y frecuencia (Diario, Días laborables, Semanal).
   - **Regla de Convalidación por Pomodoro Cumplido:** El hábito se convalida en el día al completar íntegramente el bloque de tiempo acordado en la sesión de enfoque; las sesiones canceladas o abandonadas nunca convalidan un hábito.
   - **Detección de Atraso:** Si la hora programada ya pasó sin completarse, la tarjeta se destaca con alerta carmesí y botón directo «Iniciar Ahora».
3. **🎯 Objetivos:**
   - Metas de mediano y largo plazo (ej. «Aprender Rust», «Lanzar MVP», «Escribir Tesis»).
   - Registro acumulativo de horas y pomodoros invertidos de por vida (`dedicated_minutes`).
4. **📅 Planificación:**
   - Vista minimalista de agenda diaria y semanal para asignar qué bloques de concentración se dedicarán a cada objetivo.

---

### 👥 PILAR 3: Comunidad
*Sinergia colectiva y rendición de cuentas (*accountability*) sin la toxicidad ni distracciones de las redes sociales convencionales.*

![Pilar 3 - Comunidad](./mockups/03_comunidad.jpg)

#### A. Mecánicas de Comunidad
1. **🐉 Retos & Raid Semanal (Jefe Comunitario):**
   - Monstruo semanal con barra masiva de puntos de vida (HP) compartida globalmente por toda la comunidad.
   - Cada minuto de concentración de cualquier usuario conectado inflige daño persistente al Jefe en tiempo real.
   - **Recompensa de Raid:** Al derrotar al Jefe antes del corte dominical (23:59 UTC), todos los participantes activos reciben un botín colectivo de **+150 Pro Coins**.
2. **🏆 Rankings Transparentes:**
   - *Ranking Diario:* Clasificación por tomates de concentración conquistados estrictamente en el día actual.
   - *Podio Semanal de Honor:* Top 3 con corte semanal los lunes a las 00:00 UTC, condecorando a los ganadores con medallas de Oro 🥇, Plata 🥈 y Bronce 🥉.
3. **🎖️ Reconocimientos & Salón de la Fama:**
   - Récords históricos de la comunidad: Mayor Racha Histórica, Mayor Volumen de Pomodoros de por Vida, MVP de Daño al Jefe.
4. **🍂 Temporadas:**
   - Ciclos periódicos (ej. Temporadas trimestrales con temáticas y títulos especiales).
   - Progreso estacional que premia la consistencia sostenida a lo largo de los meses.

---

### 📊 PILAR 4: Progreso
*Telemetría privada y analítica visual que refleja la transformación de hábitos y el esfuerzo real.*

![Pilar 4 - Progreso](./mockups/04_progreso.jpg)

```
┌────────────────────────────────────────────────────────────────────────┐
│ 🍅 Tomates Hoy: 6   |  ⏱️ Horas Foco: 2.5h  |  🔥 Racha: 14 días        │
├────────────────────────────────────────────────────────────────────────┤
│ [MAPA DE CALOR DE PRODUCTIVIDAD (GitHub Style)]                        │
│ Ene  ■■■■□□■■■■■■■□■■■■■■□□■■■■■■■■■■■■■■□□■■■■■■■■■■■                 │
│ Feb  ■■■■■■■■■□□■■■■■■■■■■■■■■■■■■■□□■■■■■■■■■■■■■■■■■                 │
├────────────────────────────────────────────────────────────────────────┤
│ [HISTORIAL DE SESIONES RECIENTES]                                      │
│ • 18:30 | 50 min | 🐸 Cómete la Rana | Tarea: Refactor Auth | +20 Coins│
│ • 16:00 | 25 min | 🍅 Pomodoro       | Tarea: Diseñar API   | +10 Coins│
└────────────────────────────────────────────────────────────────────────┘
```

#### A. Módulos de Análisis
1. **📈 Estadísticas Clave (KPIs Inmediatos):**
   - Tomates logrados: Hoy, Esta Semana, Este Mes e Histórico Total.
   - Tiempo total acumulado en Deep Work (horas netas).
   - Racha actual y récord histórico de días consecutivos.
2. **📜 Historial Detallado de Sesiones:**
   - Bitácora cronológica con fecha, hora, duración, técnica aplicada (Pomodoro, Rana, 5 min), tarea trabajada y monedas generadas.
3. **🔥 Evolución de la Productividad:**
   - **Mapa de Calor de Consistencia:** Matriz mensual/anual con escala cromática de intensidad según bloques concluidos.
   - **Gráfica de Picos de Productividad:** Distribución de foco por día de la semana y franja horaria.
   - **Hub de Adherencia a Hábitos:** Porcentaje de cumplimiento mensual sobre el total de compromisos pactados.

---

### 🛡️ PILAR 5: Perfil
*Ficha de identidad, mérito RPG innegociable y evolución del avatar.*

![Pilar 5 - Perfil](./mockups/05_perfil.jpg)

#### A. Ficha Personal
- Identidad de usuario, biografía, racha actual, nivel de disciplina y enlaces profesionales.

#### B. Los Guardianes de las 7 Virtudes Maestras
Los guardianes de mérito **no se compran con dinero real ni con Pro Coins**; se desbloquean y despiertan únicamente al demostrar disciplina verificable:

| Virtud | Métrica Evaluada | Requisito de Desbloqueo | Guardián RPG | Artefacto de Despertar |
| :--- | :--- | :--- | :---: | :--- |
| **Constancia** | Racha ininterrumpida | 7 días consecutivos activos | 🐢 **Tortuga (Genbu)** | *Núcleo Telúrico de Adamantina* |
| **Disciplina** | Pomodoros completados | 15 bloques históricos | 🐜 **Hormiga (Vargas)** | *Mandíbula de Acero Rúnico* |
| **Sabiduría** | Bloques profundos | 5 bloques largos $\ge 50$ min | 🦉 **Búho (Noctis)** | *Prisma Óptico Trascendente* |
| **Superación** | Técnica «Cómete la rana» | 5 sesiones de Rana concluidas | 🐸 **Rana (Kero)** | *Loto Cuántico del Pantano* |
| **Visión** | Objetivos completados | 5 metas alcanzadas | 🦅 **Águila (Valkor)** | *Pluma del Viento Astral* |
| **Colaboración**| Daño a la Raid Comunitaria | 5 participaciones en Boss | 🐝 **Abeja (Vespia)** | *Aguijón Solar de Colmena* |
| **Construcción**| Enfoque reiterado en una meta| 3 bloques al mismo objetivo en 1 día | 🦫 **Castor (Barris)** | *Cincel Primordial de Éter* |

#### C. Insignias, Logros y Tablero Gamer
- **Arsenal Heroico:** Medallas y trofeos activos conquistados por excelencia de enfoque.
- **Ritos de Redención:** Si el usuario acumula abandonos o rompe su racha, el sistema activa sutiles desafíos de redención (ej. completar 2 pomodoros limpios consecutivos) para restaurar su honor en el perfil.

---

### 🪙 PILAR 6: Tienda
*Economía justa y transparente. No existen compras con dinero real que alteren el rendimiento; tu concentración es la única moneda de cambio.*

![Pilar 6 - Tienda](./mockups/06_tienda.jpg)

#### A. Calibración de la Economía de Pro Coins
- Cada minuto de concentración efectiva genera Pro Coins.
- Ritmo de acumulación estimado:
  - **Uso Casual** (2 a 3 pomodoros/día): ~25 a 35 coins/día (~800/mes).
  - **Uso Estándar** (4 a 5 pomodoros/día): ~45 a 65 coins/día (~1,500/mes).
  - **Uso Intensivo / Pro** (6 a 8 pomodoros/día): ~75 a 110 coins/día (~2,600/mes).

#### B. Catálogo de Recompensas
1. **⏱️ Cronómetros Visuales Minimalistas:**
   - `digital`: Números limpios y tipografía de precisión (*Gratuito*).
   - `ring`: Anillo de respiración con pulsación suave (*Gratuito*).
   - `line`: Barra de progreso horizontal libre de distracciones (*Gratuito*).
   - `hourglass`: Reloj de arena con caída de partículas zen (400 coins).
   - `fire`: Llama que intensifica su fulgor al avanzar la sesión (750 coins).
   - `ice`: Bloque de hielo que se funde armónicamente (1,100 coins).
   - `satellite`: Satélite en órbita minimalista (1,500 coins).
   - `moon`: Fases lunares progresivas (1,900 coins).
2. **🎧 Paisajes Sonoros & Ambientes:**
   - Desbloqueo de frecuencias binaurales y paisajes sonoros de alta fidelidad.
3. **🎨 Temas Visuales:**
   - Paletas estéticas: *OLED True Black*, *Nord Frost*, *Sepia Paper*, *Forest Zen*.

---

### ⚙️ PILAR 7: Ajustes
*Control total sobre el entorno, privacidad y comportamiento del sistema.*

![Pilar 7 - Ajustes](./mockups/07_ajustes.jpg)

#### A. Opciones de Configuración
1. **🎛️ Preferencias de Foco:**
   - Duración predeterminada de Pomodoros (25, 45, 60 min).
   - Duración de descansos cortos (5 min) y largos (15-20 min).
   - Auto-arranque opcional de descansos.
   - Selector y volumen de campana de finalización (*Tibetan Singing Bowl*, *Soft Chime*, *Digital Beep*).
2. **🔔 Notificaciones y APIs de Navegador:**
   - Permisos de notificaciones de escritorio nativas para alarmas de hábitos y descansos.
   - Activación de *Screen Wake Lock* (mantiene la pantalla activa durante las sesiones de foco).
3. **🔐 Cuenta y Datos:**
   - Gestión de perfil y credenciales.
   - Privacidad en rankings comunitarios (perfil visible o modo anónimo).
   - Exportación completa de datos de productividad (JSON / CSV).

---

## 💻 3. Arquitectura Técnica y Stack Sugerido

```mermaid
graph TD
    Client["💻 Frontend: Angular 21 SPA\n(Standalone Components, Signals, Tailwind CSS)"]
    APIs["🌐 Web APIs Nativas\n- Screen Wake Lock API\n- Web Audio API (Paisajes sonoros)\n- Web Notifications API"]
    BaaS["⚡ Supabase BaaS\n(PostgreSQL 15, JWT Auth, Row Level Security)"]
    Realtime["🔄 WebSockets (Supabase Realtime)\n(Telemetría del Boss & Presencia Comunitaria)"]

    Client --> APIs
    Client --> BaaS
    BaaS --> Realtime
```

- **Frontend:** Angular 21 (arquitectura modular con Standalone Components, Signals reactivas y Tailwind CSS para diseño minimalista y modo oscuro).
- **Backend & Base de Datos:** Supabase con PostgreSQL 15, Row Level Security (RLS) para aislamiento estricto de datos de usuario.
- **Tiempo Real:** WebSockets en Supabase Realtime para la barra de vida del Jefe Comunitario y presencia en vivo.
- **APIs de Navegador:**
  - `Screen Wake Lock API`: Evita el bloqueo o suspensión del monitor durante sesiones de trabajo profundo.
  - `Web Audio API`: Generación sintética y reproducción fluida de campanas y sonidos ambientales sin dependencias externas pesadas.
  - `Web Notification API`: Alertas nativas de hábitos y pausas incluso con la pestaña en segundo plano.

---

## 🗺️ 4. Hoja de Ruta de Implementación (*Roadmap*)

- [ ] **Fase 1: Núcleo de Concentración Minimalista**
  - Temporizador con selector táctico: Pomodoro, Regla de los 5 Minutos y Cómete la Rana.
  - Pausa de emergencia con tolerancia de 2 min, cálculo de tomates y Pro Coins.
  - Modo Zen y reproductor de audio ambiental.
- [ ] **Fase 2: Organizador Integrado**
  - Módulos de Tareas, Hábitos con hora fija, Objetivos acumulativos y Planificación.
  - Convalidación automática de hábitos al completar la sesión de concentración asociada.
- [ ] **Fase 3: Analítica de Progreso**
  - KPIs inmediatos, bitácora de sesiones pasadas y mapa de calor de consistencia estilo GitHub.
- [ ] **Fase 4: Perfil y Guardianes de las 7 Virtudes**
  - Sistema de desbloqueo de guardianes por mérito innegociable y mecánica del Despertar.
  - Arsenal heroico y ritos de redención.
- [ ] **Fase 5: Comunidad y Raid del Jefe Semanal**
  - Barra de vida comunitaria en tiempo real con cálculo de daño por sesiones.
  - Podio semanal de honor y ranking diario sin fricción.
- [ ] **Fase 6: Tienda y Ajustes**
  - Billetera de Pro Coins, catálogo de cronómetros visuales y panel de configuración personalizada.

---

© 2026 Cofu.io — *Domina tu tiempo, vence al ego y construye tu disciplina.*
