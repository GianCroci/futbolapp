import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  FileBarChart,
  FileText,
  Goal,
  HeartPulse,
  LineChart,
  Map,
  MessageSquare,
  User,
  Users,
} from 'lucide-react';
import { TrainingPreview } from './previews/TrainingPreview';
import { FormationPreview } from './previews/FormationPreview';
import { InsightsPreview } from './previews/InsightsPreview';

/**
 * Single source of truth for ALL landing copy (es-AR, voseo — matches the
 * app's existing tone: "Administrá...", "Armá...").
 * Component markup must never inline its own user-facing strings.
 */

export interface LandingFeature {
  icon: LucideIcon;
  title: string;
  desc: string;
}

export interface LandingModule {
  id: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  eyebrow: string;
  features: LandingFeature[];
  preview: FC;
  previewTitle: string;
  previewNote: string;
}

export const landingCopy = {
  brand: 'FutbolApp',
  navigation: { label: 'Navegación principal', start: 'Cómo empezar' },
  hero: {
    title: 'Tu idea de juego.',
    emphasis: 'Tu equipo en orden.',
    subtitle:
      'Del plantel a la cancha: organizá jugadores, prepará tu once y diseñá cada entrenamiento en un mismo espacio.',
    kicker: 'El espacio de trabajo de tu equipo',
    cta: 'Iniciar sesión',
    note: 'Entrá a tu cuenta o registrate para empezar.',
    explore: 'Conocé las herramientas',
    error: 'No pudimos iniciar sesión. Probá de nuevo.',
  },
  workspace: {
    label: 'Tu pizarra de equipo',
    example: 'Vista ilustrativa · Datos ficticios',
    team: 'Club del Barrio',
    category: 'Primera · Equipo de ejemplo',
    formation: 'Once inicial',
    formationNote: 'Ubicá a tus jugadores, elegí un esquema y guardá la formación.',
    roster: '18 jugadores',
    rosterNote: 'Un plantel con nombres, posiciones y dorsales.',
    match: 'Barrio vs. Unión',
    matchNote: 'Tu próximo partido, dentro del fixture.',
    disclaimer: 'Este es un ejemplo de lo que podés organizar. Tu cuenta empieza con tus propios equipos y datos.',
  },
  start: {
    title: '¿Qué te espera al entrar?',
    desc: 'Un espacio para armar a tu medida. En tu primera visita vas a encontrar el panel de equipos, listo para crear el tuyo.',
    steps: [
      { title: 'Iniciá sesión o registrate', desc: 'Accedé a tu cuenta para abrir tu panel de equipos.' },
      { title: 'Creá tu primer equipo', desc: 'Dale un nombre y empezá a organizar su plantel.' },
      { title: 'Sumá jugadores y armá el once', desc: 'Cargá sus datos y posiciones. Después, elegí un esquema y guardá tu primera formación.' },
    ],
    training: '¿Querés empezar por una práctica? Entrenamientos tiene su propio espacio y podés usarlo sin crear un equipo.',
  },
  closing: {
    kicker: 'De la idea a la cancha',
    title: 'Empezá por tu próximo equipo.',
    desc: 'Creá el plantel, prepará una formación y construí tu forma de trabajar, práctica a práctica.',
  },
  footer: {
    copyright: (year: number) => `© ${year} FutbolApp`,
  },
} as const;

const trainingModule: LandingModule =
  {
    id: 'entrenamientos',
    icon: ClipboardList,
    title: 'Entrenamientos',
    eyebrow: 'Planificación',
    desc: 'Planificá cada práctica con diagramas tácticos, ejercicios reutilizables y etapas claras.',
    features: [
      {
        icon: CalendarDays,
        title: 'Sesiones de entrenamiento',
        desc: 'Organizá cada práctica con etapas, ejercicios y objetivos.',
      },
      {
        icon: Map,
        title: 'Diagramas de campo',
        desc: 'Dibujá jugadas en la cancha con múltiples diagramas por sesión.',
      },
      {
        icon: FileText,
        title: 'Plantillas de ejercicios',
        desc: 'Guardá y reutilizá tus ejercicios favoritos en un toque.',
      },
    ],
    preview: TrainingPreview,
    previewTitle: 'Pizarra de entrenamiento',
    previewNote: 'Una práctica, varias etapas. Dibujá cada ejercicio y reutilizá tus plantillas.',
  };

export const MODULES: LandingModule[] = [
  {
    id: 'equipo-y-formaciones',
    icon: Users,
    title: 'El plantel y tu próximo once.',
    eyebrow: 'Equipo y formaciones',
    desc: 'Conocé con quién contás y llevá tu idea de juego a una formación. El equipo, los partidos y las lesiones, en su lugar.',
    features: [
      {
        icon: Goal,
        title: 'Formaciones',
        desc: 'Arrastrá jugadores a la cancha, elegí un esquema y organizá titulares y suplentes.',
      },
      {
        icon: User,
        title: 'Jugadores',
        desc: 'Cargá tu plantel con datos y posiciones.',
      },
      {
        icon: CalendarDays,
        title: 'Fixture',
        desc: 'Seguí los partidos del torneo y sus resultados.',
      },
      {
        icon: HeartPulse,
        title: 'Lesiones',
        desc: 'Llevá el seguimiento de tus jugadores lesionados.',
      },
    ],
    preview: FormationPreview,
    previewTitle: 'Formación de equipo',
    previewNote: 'Del esquema al partido: guardá tu formación y registrá eventos y sustituciones.',
  },
  trainingModule,
  {
    id: 'datos-e-ia',
    icon: LineChart,
    title: 'Más contexto para decidir.',
    eyebrow: 'Análisis',
    desc: 'Revisá las estadísticas del equipo a partir de los datos que registrás y llevá tu formación a la cancha.',
    features: [
      {
        icon: BarChart3,
        title: 'Estadísticas',
        desc: 'Consultá gráficos y tablas para comparar el rendimiento de tus jugadores.',
      },
      {
        icon: MessageSquare,
        title: 'Análisis con IA',
        desc: 'Hacé preguntas sobre los datos de tu equipo. Requiere que el servicio de IA esté configurado.',
      },
      {
        icon: FileBarChart,
        title: 'Tu formación en PDF',
        desc: 'Exportá la formación para imprimirla o compartirla con tu cuerpo técnico.',
      },
    ],
    preview: InsightsPreview,
    previewTitle: 'Lectura del rendimiento',
    previewNote: 'Los gráficos muestran el rendimiento registrado; las consultas con IA dependen de la configuración del servicio.',
  },
];
