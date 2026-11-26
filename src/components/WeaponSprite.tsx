import React from 'react';
import { WEAPON_SKINS } from '../../shared/protocol';
import type { WeaponId, WeaponSkinId } from '../../shared/protocol';

interface WeaponSpriteProps {
  weaponId: WeaponId;
  skinId?: WeaponSkinId;
  className?: string;
  framed?: boolean;
}

/**
 * Crisp pixel-art side-profile weapon silhouette rendered on a 48x20 pixel grid.
 * Dynamically reflects the player's equipped WeaponSkinId palette so every gun is
 * immediately recognizable in the Armory, Skin Workshop, and live combat HUD.
 */
export const WeaponSprite: React.FC<WeaponSpriteProps> = ({
  weaponId,
  skinId = 'standard',
  className = 'w-24 h-10',
  framed = false,
}) => {
  const skin = WEAPON_SKINS[skinId] || WEAPON_SKINS.standard;
  const primary = skin.primary;
  const secondary = skin.secondary;
  const accent = skin.accent;
  const glow = skin.emissive || accent;
  const gunmetal = '#667282';
  const darkSteel = '#1E242E';
  const outline = '#0B0E14';
  const highlight = '#CBD5E1';

  const renderWeaponPixels = () => {
    switch (weaponId) {
      case 'carbine':
        return (
          <g>
            {/* Outline backing */}
            <rect x="3" y="6" width="38" height="7" fill={outline} opacity="0.5" />
            {/* Buttstock */}
            <rect x="2" y="7" width="3" height="7" fill={darkSteel} />
            <rect x="5" y="7" width="6" height="4" fill={secondary} />
            <rect x="5" y="11" width="4" height="2" fill={darkSteel} />
            {/* Upper & Lower Receiver */}
            <rect x="11" y="6" width="16" height="5" fill={primary} />
            <rect x="12" y="7" width="14" height="1" fill={highlight} opacity="0.28" />
            <rect x="14" y="8" width="6" height="2" fill={secondary} />
            {/* Top Picatinny Rail & Reflex Optic */}
            <rect x="12" y="5" width="14" height="1" fill={darkSteel} />
            <rect x="15" y="3" width="6" height="2" fill={secondary} />
            <rect x="17" y="4" width="2" height="1" fill={accent} />
            {/* Tactical Forend / Handguard */}
            <rect x="27" y="6" width="11" height="4" fill={primary} />
            <rect x="28" y="7" width="9" height="1" fill={accent} />
            <rect x="29" y="9" width="2" height="1" fill={darkSteel} />
            <rect x="33" y="9" width="2" height="1" fill={darkSteel} />
            {/* Barrel & Flash Hider */}
            <rect x="38" y="7" width="6" height="2" fill={gunmetal} />
            <rect x="44" y="6" width="2" height="4" fill={darkSteel} />
            <rect x="38" y="5" width="1" height="2" fill={darkSteel} />
            {/* Pistol Grip & Trigger Guard */}
            <rect x="13" y="11" width="4" height="2" fill={darkSteel} />
            <rect x="12" y="13" width="4" height="4" fill={secondary} />
            <rect x="11" y="16" width="3" height="2" fill={darkSteel} />
            <rect x="17" y="11" width="4" height="2" fill={darkSteel} />
            {/* Curved 30rd Magazine */}
            <rect x="22" y="11" width="4" height="4" fill={secondary} />
            <rect x="23" y="15" width="4" height="3" fill={secondary} />
            <rect x="23" y="13" width="3" height="1" fill={accent} />
          </g>
        );

      case 'shotgun':
        return (
          <g>
            {/* Heavy Stock */}
            <rect x="2" y="8" width="3" height="7" fill={darkSteel} />
            <rect x="5" y="8" width="7" height="4" fill={secondary} />
            <rect x="5" y="12" width="5" height="2" fill={secondary} />
            {/* Grip Neck */}
            <rect x="12" y="9" width="4" height="4" fill={secondary} />
            {/* Receiver */}
            <rect x="15" y="6" width="13" height="6" fill={primary} />
            <rect x="19" y="7" width="5" height="2" fill={highlight} opacity="0.55" />
            <rect x="16" y="10" width="10" height="1" fill={accent} />
            {/* Trigger guard */}
            <rect x="16" y="12" width="5" height="2" fill={darkSteel} />
            {/* Long Top Barrel */}
            <rect x="28" y="6" width="17" height="2" fill={gunmetal} />
            <rect x="28" y="6" width="17" height="1" fill={highlight} opacity="0.35" />
            <rect x="44" y="5" width="2" height="1" fill={accent} />
            {/* Underbarrel Mag Tube */}
            <rect x="28" y="9" width="14" height="2" fill={darkSteel} />
            {/* Ribbed Pump Forend */}
            <rect x="30" y="8" width="9" height="4" fill={skinId === 'standard' ? '#8A522E' : accent} />
            <rect x="31" y="9" width="1" height="2" fill={outline} opacity="0.45" />
            <rect x="33" y="9" width="1" height="2" fill={outline} opacity="0.45" />
            <rect x="35" y="9" width="1" height="2" fill={outline} opacity="0.45" />
            <rect x="37" y="9" width="1" height="2" fill={outline} opacity="0.45" />
          </g>
        );

      case 'marksman':
        return (
          <g>
            {/* Precision Cheek-Rest Stock */}
            <rect x="1" y="8" width="3" height="6" fill={darkSteel} />
            <rect x="4" y="8" width="8" height="4" fill={secondary} />
            <rect x="5" y="7" width="5" height="1" fill={accent} />
            <rect x="4" y="12" width="4" height="2" fill={darkSteel} />
            {/* Long Scoped Optic */}
            <rect x="13" y="3" width="15" height="3" fill={darkSteel} />
            <rect x="12" y="2" width="3" height="4" fill={secondary} />
            <rect x="26" y="2" width="4" height="4" fill={secondary} />
            <rect x="29" y="3" width="1" height="2" fill="#38BDF8" />
            <rect x="16" y="6" width="2" height="1" fill={gunmetal} />
            <rect x="23" y="6" width="2" height="1" fill={gunmetal} />
            {/* Receiver & Handguard */}
            <rect x="12" y="7" width="15" height="5" fill={primary} />
            <rect x="15" y="8" width="8" height="2" fill={secondary} />
            <rect x="27" y="7" width="9" height="4" fill={primary} />
            <rect x="28" y="8" width="7" height="1" fill={accent} />
            {/* Long Fluted Barrel & Muzzle Brake */}
            <rect x="36" y="8" width="9" height="2" fill={gunmetal} />
            <rect x="44" y="7" width="3" height="4" fill={darkSteel} />
            <rect x="45" y="8" width="1" height="2" fill={accent} />
            {/* Grip & DMR Box Mag */}
            <rect x="13" y="12" width="3" height="5" fill={secondary} />
            <rect x="21" y="12" width="4" height="5" fill={darkSteel} />
            <rect x="22" y="14" width="2" height="2" fill={accent} />
            {/* Folded Bipod Stub */}
            <rect x="33" y="11" width="2" height="3" fill={gunmetal} />
          </g>
        );

      case 'pistol':
        return (
          <g>
            {/* Compact Heavy Slide */}
            <rect x="13" y="5" width="21" height="4" fill={primary} />
            <rect x="14" y="6" width="19" height="1" fill={highlight} opacity="0.32" />
            {/* Ejection Port & Rear Serrations */}
            <rect x="21" y="5" width="5" height="2" fill={gunmetal} />
            <rect x="14" y="6" width="1" height="2" fill={outline} opacity="0.5" />
            <rect x="16" y="6" width="1" height="2" fill={outline} opacity="0.5" />
            {/* Iron Sights */}
            <rect x="13" y="4" width="2" height="1" fill={accent} />
            <rect x="32" y="4" width="2" height="1" fill={accent} />
            {/* Frame & Under-Rail */}
            <rect x="14" y="9" width="19" height="2" fill={secondary} />
            <rect x="34" y="6" width="2" height="2" fill={darkSteel} />
            {/* Trigger Guard */}
            <rect x="21" y="11" width="5" height="3" fill={darkSteel} />
            <rect x="22" y="11" width="3" height="2" fill={outline} />
            {/* Angled Grip */}
            <rect x="15" y="11" width="6" height="3" fill={secondary} />
            <rect x="14" y="14" width="6" height="4" fill={secondary} />
            <rect x="15" y="13" width="3" height="3" fill={accent} opacity="0.7" />
            <rect x="14" y="18" width="6" height="1" fill={darkSteel} />
          </g>
        );

      case 'sawedoff':
        return (
          <g>
            {/* Curved Sawed-Off Wood/Alloy Grip */}
            <rect x="8" y="10" width="5" height="4" fill={skinId === 'standard' ? '#8C512B' : secondary} />
            <rect x="6" y="13" width="5" height="4" fill={skinId === 'standard' ? '#6D3B1D' : darkSteel} />
            {/* Break-Action Receiver & Hammers */}
            <rect x="13" y="7" width="9" height="6" fill={primary} />
            <rect x="12" y="5" width="3" height="2" fill={gunmetal} />
            <rect x="15" y="9" width="5" height="2" fill={accent} />
            {/* Trigger Guard */}
            <rect x="13" y="13" width="5" height="2" fill={darkSteel} />
            {/* Twin Over-Under / Side-By-Side Short Barrels */}
            <rect x="22" y="6" width="17" height="3" fill={gunmetal} />
            <rect x="22" y="6" width="17" height="1" fill={highlight} opacity="0.4" />
            <rect x="22" y="9" width="17" height="3" fill={darkSteel} />
            <rect x="38" y="6" width="2" height="6" fill={accent} />
            {/* Chunky Wooden/Tactical Foregrip */}
            <rect x="23" y="11" width="10" height="3" fill={skinId === 'standard' ? '#8C512B' : secondary} />
          </g>
        );

      case 'plasma':
        return (
          <g>
            {/* Futuristic Integrated Frame & Stock */}
            <rect x="3" y="7" width="9" height="7" fill={secondary} />
            <rect x="5" y="9" width="4" height="3" fill={outline} />
            {/* Armored Plasma Chassis */}
            <rect x="12" y="5" width="24" height="7" fill={primary} />
            <rect x="14" y="4" width="14" height="1" fill={secondary} />
            {/* Glowing Cyan/Emissive Accelerator Coils */}
            <rect x="16" y="7" width="3" height="3" fill={skinId === 'standard' ? '#38BDF8' : glow} />
            <rect x="21" y="7" width="3" height="3" fill={skinId === 'standard' ? '#38BDF8' : glow} />
            <rect x="26" y="7" width="3" height="3" fill={skinId === 'standard' ? '#38BDF8' : glow} />
            <rect x="31" y="7" width="4" height="3" fill={skinId === 'standard' ? '#7DD3FC' : accent} />
            {/* Split Rail Muzzle Emitter */}
            <rect x="36" y="5" width="9" height="2" fill={gunmetal} />
            <rect x="36" y="10" width="9" height="2" fill={gunmetal} />
            <rect x="36" y="7" width="7" height="3" fill={skinId === 'standard' ? '#0EA5E9' : glow} opacity="0.7" />
            <rect x="44" y="6" width="2" height="5" fill={skinId === 'standard' ? '#7DD3FC' : accent} />
            {/* Grip & Energy Cell Pack */}
            <rect x="13" y="12" width="4" height="5" fill={secondary} />
            <rect x="21" y="12" width="6" height="5" fill={darkSteel} />
            <rect x="22" y="13" width="4" height="3" fill={skinId === 'standard' ? '#38BDF8' : accent} />
          </g>
        );

      case 'minigun':
        return (
          <g>
            {/* Top Chainsaw Carry Handle */}
            <rect x="8" y="3" width="14" height="2" fill={darkSteel} />
            <rect x="8" y="5" width="2" height="3" fill={darkSteel} />
            <rect x="20" y="5" width="2" height="3" fill={darkSteel} />
            {/* Heavy Motor Housing */}
            <rect x="5" y="7" width="18" height="7" fill={primary} />
            <rect x="7" y="8" width="14" height="2" fill={accent} />
            <rect x="6" y="11" width="15" height="2" fill={secondary} />
            {/* Rear Spade Grip */}
            <rect x="2" y="8" width="3" height="5" fill={darkSteel} />
            {/* Oversized Underslung Ammo Drum */}
            <rect x="11" y="14" width="10" height="5" fill={secondary} />
            <rect x="12" y="15" width="8" height="3" fill={darkSteel} />
            <rect x="14" y="16" width="4" height="1" fill={accent} />
            {/* 6-Barrel Rotary Cluster */}
            <rect x="23" y="6" width="22" height="2" fill={gunmetal} />
            <rect x="23" y="9" width="22" height="2" fill={highlight} opacity="0.75" />
            <rect x="23" y="12" width="22" height="2" fill={gunmetal} />
            {/* Barrel Clamps */}
            <rect x="27" y="5" width="3" height="10" fill={secondary} />
            <rect x="37" y="5" width="3" height="10" fill={secondary} />
            <rect x="43" y="5" width="2" height="10" fill={accent} />
          </g>
        );
    }
  };

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${
        framed ? 'bg-[#090C11] border border-white/12 p-1.5' : ''
      } ${className}`}
    >
      <svg
        viewBox="0 0 48 20"
        className="w-full h-full block"
        shapeRendering="crispEdges"
        aria-label={weaponId}
      >
        {renderWeaponPixels()}
      </svg>
    </div>
  );
};
