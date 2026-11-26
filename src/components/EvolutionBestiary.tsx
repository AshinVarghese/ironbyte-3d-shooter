import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { MONSTER_EVOLUTIONS, getEvolutionForWave } from '../../shared/protocol';
import type { MonsterEvolutionStage, PlayerProfileStats } from '../../shared/protocol';

interface EvolutionBestiaryProps {
  profile: PlayerProfileStats | null;
}

interface StageIntel {
  stage: MonsterEvolutionStage;
  newMorphology: string[];
  adaptations: string[];
  countermeasure: string;
  bossAvailable: boolean;
}

const STAGE_MORPHOLOGY: Record<number, { morphology: string[]; countermeasure: string }> = {
  1: {
    morphology: [
      'Flayed skeletal ribcage & pulsing wet heart',
      '6 crimson arachnid eyes & 12-fang unhinging jaw',
      '3-talon bloodied bone claws & 2 shadow tendrils',
    ],
    countermeasure:
      'Keep moving and snipe the pale skull before packs flank you. High watchtowers give clean sightlines.',
  },
  2: {
    morphology: [
      'Venom-emerald armored chitin carapace',
      '6 sweeping serrated dorsal fin-blades',
      'Giant twin praying-mantis scythes & cheek tusks',
    ],
    countermeasure:
      'Their elongated mantis scythes hit fast in close quarters—use Frost Pylons, jump pads, or sniper blinds.',
  },
  3: {
    morphology: [
      'Towering 3-segment swept demon ram-horns',
      'Molten-orange spiked siege pauldrons & gauntlets',
      'Whipping spiked bone stinger tail & 8 hellfire eyes',
    ],
    countermeasure:
      'Breachers smash wood & brick cover. Fortify key choke walls to Reinforced Steel [E] and shatter Boss crystals.',
  },
  4: {
    morphology: [
      '4 ripping arms (lower rib-claws) & quad mandibles',
      '6 pulsing radioactive cyan plasma pustule sacs',
      '6 writhing necrotic tendrils & acid plasma spit',
    ],
    countermeasure:
      'Engage from elevated sniper towers or pillbox blinds—their plasma sacs detonate violently on death.',
  },
  5: {
    morphology: [
      'Towering skeletal bat-wings with crimson membranes',
      'Floating rotating 7-spike hellfire bone halo crown',
      '4 gilded scythe-arms, 10 scarlet eyes & spiked tail',
    ],
    countermeasure:
      'Save Overdrive [Q] for Blood-Moon waves, jump [Space] when Boss slam rings expand, and snipe from cover.',
  },
};

function buildStageIntel(stage: MonsterEvolutionStage): StageIntel {
  const baseKey = Math.min(5, Math.max(1, stage.tier));
  const extra = STAGE_MORPHOLOGY[baseKey] || STAGE_MORPHOLOGY[5];
  const adaptations: string[] = ['Pack Lunge Pursuit'];
  if (stage.tier >= 2) adaptations.push('Chitin Speed Surge');
  if (stage.canBreachCover) adaptations.push('Destructible Cover Breaching');
  if (stage.canSpitPlasma) adaptations.push('Ranged Plasma Spit');
  if (stage.volatileBurst) adaptations.push('Volatile Death Eruption');
  if (stage.tier >= 5) adaptations.push('Blood-Moon Frenzy Aura');
  if (stage.tier > 5) {
    adaptations.push(`Hyper-Mutation +${(stage.tier - 5) * 28}% Vitality`);
  }

  return {
    stage,
    newMorphology:
      stage.tier > 5
        ? ['Overcharged apex plating', 'Hyper-dense magma core', 'Reinforced golden crest']
        : extra.morphology,
    adaptations,
    countermeasure: extra.countermeasure,
    bossAvailable: stage.tier >= 3,
  };
}

/**
 * Detailed horror pixel-art SVG specimen renderer 1:1 faithful to src/game/models.ts buildMonsterModel()
 */
const StalkerSpecimenSvg: React.FC<{
  stage: MonsterEvolutionStage;
  locked: boolean;
  bossVariant: boolean;
}> = ({ stage, locked, bossVariant }) => {
  const tier = stage.tier;
  const body = locked ? '#141820' : stage.bodyColor;
  const bodyShade = locked ? '#0B0E14' : '#09070D';
  const accent = locked ? '#222936' : stage.accentColor;
  const eye = locked ? '#525A6B' : stage.eyeColor;
  const flesh = locked ? '#1A1E28' : tier === 4 ? '#581C87' : '#7F1D1D';
  const bloodTip = locked ? '#1E2430' : tier === 2 ? '#059669' : tier === 4 ? '#A21CAF' : '#991B1B';
  const bone = locked ? '#262E3D' : tier >= 5 ? '#F3C669' : tier === 2 ? '#CFDCC4' : '#DDD4C6';
  const boneDark = locked ? '#181E29' : tier >= 5 ? '#B47A1E' : '#9A9082';
  const crystal = '#38BDF8';
  const crystalHi = '#E0F2FE';

  const rawScale = Math.min(1.58, stage.scale * (bossVariant && !locked ? 1.14 : 1.0));
  const normScale = 0.68 + ((rawScale - 1.04) / 0.65) * 0.3;

  return (
    <svg
      viewBox="0 0 240 230"
      className="w-full h-full max-h-[260px]"
      shapeRendering="crispEdges"
      role="img"
      aria-label={locked ? `Unencountered Wave ${tier} Stalker silhouette` : `${stage.name} horror specimen`}
    >
      <defs>
        <pattern id={`grid_${tier}_${bossVariant ? 'b' : 's'}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        </pattern>
        <radialGradient id={`aura_${tier}`} cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor={locked ? '#1E293B' : accent} stopOpacity={locked ? '0.08' : '0.24'} />
          <stop offset="100%" stopColor="#090B10" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="240" height="230" fill="#090B10" />
      <rect x="0" y="0" width="240" height="230" fill={`url(#grid_${tier}_${bossVariant ? 'b' : 's'})`} />
      <rect x="0" y="0" width="240" height="230" fill={`url(#aura_${tier})`} />

      {/* Ground baseline + elevation ruler */}
      <line x1="14" y1="204" x2="226" y2="204" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <line x1="18" y1="30" x2="18" y2="204" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      {[204, 162, 120, 78, 36].map((y, idx) => (
        <g key={y}>
          <line x1="14" y1={y} x2="22" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <text x="25" y={y + 3} fill="#6E7480" fontFamily="IBM Plex Mono, monospace" fontSize="8">
            {idx}m
          </text>
        </g>
      ))}

      {/* 1.8m Operator Scale Reference */}
      <g opacity="0.22">
        <rect x="198" y="144" width="11" height="11" fill="#94A3B8" />
        <rect x="195" y="156" width="17" height="23" fill="#94A3B8" />
        <rect x="196" y="179" width="5" height="25" fill="#94A3B8" />
        <rect x="206" y="179" width="5" height="25" fill="#94A3B8" />
        <text x="188" y="216" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace" fontSize="7">
          OP 1.8m
        </text>
      </g>

      {/* Boss Ground-Slam Shockwave Ring */}
      {bossVariant && !locked && (
        <g>
          <rect x="44" y="199" width="144" height="10" fill="rgba(239, 68, 68, 0.18)" />
          <rect x="44" y="199" width="144" height="2" fill="#EF4444" />
          <rect x="44" y="207" width="144" height="2" fill="#EF4444" />
          <rect x="44" y="199" width="3" height="10" fill="#EF4444" />
          <rect x="185" y="199" width="3" height="10" fill="#EF4444" />
        </g>
      )}

      {/* Ground Shadow */}
      <rect x="76" y="201" width="84" height="5" fill="rgba(0,0,0,0.72)" />

      {/* Scaled Horror Specimen anchored at (118, 203) */}
      <g transform={`translate(118, 203) scale(${normScale}) translate(-118, -203)`}>
        {/* TIER 5+ (or Tier 4+ Boss): TOWERING SKELETAL BAT-WINGS WITH CRIMSON MEMBRANES */}
        {(tier >= 5 || (bossVariant && tier >= 4)) && (
          <g>
            {/* Left Wing Membrane & Skeletal Bone Ribs */}
            <polygon points="94,100 32,46 18,128 56,120 74,132 94,122" fill={locked ? '#131720' : '#4C0519'} opacity="0.92" />
            <polygon points="96,102 34,48 40,56 96,108" fill={bone} />
            <polygon points="34,48 18,128 24,124 39,54" fill={bone} />
            <polygon points="36,54 50,124 55,120 42,58" fill={boneDark} />
            <polygon points="40,58 72,130 76,125 46,62" fill={boneDark} />
            <polygon points="32,46 24,34 39,43" fill={bloodTip} />

            {/* Right Wing Membrane & Skeletal Bone Ribs */}
            <polygon points="142,100 204,46 218,128 180,120 162,132 142,122" fill={locked ? '#131720' : '#4C0519'} opacity="0.92" />
            <polygon points="140,102 202,48 196,56 140,108" fill={bone} />
            <polygon points="202,48 218,128 212,124 197,54" fill={bone} />
            <polygon points="200,54 186,124 181,120 194,58" fill={boneDark} />
            <polygon points="196,58 164,130 160,125 190,62" fill={boneDark} />
            <polygon points="204,46 212,34 197,43" fill={bloodTip} />
          </g>
        )}

        {/* TIER 3+: WHIPPING SPIKED BONE TAIL curving behind pelvis */}
        {(tier >= 3 || bossVariant) && (
          <g>
            <polygon points="124,150 156,158 176,144 186,118 178,122 168,140 152,150 124,142" fill={body} />
            <polygon points="154,149 160,138 164,148" fill={bone} />
            <polygon points="169,139 175,126 177,138" fill={bone} />
            <polygon points="186,118 198,98 178,116" fill={bloodTip} />
          </g>
        )}

        {/* WRITHING ELDRITCH BACK TENDRILS (2 whips T1-T3; 6 tentacles T4-T5+!) */}
        <g>
          {/* Upper pair (all tiers) */}
          <polygon points="94,106 66,86 52,62 60,64 72,82 96,100" fill={body} />
          <polygon points="52,62 42,46 59,58" fill={bloodTip} />
          <polygon points="142,106 170,86 184,62 176,64 164,82 140,100" fill={body} />
          <polygon points="184,62 194,46 177,58" fill={bloodTip} />

          {/* 4 Extra Tentacles on Tier 4+ / Boss */}
          {(tier >= 4 || bossVariant) && (
            <g>
              <polygon points="92,118 58,108 40,94 46,90 64,102 94,112" fill={accent} />
              <polygon points="40,94 26,86 44,88" fill={eye} />
              <polygon points="144,118 178,108 196,94 190,90 172,102 142,112" fill={accent} />
              <polygon points="196,94 210,86 192,88" fill={eye} />

              <polygon points="92,130 62,132 42,124 46,118 65,126 94,124" fill={bodyShade} />
              <polygon points="42,124 28,122 44,117" fill={eye} />
              <polygon points="144,130 174,132 194,124 190,118 171,126 142,124" fill={bodyShade} />
              <polygon points="194,124 208,122 192,117" fill={eye} />
            </g>
          )}
        </g>

        {/* DORSAL SPINE CREST (4 small bone spikes T1; 6 huge serrated fin-blades T2+!) */}
        <g>
          {tier >= 2 ? (
            <>
              <polygon points="118,52 110,84 126,84" fill={tier >= 4 ? eye : accent} />
              <polygon points="104,60 98,88 112,88" fill={bone} />
              <polygon points="132,60 124,88 138,88" fill={bone} />
              <polygon points="92,70 88,94 102,94" fill={accent} />
              <polygon points="144,70 134,94 148,94" fill={accent} />
            </>
          ) : (
            <>
              <polygon points="118,68 113,86 123,86" fill={bone} />
              <polygon points="107,74 103,89 112,89" fill={accent} />
              <polygon points="129,74 124,89 133,89" fill={accent} />
            </>
          )}
        </g>

        {/* REVERSE-JOINTED DIGITIGRADE LEGS + KNEE SPURS + 3-TALON FEET */}
        <g>
          {/* Left Leg */}
          <polygon points="98,148 84,168 94,174 106,152" fill={body} />
          <polygon points="84,168 74,162 86,174" fill={tier >= 2 ? accent : bone} />
          <polygon points="86,170 92,196 100,196 95,170" fill={body} />
          <rect x="97" y="172" width="4" height="22" fill={flesh} />
          {tier >= 2 && <polygon points="84,172 80,194 87,192 89,174" fill={bone} />}
          {/* 3 Left Talons */}
          <polygon points="88,195 76,203 90,203" fill={bone} />
          <polygon points="94,195 88,204 98,204" fill={bone} />
          <polygon points="100,195 106,203 96,203" fill={boneDark} />

          {/* Right Leg */}
          <polygon points="138,148 152,168 142,174 130,152" fill={body} />
          <polygon points="152,168 162,162 150,174" fill={tier >= 2 ? accent : bone} />
          <polygon points="150,170 144,196 136,196 141,170" fill={body} />
          <rect x="135" y="172" width="4" height="22" fill={flesh} />
          {tier >= 2 && <polygon points="152,172 156,194 149,192 147,174" fill={bone} />}
          {/* 3 Right Talons */}
          <polygon points="148,195 160,203 146,203" fill={bone} />
          <polygon points="142,195 148,204 138,204" fill={bone} />
          <polygon points="136,195 130,203 140,203" fill={boneDark} />
        </g>

        {/* EMACIATED BLOODY WAIST + HUNCHED TORSO + EXPOSED 6-RIB CAGE & PULSING ORGAN CORE */}
        <rect x="104" y="142" width="28" height="14" fill={body} />
        <rect x="109" y="128" width="18" height="18" fill={flesh} />
        <rect x={tier >= 3 ? 86 : 92} y="92" width={tier >= 3 ? 64 : 52} height="42" fill={body} />
        <rect x={tier >= 3 ? 86 : 92} y="92" width="7" height="42" fill={bodyShade} />
        <rect x={tier >= 3 ? 143 : 137} y="92" width="7" height="42" fill={bodyShade} />

        {/* Tier 2-3 Armored Chitin / Molten Carapace Chest Plates */}
        {tier >= 2 && (
          <g>
            <rect x={tier >= 3 ? 84 : 90} y="92" width={tier >= 3 ? 68 : 56} height="9" fill={accent} opacity="0.88" />
            <rect x={tier >= 3 ? 90 : 95} y="103" width={tier >= 3 ? 56 : 46} height="6" fill={accent} opacity="0.65" />
          </g>
        )}

        {/* Exposed Pulsing Wet Organ / Plasma Heart */}
        <polygon
          points="118,104 128,116 118,131 108,116"
          fill={tier >= 4 ? eye : tier >= 3 ? accent : flesh}
        />
        {!locked && <rect x="115" y="112" width="6" height="8" fill="#FFFFFF" opacity="0.55" />}

        {/* 6 Curved Jagged Skeletal Ribs enclosing the Heart */}
        {[106, 115, 124].map((ry, i) => (
          <g key={ry}>
            <polygon points={`${93 + i * 2},${ry} ${112 - i},${ry + 3} ${108 - i},${ry + 6} ${93 + i * 2},${ry + 4}`} fill={bone} />
            <polygon points={`${143 - i * 2},${ry} ${124 + i},${ry + 3} ${128 + i},${ry + 6} ${143 - i * 2},${ry + 4}`} fill={bone} />
          </g>
        ))}

        {/* TIER 4+ SECONDARY LOWER RIB-CLAW ARMS (4 ARMS TOTAL!) */}
        {(tier >= 4 || bossVariant) && (
          <g>
            <polygon points="94,126 76,138 66,154 73,156 82,142 96,132" fill={flesh} />
            <polygon points="66,154 56,170 71,158" fill={bone} />
            <polygon points="142,126 160,138 170,154 163,156 154,142 140,132" fill={flesh} />
            <polygon points="170,154 180,170 165,158" fill={bone} />
          </g>
        )}

        {/* TIER 3+: MASSIVE SPIKED SIEGE SHOULDER PAULDRONS */}
        {(tier >= 3 || bossVariant) && (
          <g>
            <polygon points="66,90 94,88 94,108 70,108" fill={accent} />
            <polygon points="74,89 64,68 82,88" fill={bone} />
            <polygon points="84,88 82,72 91,88" fill={boneDark} />

            <polygon points="170,90 142,88 142,108 166,108" fill={accent} />
            <polygon points="162,89 172,68 154,88" fill={bone} />
            <polygon points="152,88 154,72 145,88" fill={boneDark} />
          </g>
        )}

        {/* TIER 4+: 6 PULSING RADIOACTIVE PLASMA PUSTULE SACS */}
        {tier >= 4 && (
          <g>
            {[
              [80, 88, 9],
              [156, 88, 9],
              [96, 98, 7],
              [140, 98, 7],
              [106, 134, 6],
              [130, 134, 6],
            ].map(([sx, sy, sr], idx) => (
              <g key={idx}>
                <polygon
                  points={`${sx},${sy - sr} ${sx + sr},${sy} ${sx},${sy + sr} ${sx - sr},${sy}`}
                  fill={locked ? '#263042' : eye}
                />
                {!locked && (
                  <rect x={sx - 2} y={sy - 2} width="4" height="4" fill="#FFFFFF" opacity="0.8" />
                )}
              </g>
            ))}
          </g>
        )}

        {/* GROTESQUELY LONG PRIMARY PREDATOR ARMS + TIER-SPECIFIC SCYTHES / SIEGE GAUNTLETS */}
        <g>
          {/* Left Upper & Flayed Forearm */}
          <polygon points="90,100 72,130 82,134 96,106" fill={body} />
          <polygon points="72,130 62,126 74,136" fill={bone} />
          <polygon points="72,132 62,162 72,165 81,134" fill={flesh} />

          {/* Right Upper & Flayed Forearm */}
          <polygon points="146,100 164,130 154,134 140,106" fill={body} />
          <polygon points="164,130 174,126 162,136" fill={bone} />
          <polygon points="164,132 174,162 164,165 155,134" fill={flesh} />

          {/* Tier 3+: Spiked Siege Gauntlets */}
          {tier >= 3 && (
            <g>
              <rect x="58" y="144" width="16" height="20" fill={tier >= 5 ? accent : body} />
              <polygon points="58,148 48,144 58,153" fill={bone} />
              <polygon points="58,156 48,155 58,161" fill={bone} />
              <rect x="162" y="144" width="16" height="20" fill={tier >= 5 ? accent : body} />
              <polygon points="178,148 188,144 178,153" fill={bone} />
              <polygon points="178,156 188,155 178,161" fill={bone} />
            </g>
          )}

          {/* Tier 2 (Razor Mantis) & Tier 5 (Apex Dreadlord): GIANT CURVED MANTIS SCYTHE BLADES! */}
          {(tier === 2 || tier >= 5) && (
            <g>
              <polygon points="62,160 32,188 46,198 69,165" fill={tier >= 5 ? bone : accent} />
              <polygon points="32,188 22,202 46,198" fill={bloodTip} />
              <polygon points="174,160 204,188 190,198 167,165" fill={tier >= 5 ? bone : accent} />
              <polygon points="204,188 214,202 190,198" fill={bloodTip} />
            </g>
          )}

          {/* 3 Long Blood-Dipped Bone Talons per hand */}
          <polygon points="62,163 50,190 58,190 66,164" fill={bone} />
          <polygon points="66,164 60,194 67,194 70,165" fill={bloodTip} />
          <polygon points="70,164 70,188 76,188 73,164" fill={bone} />

          <polygon points="174,163 186,190 178,190 170,164" fill={bone} />
          <polygon points="170,164 176,194 169,194 166,165" fill={bloodTip} />
          <polygon points="166,164 166,188 160,188 163,164" fill={bone} />
        </g>

        {/* TIER 5+: FLOATING ROTATING HELLFIRE BONE HALO CROWN behind skull */}
        {tier >= 5 && (
          <g>
            <circle cx="118" cy="54" r="24" fill="none" stroke={accent} strokeWidth="3" />
            {[0, 51, 102, 154, 205, 257, 308].map((deg, i) => {
              const rad = (deg * Math.PI) / 180;
              const x1 = 118 + Math.cos(rad) * 23;
              const y1 = 54 + Math.sin(rad) * 23;
              const x2 = 118 + Math.cos(rad) * 35;
              const y2 = 54 + Math.sin(rad) * 35;
              const px = -Math.sin(rad) * 3.5;
              const py = Math.cos(rad) * 3.5;
              return (
                <polygon
                  key={deg}
                  points={`${x1 - px},${y1 - py} ${x2},${y2} ${x1 + px},${y1 + py}`}
                  fill={i % 2 === 0 ? eye : bone}
                />
              );
            })}
          </g>
        )}

        {/* ELONGATED FLAYED SKULL, ARACHNID EYE CLUSTER, 12 NEEDLE FANGS & FLARING MANDIBLES */}
        <g>
          {/* Dark hood & Pale Skull Cranium */}
          <rect x="97" y="58" width="42" height="30" fill={body} />
          <rect x="100" y="61" width="36" height="27" fill={bone} />
          {/* Overhanging sinister brow */}
          <rect x="96" y="62" width="44" height="6" fill={body} />
          {/* Deep pitch-black sunken eye hollows */}
          <rect x="101" y="68" width="34" height="11" fill="#030205" />
          {/* Gaping black fanged mouth pit & wet crimson throat */}
          <rect x="103" y="81" width="30" height="17" fill="#030205" />
          <rect x="107" y="86" width="22" height="8" fill={flesh} />

          {/* Lower Unhinging Jaw Bone */}
          <rect x="102" y="96" width="32" height="7" fill={bone} />
          <rect x="106" y="102" width="24" height="4" fill={flesh} />

          {/* 6 Upper & 6 Lower Needle Fangs! */}
          {[105, 110, 115, 121, 126, 131].map((fx, fi) => (
            <g key={fx}>
              <polygon
                points={`${fx - 2},81 ${fx},${fi === 0 || fi === 5 ? 91 : 88} ${fx + 2},81`}
                fill={fi === 0 || fi === 5 ? bone : bloodTip}
              />
              <polygon
                points={`${fx - 2},96 ${fx},${fi === 0 || fi === 5 ? 87 : 90} ${fx + 2},96`}
                fill={bone}
              />
            </g>
          ))}

          {/* 6 -> 8 -> 10 Glowing Arachnid Eyes! */}
          <rect x="106" y="72" width="6" height="5" fill={eye} />
          <rect x="124" y="72" width="6" height="5" fill={eye} />
          <rect x="102" y="69" width="3" height="3" fill={eye} />
          <rect x="131" y="69" width="3" height="3" fill={eye} />
          <rect x="113" y="70" width="3" height="3" fill={eye} />
          <rect x="120" y="70" width="3" height="3" fill={eye} />
          {(tier >= 3 || bossVariant) && (
            <>
              <rect x="109" y="66" width="3" height="3" fill={eye} />
              <rect x="124" y="66" width="3" height="3" fill={eye} />
            </>
          )}
          {(tier >= 5 || bossVariant) && (
            <>
              <rect x="116" y="64" width="4" height="4" fill={eye} />
              <rect x="117" y="73" width="2" height="2" fill={eye} />
            </>
          )}
          {!locked && (
            <>
              <rect x="108" y="73" width="2" height="2" fill="#FFFFFF" />
              <rect x="126" y="73" width="2" height="2" fill="#FFFFFF" />
            </>
          )}

          {/* Split Cheek Mandibles (Quad Pincers on Tier 4+!) */}
          <polygon points="100,84 86,88 80,98 92,94 102,91" fill={bone} />
          <polygon points="136,84 150,88 156,98 144,94 134,91" fill={bone} />
          {tier >= 4 && (
            <>
              <polygon points="99,76 82,72 76,80 91,82" fill={accent} />
              <polygon points="137,76 154,72 160,80 145,82" fill={accent} />
            </>
          )}

          {/* Tier 2 (Razor Mantis): Twin Forward Bone Cheek Tusks */}
          {tier === 2 && (
            <>
              <polygon points="98,80 84,84 96,88" fill={bone} />
              <polygon points="138,80 152,84 140,88" fill={bone} />
            </>
          )}

          {/* Tier 3+: Towering Curled 3-Segment Demon Ram-Horns + Brow Spikes */}
          {(tier >= 3 || bossVariant) && (
            <g>
              {/* Left Horn */}
              <polygon points="101,62 84,48 76,26 86,32 94,44 106,58" fill={bone} />
              <polygon points="76,26 86,16 86,32" fill={bloodTip} />
              <polygon points="104,61 97,50 108,58" fill={accent} />
              {/* Right Horn */}
              <polygon points="135,62 152,48 160,26 150,32 142,44 130,58" fill={bone} />
              <polygon points="160,26 150,16 150,32" fill={bloodTip} />
              <polygon points="132,61 139,50 128,58" fill={accent} />
            </g>
          )}
        </g>

        {/* BOSS VARIANT: 3 Orbiting Cyan Crystal Weakpoints + Twin Dorsal Crystal Spires */}
        {bossVariant && !locked && (
          <g>
            {/* Dorsal Crystal Spires */}
            <polygon points="92,90 80,62 98,84" fill={crystal} />
            <polygon points="144,90 156,62 138,84" fill={crystal} />
            {/* Left Shoulder Crystal */}
            <polygon points="52,78 63,90 52,102 41,90" fill={crystal} />
            <rect x="50" y="86" width="4" height="7" fill={crystalHi} />
            {/* Right Shoulder Crystal */}
            <polygon points="184,78 195,90 184,102 173,90" fill={crystal} />
            <rect x="182" y="86" width="4" height="7" fill={crystalHi} />
            {/* Crown Crystal */}
            <polygon points="118,12 129,25 118,38 107,25" fill={crystal} />
            <rect x="116" y="21" width="4" height="8" fill={crystalHi} />
          </g>
        )}
      </g>

      {/* Locked overlay mark */}
      {locked && (
        <text
          x="120"
          y="130"
          textAnchor="middle"
          fill="#64748B"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="700"
          fontSize="16"
          letterSpacing="3"
        >
          UNSEEN
        </text>
      )}
    </svg>
  );
};

export const EvolutionBestiary: React.FC<EvolutionBestiaryProps> = ({ profile }) => {
  const maxEncounteredWave = Math.max(
    1,
    profile?.highestWave || 1,
    profile?.dailyBestWave || 0
  );

  // Core 5 stages + dynamic Hyper-Evolved Apex stage if player survived beyond Wave 5
  const stages = useMemo<StageIntel[]>(() => {
    const list = MONSTER_EVOLUTIONS.map((s) => buildStageIntel(s));
    if (maxEncounteredWave > 5) {
      list.push(buildStageIntel(getEvolutionForWave(maxEncounteredWave)));
    }
    return list;
  }, [maxEncounteredWave]);

  const encounteredCoreCount = Math.min(5, maxEncounteredWave);
  const [selectedTier, setSelectedTier] = useState<number>(encounteredCoreCount);
  const [bossMode, setBossMode] = useState<boolean>(false);

  const selected =
    stages.find((s) => s.stage.tier === selectedTier) || stages[0];
  const isLocked = selected.stage.tier > maxEncounteredWave;
  const showBoss = bossMode && selected.bossAvailable && !isLocked;

  const baseStage = MONSTER_EVOLUTIONS[0];
  const hpValue = showBoss
    ? Math.round(selected.stage.baseHp * 5.2)
    : selected.stage.baseHp;
  const speedValue = showBoss
    ? Number((selected.stage.speed * 0.88).toFixed(2))
    : selected.stage.speed;
  const dmgValue = showBoss
    ? Math.round(selected.stage.meleeDamage * 1.45)
    : selected.stage.meleeDamage;
  const scaleValue = showBoss
    ? Number((selected.stage.scale * 1.32).toFixed(2))
    : selected.stage.scale;

  const hpPctDelta = Math.round(((hpValue - baseStage.baseHp) / baseStage.baseHp) * 100);
  const spdPctDelta = Math.round(((speedValue - baseStage.speed) / baseStage.speed) * 100);
  const dmgPctDelta = Math.round(((dmgValue - baseStage.meleeDamage) / baseStage.meleeDamage) * 100);
  const scalePctDelta = Math.round(((scaleValue - baseStage.scale) / baseStage.scale) * 100);

  const statMaxHp = showBoss ? 2200 : Math.max(360, stages[stages.length - 1].stage.baseHp);

  return (
    <div className="space-y-6">
      {/* Species Header & Encounter Summary (Clean unboxed metadata) */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/12 pb-4">
        <div className="space-y-1">
          <div className="font-mono-tech text-xs text-[#989288] tabular-nums">
            Species: The Stalker · {encounteredCoreCount} / 5 Core Stages Logged · Highest Wave Reached: Wave {maxEncounteredWave}
          </div>
          <h3 className="font-display font-bold text-xl tracking-wide text-[#F2EFE9]">
            Stalker Evolution Bestiary
          </h3>
        </div>

        <div className="font-mono-tech text-xs text-[#B4AEA4] max-w-[44ch] text-left md:text-right">
          Every wave, surviving Stalkers mutate larger frames, harder chitin, and new siege abilities. Survive deeper waves to unlock full combat intel.
        </div>
      </div>

      {/* Stage Selector Strip (Interactive segmented buttons) */}
      <div
        className={`grid grid-cols-2 gap-2 ${
          stages.length > 5 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'
        }`}
      >
        {stages.map((entry) => {
          const locked = entry.stage.tier > maxEncounteredWave;
          const active = entry.stage.tier === selected.stage.tier;
          return (
            <button
              key={entry.stage.tier}
              type="button"
              onClick={() => {
                setSelectedTier(entry.stage.tier);
                if (entry.stage.tier < 3) setBossMode(false);
              }}
              className={`text-left px-3 py-2.5 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D2430] border-[#F59E0B] text-[#F2EFE9]'
                  : 'bg-[#0D1015] border-white/12 text-[#B4AEA4] hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between font-mono-tech text-[10px] tabular-nums">
                <span style={{ color: locked ? '#787F8C' : entry.stage.accentColor }} className="font-semibold">
                  Wave {entry.stage.tier}{entry.stage.tier === 5 && stages.length === 5 ? '+' : ''}
                </span>
                {locked ? (
                  <Lock className="w-3 h-3 text-[#787F8C]" />
                ) : (
                  <span className="text-[#58B368]">Logged</span>
                )}
              </div>
              <div className="font-display font-bold text-xs mt-1 truncate text-[#F2EFE9]">
                {locked ? 'Unseen Strain' : entry.stage.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Specimen Inspector (Balanced height) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Pixel Specimen Viewport */}
        <div className="lg:col-span-5 bg-[#0D1015] border border-white/14 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#989288]">
            <span>
              Stage {String(selected.stage.tier).padStart(2, '0')} · {showBoss ? 'Boss Specimen' : 'Field Specimen'}
            </span>
            <span className="tabular-nums text-[#D4CEC3]">
              {isLocked ? 'Scale ???' : `${scaleValue.toFixed(2)}x Scale`}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center py-1">
            <StalkerSpecimenSvg
              stage={selected.stage}
              locked={isLocked}
              bossVariant={showBoss}
            />
          </div>

          {selected.bossAvailable && !isLocked ? (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <span className="font-mono-tech text-[11px] text-[#989288]">Variant View</span>
              <div className="flex items-center bg-[#151A22] border border-white/12 p-0.5">
                <button
                  type="button"
                  onClick={() => setBossMode(false)}
                  className={`px-2.5 py-1 text-[11px] font-mono-tech cursor-pointer transition-colors whitespace-nowrap ${
                    !bossMode
                      ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                      : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setBossMode(true)}
                  className={`px-2.5 py-1 text-[11px] font-mono-tech cursor-pointer transition-colors whitespace-nowrap ${
                    bossMode
                      ? 'bg-[#EF4444] text-[#F2EFE9] font-bold'
                      : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                  }`}
                >
                  Boss Variant
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-2 border-t border-white/10 font-mono-tech text-[11px] text-[#8F897F]">
              {isLocked
                ? `Reach Wave ${selected.stage.tier} in any survival run to unlock telemetry.`
                : 'Boss variants begin spawning from Wave 3 onward.'}
            </div>
          )}
        </div>

        {/* Right: Stats, Adaptation Deltas & Tactical Intel */}
        <div className="lg:col-span-7 bg-[#0D1015] border border-white/14 p-5 flex flex-col justify-between gap-5">
          {isLocked ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
              <Lock className="w-8 h-8 text-[#787F8C]" />
              <div className="font-display font-bold text-xl text-[#F2EFE9]">
                Wave {selected.stage.tier} Mutation Unencountered
              </div>
              <p className="text-xs font-mono-tech text-[#989288] max-w-[40ch] leading-relaxed">
                This Stalker evolutionary stage has not been encountered by {profile?.callsign || 'your operator'} yet. Hold the fortress until Wave {selected.stage.tier} to log its anatomy, combat metrics, and weaknesses.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="font-mono-tech text-xs text-[#989288] tabular-nums">
                    Wave {selected.stage.tier} Evolution · {showBoss ? 'Crystal-Armored Siege Boss' : 'Standard Horde Strain'}
                  </div>
                  <div className="font-display font-bold text-2xl tracking-wide text-[#F2EFE9]">
                    {showBoss ? `ALPHA ${selected.stage.name}` : selected.stage.name}
                  </div>
                  <p className="text-xs text-[#C8C2B8] leading-relaxed">
                    {showBoss
                      ? 'Armored alpha mutation carrying 3 destructible Cyan Crystal Weakpoints (2.4x crit shatter) and a telegraphed ground-slam shockwave. Drops a Golden Relic (+120 Scrap, +25 Iron Credits).'
                      : selected.stage.subtitle}
                  </p>
                </div>

                {/* Combat Stat Bars with Evolution Deltas vs Wave 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 font-mono-tech text-xs tabular-nums">
                  {[
                    {
                      label: 'Vitality',
                      value: `${hpValue} HP`,
                      delta: selected.stage.tier > 1 || showBoss ? `+${hpPctDelta}% vs W1` : 'Baseline',
                      pct: Math.min(100, (hpValue / statMaxHp) * 100),
                      color: showBoss ? '#EF4444' : '#F59E0B',
                    },
                    {
                      label: 'Pursuit Speed',
                      value: `${speedValue.toFixed(2)} m/s`,
                      delta: spdPctDelta === 0 ? 'Baseline' : `${spdPctDelta > 0 ? '+' : ''}${spdPctDelta}% vs W1`,
                      pct: Math.min(100, (speedValue / 7.2) * 100),
                      color: '#38BDF8',
                    },
                    {
                      label: 'Melee Strike',
                      value: `${dmgValue} DMG`,
                      delta: selected.stage.tier > 1 || showBoss ? `+${dmgPctDelta}% vs W1` : 'Baseline',
                      pct: Math.min(100, (dmgValue / 58) * 100),
                      color: '#FB923C',
                    },
                    {
                      label: 'Body Scale',
                      value: `${scaleValue.toFixed(2)}x`,
                      delta: selected.stage.tier > 1 || showBoss ? `+${scalePctDelta}% mass` : 'Baseline',
                      pct: Math.min(100, (scaleValue / 1.95) * 100),
                      color: '#A855F7',
                    },
                  ].map((stat) => (
                    <div key={stat.label} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[#989288]">{stat.label}</span>
                        <span className="text-[#F2EFE9] font-bold">{stat.value}</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#151A22]">
                        <div
                          className="h-full transition-all duration-150"
                          style={{ width: `${stat.pct}%`, backgroundColor: stat.color }}
                        />
                      </div>
                      <div className="text-[10px] text-[#8F897F] text-right">{stat.delta}</div>
                    </div>
                  ))}
                </div>

                {/* Morphological Changes & Combat Adaptations (Clean unboxed lists) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-mono-tech text-[11px] font-semibold text-[#A8A298]">
                      Visual Mutations
                    </div>
                    <ul className="space-y-1 text-[#DCD6CC] font-mono-tech text-[11px]">
                      {selected.newMorphology.map((item) => (
                        <li key={item}>· {item}</li>
                      ))}
                      {showBoss && (
                        <>
                          <li className="text-[#38BDF8]">· 3 Orbiting Crystal Weakpoints</li>
                          <li className="text-[#EF4444]">· Ground-Slam Shockwave Ring</li>
                        </>
                      )}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-mono-tech text-[11px] font-semibold text-[#A8A298]">
                      Active Adaptations
                    </div>
                    <ul className="space-y-1 text-[#DCD6CC] font-mono-tech text-[11px]">
                      {selected.adaptations.map((item) => (
                        <li key={item}>· {item}</li>
                      ))}
                      {showBoss && (
                        <li className="text-[#F59E0B]">· Golden Relic Bounty Drop</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Tactical Countermeasure footer */}
              <div className="pt-3 border-t border-white/10 space-y-1">
                <div className="font-mono-tech text-[11px] font-semibold text-[#58B368]">
                  Tactical Countermeasure
                </div>
                <p className="text-xs text-[#C8C2B8] leading-relaxed">
                  {selected.countermeasure}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Adaptation Progression Matrix across Waves */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between font-mono-tech text-xs">
          <span className="font-semibold text-[#D4CEC3]">Adaptation Over Time</span>
          <span className="text-[#8F897F]">Click any stage row to inspect</span>
        </div>

        <div className="overflow-x-auto bg-[#0D1015] border border-white/12">
          <table className="w-full text-left font-mono-tech text-xs tabular-nums">
            <thead className="text-[#8F897F] border-b border-white/12">
              <tr>
                <th className="py-2 px-3 font-medium">Wave</th>
                <th className="py-2 px-3 font-medium">Evolution Stage</th>
                <th className="py-2 px-3 font-medium text-right">HP</th>
                <th className="py-2 px-3 font-medium text-right">Speed</th>
                <th className="py-2 px-3 font-medium text-right">Melee</th>
                <th className="py-2 px-3 font-medium text-right">Scale</th>
                <th className="py-2 px-3 font-medium">New Trait Unlocked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {stages.map((entry) => {
                const locked = entry.stage.tier > maxEncounteredWave;
                const active = entry.stage.tier === selected.stage.tier;
                const milestone =
                  entry.stage.tier === 1
                    ? 'Flayed Ribcage · Unhinging Maw'
                    : entry.stage.tier === 2
                    ? 'Venom Carapace · Giant Mantis Scythes'
                    : entry.stage.tier === 3
                    ? 'Demon Horns · Spiked Tail · Cover Breaching'
                    : entry.stage.tier === 4
                    ? '4 Arms · 6 Tentacles · Plasma Pustules'
                    : entry.stage.tier === 5
                    ? 'Skeletal Bat-Wings · Bone Halo Crown · Slams'
                    : `Hyper-Evolved +${(entry.stage.tier - 5) * 28}% HP`;

                return (
                  <tr
                    key={entry.stage.tier}
                    onClick={() => {
                      setSelectedTier(entry.stage.tier);
                      if (entry.stage.tier < 3) setBossMode(false);
                    }}
                    className={`cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#F59E0B]/12 text-[#F2EFE9]'
                        : locked
                        ? 'text-[#6B7280] hover:bg-white/[0.03]'
                        : 'text-[#DCD6CC] hover:bg-white/[0.04]'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-semibold">W{entry.stage.tier}</td>
                    <td className="py-2.5 px-3 font-semibold">
                      {locked ? 'Unseen Strain' : entry.stage.name}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {locked ? '—' : entry.stage.baseHp}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {locked ? '—' : `${entry.stage.speed.toFixed(2)} m/s`}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {locked ? '—' : entry.stage.meleeDamage}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {locked ? '—' : `${entry.stage.scale.toFixed(2)}x`}
                    </td>
                    <td className="py-2.5 px-3">
                      {locked ? `Reach Wave ${entry.stage.tier}` : milestone}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
