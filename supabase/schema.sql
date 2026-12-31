-- =============================================================================
-- cofuio V1 — Esquema de base de datos PostgreSQL para Supabase
-- Ejecuta este script en el SQL Editor de Supabase.
-- Documentación completa: docs/database.md
-- =============================================================================

-- Habilita la extensión pgcrypto para poder generar IDs únicos (UUID)
-- automáticamente con la función gen_random_uuid().
create extension if not exists "pgcrypto";

-- =============================================================================
-- TABLAS
-- =============================================================================

-- 1. profiles
-- Guarda los datos personales y de perfil del usuario (separados de las
-- preferencias del temporizador). Tiene una relación 1:1 con auth.users.
create table if not exists public.profiles (
  -- ID del usuario; es llave primaria y referencia a auth.users(id).
  -- ON DELETE CASCADE borra el perfil automáticamente si el usuario elimina su cuenta.
  user_id uuid primary key references auth.users(id) on delete cascade,

  -- Nombre corto o visible para saludar en la interfaz (ej. "Alex", máx. 80 caracteres).
  display_name text check (display_name is null or char_length(display_name) <= 80),

  -- Nombre completo del usuario (opcional, máx. 120 caracteres).
  full_name text check (full_name is null or char_length(full_name) <= 120),

  -- Nombre de usuario único opcional (3 a 30 caracteres: minúsculas, números y guion bajo).
  username text unique check (username is null or username ~ '^[a-z0-9_]{3,30}$'),

  -- URL de foto de perfil (solo http/https y máx. 500 caracteres).
  avatar_url text check (avatar_url is null or (char_length(avatar_url) <= 500 and avatar_url ~ '^https?://')),

  -- Biografía o descripción breve del usuario (máximo 280 caracteres).
  bio text check (bio is null or char_length(bio) <= 280),

  -- País del usuario (opcional, máx. 80 caracteres).
  country text check (country is null or char_length(country) <= 80),

  -- Zona horaria IANA (ej. 'America/Mexico_City', máx. 64 caracteres) para resúmenes diarios exactos.
  timezone text check (timezone is null or char_length(timezone) <= 64),

  -- Enlaces a redes sociales en formato JSON flexible (ej. {"github": "...", "x": "...", "linkedin": "..."}).
  -- El CHECK asegura que sea un objeto JSON y que no exceda 4 KB para evitar abuso de almacenamiento.
  social_links jsonb not null default '{}'::jsonb
    check (jsonb_typeof(social_links) = 'object' and octet_length(social_links::text) <= 4096),

  -- Fecha y hora de creación del perfil.
  created_at timestamptz not null default now(),

  -- Fecha y hora de última modificación (se actualiza sola con trg_profiles_updated_at).
  updated_at timestamptz not null default now()
);

-- Metadatos visibles dentro de Supabase/PostgreSQL para la tabla y columnas.
comment on table public.profiles is 'Datos personales y de perfil de cada usuario (separados de user_preferences). Relación 1:1 con auth.users.';
comment on column public.profiles.user_id is 'Coincide con auth.users.id; se elimina automáticamente si se borra la cuenta.';
comment on column public.profiles.display_name is 'Nombre corto visible en la interfaz; inicializado desde OAuth o prefijo del correo.';
comment on column public.profiles.full_name is 'Nombre completo opcional del usuario.';
comment on column public.profiles.username is 'Handle único opcional (3-30 caracteres: a-z, 0-9 y _).';
comment on column public.profiles.avatar_url is 'URL de la foto de perfil (por ejemplo, proveniente de Google OAuth).';
comment on column public.profiles.bio is 'Descripción corta del perfil (máximo 280 caracteres).';
comment on column public.profiles.country is 'País opcional del usuario.';
comment on column public.profiles.timezone is 'Zona horaria IANA opcional para calcular totales diarios con precisión.';
comment on column public.profiles.social_links is 'Objeto JSON flexible para redes sociales (github, x, linkedin, website, etc.).';
comment on column public.profiles.created_at is 'Fecha y hora en que se creó el perfil.';
comment on column public.profiles.updated_at is 'Fecha y hora de última actualización (actualizada automáticamente por trigger).';

-- 2. user_preferences
-- Guarda únicamente la configuración de la aplicación (idioma, Pomodoro y
-- notificaciones) de cada usuario. Relación 1:1 con auth.users.
create table if not exists public.user_preferences (
  -- ID del usuario; llave primaria y referencia a auth.users(id).
  -- ON DELETE CASCADE borra sus preferencias si elimina su cuenta.
  user_id uuid primary key references auth.users(id) on delete cascade,

  -- Idioma de la interfaz: solo acepta 'en' (por defecto) o 'es'.
  language text not null default 'en' check (language in ('en', 'es')),

  -- Duración por defecto del bloque de enfoque Pomodoro en minutos (1 a 120).
  pomodoro_min integer not null default 25 check (pomodoro_min between 1 and 120),

  -- Duración por defecto del descanso corto en minutos (1 a 60).
  short_break_min integer not null default 5 check (short_break_min between 1 and 60),

  -- Duración por defecto del descanso largo en minutos (1 a 90).
  long_break_min integer not null default 15 check (long_break_min between 1 and 90),

  -- Cantidad de ciclos Pomodoro completados antes de un descanso largo (1 a 12).
  cycles_before_long_break integer not null default 4 check (cycles_before_long_break between 1 and 12),

  -- Indica si se reproduce sonido al terminar cada fase del temporizador.
  sound_enabled boolean not null default true,

  -- Indica si se envían notificaciones del navegador al finalizar una fase.
  notifications_enabled boolean not null default false,

  -- Indica si el descanso inicia automáticamente al terminar el bloque de enfoque.
  auto_start_break boolean not null default false,

  -- Fecha y hora de creación de la fila.
  created_at timestamptz not null default now(),

  -- Fecha y hora de última modificación (se actualiza sola con trg_user_preferences_updated_at).
  updated_at timestamptz not null default now()
);

comment on table public.user_preferences is 'Configuración de idioma (en por defecto), Pomodoro y notificaciones por usuario. Relación 1:1 con auth.users.';
comment on column public.user_preferences.user_id is 'Coincide con auth.users.id; se elimina automáticamente si se borra la cuenta.';
comment on column public.user_preferences.language is 'Idioma preferido de la interfaz: en (default) o es.';
comment on column public.user_preferences.pomodoro_min is 'Duración del bloque de enfoque en minutos (1-120).';
comment on column public.user_preferences.short_break_min is 'Duración del descanso corto en minutos (1-60).';
comment on column public.user_preferences.long_break_min is 'Duración del descanso largo en minutos (1-90).';
comment on column public.user_preferences.cycles_before_long_break is 'Número de ciclos Pomodoro antes de un descanso largo (1-12).';
comment on column public.user_preferences.sound_enabled is 'Activa o desactiva el sonido de aviso al terminar una fase.';
comment on column public.user_preferences.notifications_enabled is 'Activa o desactiva notificaciones del navegador.';
comment on column public.user_preferences.auto_start_break is 'Inicia automáticamente el descanso al concluir el bloque de enfoque.';
comment on column public.user_preferences.created_at is 'Fecha y hora en que se crearon las preferencias.';
comment on column public.user_preferences.updated_at is 'Fecha y hora de última actualización (actualizada automáticamente por trigger).';

-- 3. tasks
-- Lista ligera de tareas personales para asociarlas opcionalmente
-- con sesiones de Pomodoro o de la Regla de los 5 minutos.
create table if not exists public.tasks (
  -- Identificador único UUID generado automáticamente.
  id uuid primary key default gen_random_uuid(),

  -- Usuario dueño de la tarea; si borra su cuenta, se eliminan sus tareas.
  user_id uuid not null references auth.users(id) on delete cascade,

  -- Título de la tarea; exige texto no vacío (ignorando espacios) y máximo 200 caracteres.
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),

  -- Estado de la tarea: solo permite 'pending' (pendiente) o 'completed' (completada).
  status text not null default 'pending' check (status in ('pending', 'completed')),

  -- Fecha y hora en que se creó la tarea.
  created_at timestamptz not null default now(),

  -- Fecha y hora en que se marcó como completada (null mientras siga pendiente).
  completed_at timestamptz
);

comment on table public.tasks is 'Lista ligera de tareas personales para vincular intenciones a las sesiones de enfoque.';
comment on column public.tasks.id is 'Identificador único de la tarea (UUID).';
comment on column public.tasks.user_id is 'ID del usuario propietario (referencia a auth.users.id).';
comment on column public.tasks.title is 'Descripción corta de la tarea (1 a 200 caracteres sin quedar en blanco).';
comment on column public.tasks.status is 'Estado de la tarea: pending o completed.';
comment on column public.tasks.created_at is 'Fecha y hora de creación de la tarea.';
comment on column public.tasks.completed_at is 'Fecha y hora en que se completó la tarea (null si sigue pendiente).';

-- Índice compuesto para acelerar la consulta de tareas pendientes/completadas
-- de un usuario ordenadas de la más reciente a la más antigua.
create index if not exists idx_tasks_user_status
  on public.tasks(user_id, status, created_at desc);

-- 4. focus_sessions
-- Historial de cada sesión de enfoque ejecutada por el usuario
-- (Pomodoro, Regla de los 5 minutos o continuación en tiempo libre).
create table if not exists public.focus_sessions (
  -- Identificador único UUID de la sesión.
  id uuid primary key default gen_random_uuid(),

  -- Usuario dueño de la sesión; si elimina su cuenta, se borra su historial.
  user_id uuid not null references auth.users(id) on delete cascade,

  -- Tarea asociada (opcional). ON DELETE SET NULL conserva el historial de la sesión
  -- aunque el usuario borre la tarea después.
  task_id uuid references public.tasks(id) on delete set null,

  -- Técnica usada: 'pomodoro', 'five_min_rule' o 'free' (tiempo libre al continuar).
  session_type text not null check (session_type in ('pomodoro', 'five_min_rule', 'free')),

  -- Duración planeada en segundos (0 para sesiones libres; techo de 24 h para evitar valores abusivos).
  target_duration_sec integer not null check (target_duration_sec between 0 and 86400),

  -- Tiempo real enfocado en segundos (0 a 24 h).
  actual_duration_sec integer not null check (actual_duration_sec between 0 and 86400),

  -- Tiempo total que la sesión estuvo en pausa en segundos (0 a 24 h).
  paused_duration_sec integer not null default 0 check (paused_duration_sec between 0 and 86400),

  -- Estado final de la sesión: 'completed' (completada) o 'cancelled' (cancelada).
  status text not null check (status in ('completed', 'cancelled')),

  -- Solo relevante para five_min_rule: true si decidió seguir enfocado tras los 5 min,
  -- false si decidió detenerse (null para otros tipos de sesión).
  continued_after boolean,

  -- Zona horaria IANA del usuario al momento de iniciar la sesión (ej. 'America/Mexico_City', máx. 64).
  -- Permite analizar horas/días más productivos sin distorsión por UTC ni por viajes posteriores.
  timezone text check (timezone is null or char_length(timezone) <= 64),

  -- Fecha y hora exacta en que inició la sesión.
  started_at timestamptz not null default now(),

  -- Fecha y hora exacta en que terminó o se canceló la sesión (no puede ser anterior al inicio).
  ended_at timestamptz,

  constraint chk_focus_sessions_ended_after_start check (ended_at is null or ended_at >= started_at)
);

comment on table public.focus_sessions is 'Historial de sesiones de Pomodoro, Regla de los 5 minutos y continuación libre.';
comment on column public.focus_sessions.id is 'Identificador único de la sesión (UUID).';
comment on column public.focus_sessions.user_id is 'ID del usuario propietario (referencia a auth.users.id).';
comment on column public.focus_sessions.task_id is 'Tarea opcional vinculada; pasa a null si la tarea se elimina para no perder el historial.';
comment on column public.focus_sessions.session_type is 'Técnica usada: pomodoro, five_min_rule o free.';
comment on column public.focus_sessions.target_duration_sec is 'Duración objetivo en segundos (0 permitido en sesiones libres).';
comment on column public.focus_sessions.actual_duration_sec is 'Duración real transcurrida en segundos.';
comment on column public.focus_sessions.paused_duration_sec is 'Segundos acumulados en pausa durante la sesión (por defecto 0).';
comment on column public.focus_sessions.status is 'Estado final de la sesión: completed o cancelled.';
comment on column public.focus_sessions.continued_after is 'Para five_min_rule: true si el usuario continuó tras los 5 min, false si se detuvo.';
comment on column public.focus_sessions.timezone is 'Snapshot de la zona horaria IANA del usuario al iniciar la sesión (ej. America/Mexico_City).';
comment on column public.focus_sessions.started_at is 'Fecha y hora de inicio de la sesión.';
comment on column public.focus_sessions.ended_at is 'Fecha y hora de finalización o cancelación de la sesión.';

-- Índice compuesto para acelerar el historial reciente y los totales
-- diarios/semanales de minutos enfocados por usuario.
create index if not exists idx_focus_sessions_user_started
  on public.focus_sessions(user_id, started_at desc);

-- =============================================================================
-- FUNCIONES
-- =============================================================================

-- Función reutilizable para mantener actualizada la columna updated_at en cada UPDATE.
-- Toma la fila nueva (new), le asigna la hora actual (now()) y la devuelve
-- para que PostgreSQL guarde ese valor automáticamente.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is 'Función de trigger que actualiza new.updated_at = now() antes de modificar una fila.';

-- Función que crea las filas iniciales en public.profiles y public.user_preferences
-- cada vez que se registra un usuario nuevo en auth.users (correo o Google OAuth).
-- Usa SECURITY DEFINER porque el trigger sobre auth.users corre sin sesión RLS del usuario.
-- Se fija search_path = public para evitar que la función resuelva objetos en otro esquema.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_avatar_url text;
begin
  -- Obtiene el nombre completo desde metadatos de OAuth si existe y lo recorta al límite de columna.
  v_full_name := left(
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name'
    ),
    120
  );

  -- Acepta únicamente URLs http/https de hasta 500 caracteres para evitar fallos o esquemas peligrosos.
  v_avatar_url := coalesce(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture'
  );
  if v_avatar_url is not null and (char_length(v_avatar_url) > 500 or v_avatar_url !~ '^https?://') then
    v_avatar_url := null;
  end if;

  -- Inserta el perfil inicial del usuario (nombre visible, nombre completo y avatar si viene de OAuth).
  insert into public.profiles (user_id, display_name, full_name, avatar_url)
  values (
    new.id,
    left(coalesce(v_full_name, split_part(new.email, '@', 1)), 80),
    v_full_name,
    v_avatar_url
  )
  on conflict (user_id) do nothing;

  -- Inserta la configuración por defecto de la aplicación para ese usuario.
  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user() is 'Crea automáticamente las filas iniciales en profiles y user_preferences al registrarse un usuario en auth.users.';

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Mantiene actualizado updated_at en public.profiles antes de cada UPDATE.
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Mantiene actualizado updated_at en public.user_preferences antes de cada UPDATE.
drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- Se dispara DESPUÉS de insertar una cuenta nueva en auth.users
-- para provisionar automáticamente su perfil y sus preferencias por defecto.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- SEGURIDAD A NIVEL DE FILA — RLS (Row Level Security)
-- Impide que un usuario lea o modifique datos de otro usuario aunque consulte
-- la API de Supabase directamente con la clave pública (anon).
-- =============================================================================

-- Activa RLS en las cuatro tablas públicas.
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;

-- Política para profiles:
-- FOR ALL aplica a SELECT, INSERT, UPDATE y DELETE.
-- USING valida qué filas existentes puede leer, actualizar o borrar.
-- WITH CHECK valida qué filas nuevas o modificadas puede insertar o guardar.
drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile"
  on public.profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Política para user_preferences: cada usuario solo gestiona sus propias preferencias.
drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences"
  on public.user_preferences
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Política para tasks: cada usuario solo puede gestionar sus propias tareas.
drop policy if exists "Users manage own tasks" on public.tasks;
create policy "Users manage own tasks"
  on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Política para focus_sessions:
-- además de validar que la sesión pertenezca al usuario (auth.uid() = user_id),
-- WITH CHECK impide vincular un task_id perteneciente a otro usuario.
-- Si task_id no es null, exige que exista en public.tasks y sea del mismo dueño.
-- Al validarse en RLS antes de la llave foránea, tampoco revela si un UUID ajeno existe.
drop policy if exists "Users manage own focus sessions" on public.focus_sessions;
create policy "Users manage own focus sessions"
  on public.focus_sessions
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      task_id is null
      or exists (
        select 1
        from public.tasks t
        where t.id = task_id
          and t.user_id = auth.uid()
      )
    )
  );
