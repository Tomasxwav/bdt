/**
 * Mensajes motivacionales (con humor) según el avance de pago del deudor.
 * Funciones puras: fáciles de probar y de ajustar el tono.
 */

export type MotivationTier =
  | "none"
  | "start"
  | "warming"
  | "quarter"
  | "half"
  | "three-quarters"
  | "almost"
  | "settled";

export type Motivation = {
  tier: MotivationTier;
  title: string;
  message: string;
  /** Aviso extra cuando hay alguna deuda vencida */
  overdueNote: string | null;
};

const MESSAGES: Record<MotivationTier, { title: string; message: string }> = {
  none: {
    title: "Cuenta en ceros",
    message: "No le debes nada a Tomás. ¿Seguro que este es tu link?",
  },
  start: {
    title: "Todo gran viaje empieza con un abono",
    message: "El primero es el más difícil. Tomás cree en ti (más o menos).",
  },
  warming: {
    title: "¡Ya arrancaste!",
    message: "Tomás ya no te ve feo en las reuniones.",
  },
  quarter: {
    title: "Un cuarto del camino",
    message: "Tomás ya contesta tus memes. Sigue así.",
  },
  half: {
    title: "Ya vas a la mitad",
    message: "Tomás ya te está volviendo a hablar.",
  },
  "three-quarters": {
    title: "Tres cuartos, nada mal",
    message: "Tomás ya está pensando en invitarte unos tacos.",
  },
  almost: {
    title: "Ya casi, ya casi",
    message: "Huele a libertad financiera. Un empujoncito más.",
  },
  settled: {
    title: "¡Deuda liquidada!",
    message: "Eres oficialmente cliente preferente de BDT. Tomás te quiere (otra vez).",
  },
};

export function motivationTier(progressPct: number, settled: boolean, hasDebts: boolean): MotivationTier {
  if (!hasDebts) return "none";
  if (settled || progressPct >= 100) return "settled";
  if (progressPct >= 90) return "almost";
  if (progressPct >= 75) return "three-quarters";
  if (progressPct >= 50) return "half";
  if (progressPct >= 25) return "quarter";
  if (progressPct > 0) return "warming";
  return "start";
}

export function getMotivation(input: {
  progressPct: number;
  settled: boolean;
  hasDebts: boolean;
  overdueDebts: number;
}): Motivation {
  const tier = motivationTier(input.progressPct, input.settled, input.hasDebts);
  const overdueNote =
    tier !== "settled" && tier !== "none" && input.overdueDebts > 0
      ? input.overdueDebts === 1
        ? "Tienes una deuda vencida. Tomás no dice nada, pero lo piensa."
        : `Tienes ${input.overdueDebts} deudas vencidas. Tomás no dice nada, pero lo piensa.`
      : null;
  return { tier, ...MESSAGES[tier], overdueNote };
}
