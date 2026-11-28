import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './landing.component.html',
})
export class LandingComponent {
  protected readonly auth = inject(AuthService);

  readonly bossInfo = {
    name: 'El Dragón de la Desidia',
    subtitle: 'Raid Semanal • Temporada 1: El Bosque de la Disciplina',
    currentHp: 14210,
    maxHp: 100000,
    hpPercentage: 14.2,
    activeGuardians: 142,
    todayDamage: 36000,
    resetTime: '2 días, 14 horas',
    level: 14,
    seasonProgress: 78
  };

  readonly topRaidGuardians = [
    { rank: 1, name: 'Sofia M.', pomodoros: 58, damage: 5800, badge: '👑 Mágister', avatar: '🦅', streak: 18 },
    { rank: 2, name: 'Mateo R.', pomodoros: 49, damage: 4900, badge: '🥈 Vanguardia', avatar: '🐺', streak: 14 },
    { rank: 3, name: 'Lucas V.', pomodoros: 41, damage: 4100, badge: '🥉 Gladiador', avatar: '🐸', streak: 12 },
    { rank: 4, name: 'Elena G.', pomodoros: 38, damage: 3800, badge: '🛡️ Centinela', avatar: '🐝', streak: 9 },
    { rank: 5, name: 'Diego L.', pomodoros: 34, damage: 3400, badge: '⚡ Foco Alto', avatar: '🦫', streak: 7 }
  ];

  readonly recentCombatEvents = [
    { guardian: 'Alex F.', action: 'Completó 45m Pomodoro', damage: '-450 HP', icon: '🍅', time: 'hace 2m' },
    { guardian: 'Valeria C.', action: 'Superó "Cómete la Rana"', damage: '¡Crítico! -300 HP', icon: '🐸', time: 'hace 4m' },
    { guardian: 'Daniel K.', action: 'Forjó racha de 7 días', damage: 'Buff +25% Daño Activo', icon: '⚡', time: 'hace 7m' }
  ];

  readonly guardians = [
    {
      id: 'g1',
      name: 'Tortuga de la Constancia',
      virtue: 'Resiliencia & Paciencia',
      icon: '🐢',
      level: 1,
      requirement: 'Guardián inicial de bienvenida',
      unlocked: true,
      tag: 'Activo',
      color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
    },
    {
      id: 'g2',
      name: 'Rana de la Superación',
      virtue: 'Valentía ante Fricción',
      icon: '🐸',
      level: 2,
      requirement: 'Supera 10 sesiones "Cómete la Rana"',
      unlocked: true,
      tag: 'Desbloqueado',
      color: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
    },
    {
      id: 'g3',
      name: 'Águila de la Visión',
      virtue: 'Claridad & Estrategia',
      icon: '🦅',
      level: 3,
      requirement: 'Racha ininterrumpida de 21 días',
      unlocked: false,
      progress: '14/21 días',
      tag: 'En progreso',
      color: 'border-amber-500/40 bg-amber-500/10 text-amber-300'
    },
    {
      id: 'g4',
      name: 'Abeja de la Colaboración',
      virtue: 'Sinergia & Comunidad',
      icon: '🐝',
      level: 4,
      requirement: 'Participa en 10 Raids contra el Boss',
      unlocked: false,
      progress: '7/10 raids',
      tag: 'En progreso',
      color: 'border-purple-500/40 bg-purple-500/10 text-purple-300'
    },
    {
      id: 'g5',
      name: 'Castor de la Construcción',
      virtue: 'Disciplina y Ejecución',
      icon: '🦫',
      level: 5,
      requirement: '50 bloques de trabajo profundo cumplidos',
      unlocked: false,
      tag: 'Bloqueado',
      color: 'border-slate-700 bg-slate-900/50 text-slate-400'
    },
    {
      id: 'g6',
      name: 'Lobo del Enfoque',
      virtue: 'Deep Work Solitario',
      icon: '🐺',
      level: 6,
      requirement: '100 horas acumuladas en modo Zen estricto',
      unlocked: false,
      tag: 'Bloqueado',
      color: 'border-slate-700 bg-slate-900/50 text-slate-400'
    },
    {
      id: 'g7',
      name: 'León del Dominio',
      virtue: 'Maestría & Templanza',
      icon: '🦁',
      level: 7,
      requirement: 'Ingreso al Salón de la Fama Anual',
      unlocked: false,
      tag: 'Legendario',
      color: 'border-rose-500/40 bg-rose-500/10 text-rose-300'
    }
  ];

  readonly heroicBadges = [
    {
      id: 'b1',
      title: 'Casco del Fénix',
      category: 'Arsenal Heroico',
      icon: '👑',
      desc: 'Protege tu impulso psicológico. Si caes en racha, renaces sin pagar dinero real mediante tus fichas de disciplina ganadas.',
      glow: 'shadow-amber-500/15 border-amber-500/40 text-amber-300'
    },
    {
      id: 'b2',
      title: 'Guantelete de Sobrecarga',
      category: 'Multiplicador',
      icon: '🧤',
      desc: 'Despierta un aura luminosa en tus sesiones de madrugada y primeras horas. +15% de Pro Coins en bloques de 6:00 a 9:00 AM.',
      glow: 'shadow-cyan-500/15 border-cyan-500/40 text-cyan-300'
    },
    {
      id: 'b3',
      title: 'Escudo de Racha',
      category: 'Blindaje Ético',
      icon: '🛡️',
      desc: 'Descanso legítimo sin culpa. Convalida fines de semana o emergencias sin penalización si completaste tu compromiso de 5 días.',
      glow: 'shadow-emerald-500/15 border-emerald-500/40 text-emerald-300'
    },
    {
      id: 'b4',
      title: 'Hoja del Dragón',
      category: 'Insignia de Raid',
      icon: '⚔️',
      desc: 'Concedida únicamente a quienes asestaron golpes en la fase crítica (<20% HP) del Dragón de la Desidia semanal.',
      glow: 'shadow-purple-500/15 border-purple-500/40 text-purple-300'
    }
  ];

  readonly pillars = [
    {
      id: 'p1',
      number: '01',
      title: 'Concentración',
      icon: '🎯',
      desc: 'Arena libre de dispersión. Domina el Pomodoro extendido, la Regla de los 5 Minutos y Cómete la Rana con audio Zen continuo.',
      badge: 'Bucle Nuclear',
      color: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-300'
    },
    {
      id: 'p2',
      number: '02',
      title: 'Organizador',
      icon: '📋',
      desc: 'Gestión sin estrés: Tareas de alta prioridad, Hábitos con hora fija convalidados por sesiones cumplidas y Planificación semanal.',
      badge: 'Mente como Agua',
      color: 'from-teal-500/20 to-emerald-500/10 border-teal-500/40 text-teal-300'
    },
    {
      id: 'p3',
      number: '03',
      title: 'Comunidad',
      icon: '👥',
      desc: 'Raid contra el Jefe Semanal compartido en vivo, Podio de Honor de los lunes y Temporadas temáticas de disciplina.',
      badge: 'Cooperación RPG',
      color: 'from-purple-500/20 to-violet-500/10 border-purple-500/40 text-purple-300'
    },
    {
      id: 'p4',
      number: '04',
      title: 'Progreso',
      icon: '📊',
      desc: 'Telemetría transparente: Mapa de calor de consistencia estilo GitHub, picos de productividad y bitácora de sesiones pasadas.',
      badge: 'Analítica',
      color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40 text-emerald-300'
    },
    {
      id: 'p5',
      number: '05',
      title: 'Perfil',
      icon: '🛡️',
      desc: 'Despierta a los Guardianes de las 7 Virtudes Maestras. Mérito innegociable que se forja únicamente con esfuerzo verificado.',
      badge: 'Identidad & Virtudes',
      color: 'from-amber-500/20 to-yellow-500/10 border-amber-500/40 text-amber-300'
    },
    {
      id: 'p6',
      number: '06',
      title: 'Tienda',
      icon: '🪙',
      desc: 'Canjea Pro Coins ganadas por foco real en cronómetros visuales únicos (Reloj de Arena, Llama, Fases Lunares) y paisajes sonoros.',
      badge: 'Economía Ética',
      color: 'from-orange-500/20 to-amber-500/10 border-orange-500/40 text-orange-300'
    },
    {
      id: 'p7',
      number: '07',
      title: 'Ajustes',
      icon: '⚙️',
      desc: 'Personalización de duraciones, campana armónica tibetana, Screen Wake Lock y privacidad total de cuenta.',
      badge: 'Control Total',
      color: 'from-slate-400/20 to-cyan-950/20 border-slate-600/40 text-slate-300'
    }
  ];
}
