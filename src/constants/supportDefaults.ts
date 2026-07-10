// Defaults de suporte espelhando o Bambu Studio.
// Bambu threshold = 30° da horizontal → 60° da vertical na nossa heurística.
// Suportes desligados por padrão no Bambu → usamos 'auto' (liga só se houver overhang detectado).

export const SUPPORT_DEFAULTS = {
  /** Ângulo de overhang de-vertical (60° == 30° da horizontal, padrão Bambu). */
  overhangAngleDeg: 60,
  /** Densidade do corpo de suporte (%). Derivado de line_width/spacing (0.42/2.5 ≈ 17%). */
  supportDensityPct: 17,
  /** Modo de projeção da coluna de suporte. */
  projectMode: 'surface' as 'base' | 'surface',
  /** 'auto' liga se needsSupport; 'on'/'off' forçam. */
  supportsEnabled: 'auto' as 'auto' | 'on' | 'off',
};
