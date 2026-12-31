# Base de Datos — cofuio (Supabase / PostgreSQL)

> **Script ejecutable:** [schema.sql](../supabase/schema.sql)  
> **Última actualización:** 2026-12-29

Este documento registra todos los objetos de base de datos del proyecto **cofuio** (extensiones, tablas, índices, funciones, triggers y políticas RLS) con la explicación de qué hace cada uno.

> **Convención del repo:** cada cambio futuro en Supabase (nueva tabla, columna, índice, función, trigger o política RLS) debe reflejarse en [schema.sql](../supabase/schema.sql) (con comentarios en español) y documentarse aquí.

---

## 1. Extensiones

| Extensión | Propósito |
| --- | --- |
| `pgcrypto` | Habilita `gen_random_uuid()` para generar llaves primarias UUID en `tasks` y `focus_sessions`. |

---

## 2. Diagrama de relaciones (ER)

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "tiene perfil (1:1)"
  AUTH_USERS ||--|| USER_PREFERENCES : "tiene preferencias (1:1)"
  AUTH_USERS ||--o{ TASKS : "crea (1:N)"
  AUTH_USERS ||--o{ FOCUS_SESSIONS : "registra (1:N)"
  TASKS ||--o{ FOCUS_SESSIONS : "asocia opcionalmente (0:N)"

  PROFILES {
    uuid user_id PK, FK
    text display_name
    text full_name
    text username UK
    text avatar_url
    text bio
    text country
    text timezone
    jsonb social_links
    timestamptz created_at
    timestamptz updated_at
  }

  USER_PREFERENCES {
    uuid user_id PK, FK
    text language
    int pomodoro_min
    int short_break_min
    int long_break_min
    int cycles_before_long_break
    boolean sound_enabled
    boolean notifications_enabled
    boolean auto_start_break
    timestamptz created_at
    timestamptz updated_at
  }

  TASKS {
    uuid id PK
    uuid user_id FK
    text title
    text status
    timestamptz created_at
    timestamptz completed_at
  }

  FOCUS_SESSIONS {
    uuid id PK
    uuid user_id FK
    uuid task_id FK
    text session_type
    int target_duration_sec
    int actual_duration_sec
    int paused_duration_sec
    text status
    boolean continued_after
    text timezone
    timestamptz started_at
    timestamptz ended_at
  }
```

> `auth.users` es administrada internamente por **Supabase Auth** (correo/contraseña y Google OAuth).

---

## 3. Tablas

### 3.1 `public.profiles`
Guarda los **datos personales y de perfil** de cada usuario, separados de la configuración de la app para crecer limpiamente (redes sociales, bio, zona horaria, futuro perfil público opcional). Relación **1:1** con `auth.users`.

| Columna | Tipo | Restricciones / Default | Descripción |
| --- | --- | --- | --- |
| `user_id` | `uuid` | `PK`, `FK -> auth.users(id) ON DELETE CASCADE` | ID del usuario; si elimina su cuenta, se borra su perfil. |
| `display_name` | `text` | nullable, `CHECK (<= 80 chars)` | Nombre corto visible en la interfaz (inicializado desde OAuth o prefijo del correo). |
| `full_name` | `text` | nullable, `CHECK (<= 120 chars)` | Nombre completo opcional del usuario. |
| `username` | `text` | `UNIQUE`, nullable, `CHECK (^[a-z0-9_]{3,30}$)` | Handle único opcional en minúsculas, números y guion bajo. |
| `avatar_url` | `text` | nullable, `CHECK (<= 500, ^https?://)` | URL de foto de perfil (tomada de Google OAuth si es válida). |
| `bio` | `text` | nullable, `CHECK (<= 280 chars)` | Descripción corta del perfil. |
| `country` | `text` | nullable, `CHECK (<= 80 chars)` | País opcional del usuario. |
| `timezone` | `text` | nullable, `CHECK (<= 64 chars)` | Zona horaria IANA (ej. `America/Mexico_City`) para cálculos diarios exactos. |
| `social_links` | `jsonb` | `NOT NULL`, default `'{}'::jsonb`, `CHECK (object, <= 4096 bytes)` | Redes sociales en formato JSON flexible (ej. `{"github": "...", "x": "...", "linkedin": "..."}`). |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()` | Fecha de creación del perfil. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()` | Última actualización (mantenida por `trg_profiles_updated_at`). |

### 3.2 `public.user_preferences`
Guarda únicamente la **configuración de la aplicación** (idioma, temporizador Pomodoro y notificaciones). Relación **1:1** con `auth.users`.

| Columna | Tipo | Restricciones / Default | Descripción |
| --- | --- | --- | --- |
| `user_id` | `uuid` | `PK`, `FK -> auth.users(id) ON DELETE CASCADE` | ID del usuario; si se borra la cuenta, se borran sus preferencias. |
| `language` | `text` | `NOT NULL`, default `'en'`, `CHECK ('en', 'es')` | Idioma de la interfaz (`en` por defecto). |
| `pomodoro_min` | `integer` | `NOT NULL`, default `25`, `CHECK (1..120)` | Duración por defecto del bloque de enfoque en minutos. |
| `short_break_min` | `integer` | `NOT NULL`, default `5`, `CHECK (1..60)` | Duración del descanso corto en minutos. |
| `long_break_min` | `integer` | `NOT NULL`, default `15`, `CHECK (1..90)` | Duración del descanso largo en minutos. |
| `cycles_before_long_break` | `integer` | `NOT NULL`, default `4`, `CHECK (1..12)` | Ciclos Pomodoro antes de un descanso largo. |
| `sound_enabled` | `boolean` | `NOT NULL`, default `true` | Activa o desactiva el sonido al finalizar una fase. |
| `notifications_enabled` | `boolean` | `NOT NULL`, default `false` | Activa o desactiva notificaciones del navegador. |
| `auto_start_break` | `boolean` | `NOT NULL`, default `false` | Si el descanso inicia automáticamente al terminar el enfoque. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()` | Fecha de creación del registro. |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()` | Última actualización (mantenida por `trg_user_preferences_updated_at`). |

### 3.3 `public.tasks`
Lista ligera de tareas para vincular intenciones a las sesiones de **Pomodoro** o **Regla de los 5 minutos**.

| Columna | Tipo | Restricciones / Default | Descripción |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK`, default `gen_random_uuid()` | Identificador único de la tarea. |
| `user_id` | `uuid` | `NOT NULL`, `FK -> auth.users(id) ON DELETE CASCADE` | Propietario de la tarea. |
| `title` | `text` | `NOT NULL`, `CHECK (trim no vacío, <= 200)` | Título corto de la tarea. |
| `status` | `text` | `NOT NULL`, default `'pending'`, `CHECK ('pending', 'completed')` | Estado actual de la tarea. |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()` | Fecha de creación. |
| `completed_at` | `timestamptz` | nullable | Fecha en que se completó (`null` mientras esté pendiente). |

### 3.4 `public.focus_sessions`
Historial de sesiones de enfoque completadas o canceladas (Pomodoro, Regla de los 5 minutos y continuación en tiempo libre).

| Columna | Tipo | Restricciones / Default | Descripción |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK`, default `gen_random_uuid()` | Identificador único de la sesión. |
| `user_id` | `uuid` | `NOT NULL`, `FK -> auth.users(id) ON DELETE CASCADE` | Propietario de la sesión. |
| `task_id` | `uuid` | nullable, `FK -> public.tasks(id) ON DELETE SET NULL` | Tarea opcional; si se borra la tarea, se conserva el historial con `task_id = null`. |
| `session_type` | `text` | `NOT NULL`, `CHECK ('pomodoro', 'five_min_rule', 'free')` | Técnica utilizada en la sesión. |
| `target_duration_sec` | `integer` | `NOT NULL`, `CHECK (0..86400)` | Duración objetivo en segundos (`0` permitido para sesiones libres; máx. 24 h). |
| `actual_duration_sec` | `integer` | `NOT NULL`, `CHECK (0..86400)` | Duración real enfocada en segundos (máx. 24 h). |
| `paused_duration_sec` | `integer` | `NOT NULL`, default `0`, `CHECK (0..86400)` | Segundos acumulados en pausa durante la sesión (máx. 24 h). |
| `status` | `text` | `NOT NULL`, `CHECK ('completed', 'cancelled')` | Resultado final de la sesión. |
| `continued_after` | `boolean` | nullable | Específico de `five_min_rule`: `true` si continuó enfocándose tras los 5 min, `false` si se detuvo. |
| `timezone` | `text` | nullable, `CHECK (<= 64 chars)` | Snapshot de la zona horaria IANA al iniciar la sesión (ej. `America/Mexico_City`), para analíticas locales exactas por hora/día/semana/mes. |
| `started_at` | `timestamptz` | `NOT NULL`, default `now()` | Marca de tiempo de inicio (UTC). |
| `ended_at` | `timestamptz` | nullable, `CHECK (ended_at >= started_at)` | Marca de tiempo de finalización o cancelación (no anterior al inicio). |

---

## 4. Índices

| Índice | Tabla | Columnas | Propósito |
| --- | --- | --- | --- |
| `idx_tasks_user_status` | `public.tasks` | `(user_id, status, created_at desc)` | Acelera consultar tareas pendientes/completadas de un usuario ordenadas de la más reciente a la más antigua. |
| `idx_focus_sessions_user_started` | `public.focus_sessions` | `(user_id, started_at desc)` | Acelera listar el historial reciente y calcular totales diarios/semanales por usuario. |

---

## 5. Funciones

| Función | Seguridad | Qué hace |
| --- | --- | --- |
| `public.set_updated_at()` | `INVOKER` (default) | Función de trigger reutilizable que actualiza `new.updated_at = now()` antes de guardar cambios en una fila. |
| `public.handle_new_user()` | `SECURITY DEFINER`, `search_path = public` | Crea automáticamente la fila inicial en `public.profiles` (`display_name`, `full_name`, `avatar_url`) y en `public.user_preferences` cuando un usuario se registra en `auth.users` (correo o Google OAuth). Usa `on conflict do nothing` para ser segura ante reintentos. |

---

## 6. Triggers

| Trigger | Tabla | Evento | Función ejecutada | Propósito |
| --- | --- | --- | --- | --- |
| `trg_profiles_updated_at` | `public.profiles` | `BEFORE UPDATE` (`FOR EACH ROW`) | `public.set_updated_at()` | Mantiene `updated_at` actualizado en `profiles`. |
| `trg_user_preferences_updated_at` | `public.user_preferences` | `BEFORE UPDATE` (`FOR EACH ROW`) | `public.set_updated_at()` | Mantiene `updated_at` actualizado en `user_preferences`. |
| `on_auth_user_created` | `auth.users` | `AFTER INSERT` (`FOR EACH ROW`) | `public.handle_new_user()` | Aprovisiona perfil y preferencias por defecto en cuanto se crea una cuenta nueva. |

---

## 7. Políticas RLS (Row Level Security)

Las cuatro tablas tienen **RLS habilitado**, lo que impide que un usuario lea o modifique datos de otro aunque consulte la API de Supabase directamente con la clave pública (`anon`).

| Tabla | Nombre de la política | Operación | `USING` | `WITH CHECK` | Qué garantiza |
| --- | --- | --- | --- | --- | --- |
| `public.profiles` | `Users manage own profile` | `ALL` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cada usuario solo ve, crea, edita o borra su propio perfil personal. |
| `public.user_preferences` | `Users manage own preferences` | `ALL` | `auth.uid() = user_id` | `auth.uid() = user_id` | Cada usuario solo ve, crea, actualiza o borra sus propias preferencias. |
| `public.tasks` | `Users manage own tasks` | `ALL` | `auth.uid() = user_id` | `auth.uid() = user_id` | Aislamiento estricto: cada usuario solo gestiona sus propias tareas. |
| `public.focus_sessions` | `Users manage own focus sessions` | `ALL` | `auth.uid() = user_id` | `auth.uid() = user_id` **y** (`task_id is null` o la tarea existe y pertenece a `auth.uid()`) | Evita sesiones ajenas **y** bloquea referencias cruzadas de `task_id` (sin revelar si un UUID de otro usuario existe). |

---

## 8. Arquitectura futura planeada (Analíticas y Logros)

No se crean estas tablas aún para mantener la V1 simple y evitar migraciones prematuras; los datos crudos de `public.focus_sessions` ya están preparados para soportarlas de forma **retroactiva**.

### 8.1 Analíticas por hora, día, semana y mes
- Usando `started_at at time zone coalesce(timezone, 'UTC')` junto con `date_trunc()` y `extract(hour / dow ...)`, PostgreSQL puede calcular en vivo:
  - Minutos enfocados por hora, día, semana y mes.
  - Franjas horarias y días de la semana más productivos de cada usuario.
  - Tasa de continuación de `five_min_rule` y tiempo neto vs tiempo en pausa (`paused_duration_sec`).
- Cuando el volumen lo amerite, se pueden añadir **vistas SQL** o **vistas materializadas** sin modificar las tablas existentes.

### 8.2 Logros e insignias (gamificación futura)
Las tablas serán **100% aditivas** cuando se lance esta fase:
- **`public.achievements`**: catálogo de logros (`id`, `code` único, `category`, `title_en`, `title_es`, `description_en`, `description_es`, `icon`, `criteria jsonb`).
- **`public.user_achievements`**: logros desbloqueados por usuario (`user_id`, `achievement_id`, `unlocked_at`, `metadata jsonb`) con RLS por usuario.
- Al conservar intacto el historial en `focus_sessions` (con `timezone`, `actual_duration_sec`, `status`, `continued_after`), será posible otorgar logros retroactivamente a usuarios tempranos.

---

## 9. Registro de cambios de esquema

| Fecha | Cambio | Archivo |
| --- | --- | --- |
| 2026-12-29 | Creación inicial V1: `user_preferences`, `tasks`, `focus_sessions`, 2 índices, 2 funciones, 2 triggers, RLS y comentarios SQL. | `supabase/schema.sql` |
| 2026-12-29 | Separación de `public.profiles` (datos personales, avatar, bio, zona horaria y `social_links jsonb`) desde `user_preferences`, con `trg_profiles_updated_at`, RLS y creación automática en `handle_new_user()`. | `supabase/schema.sql`, `docs/database.md` |
| 2026-12-29 | Se agregaron `paused_duration_sec` y `timezone` a `focus_sessions` y se documentó el diseño futuro de analíticas y logros/insignias. | `supabase/schema.sql`, `docs/database.md` |
| 2026-12-30 | Seguridad #1: endurecimiento de política RLS en `focus_sessions` para impedir vincular `task_id` de otro usuario. | `supabase/schema.sql`, `docs/database.md` |
| 2026-12-30 | Seguridad #4: límites de longitud/tamaño y validación de `avatar_url` en `profiles`, techo de 24 h y `ended_at >= started_at` en `focus_sessions`, y saneo en `handle_new_user()`. | `supabase/schema.sql`, `docs/database.md` |
