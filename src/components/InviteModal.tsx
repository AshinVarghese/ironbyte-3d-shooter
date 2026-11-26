import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2, RefreshCw, Share2, Users, X } from 'lucide-react';
import { BIOMES, getStoryChapter } from '../../shared/protocol';
import type { BiomeId } from '../../shared/protocol';
import type { SquadMemberStatus } from '../game/engine';

interface InviteModalProps {
  roomId: string;
  biome: BiomeId;
  storyChapterId?: number | null;
  inMatch?: boolean;
  squad?: SquadMemberStatus[];
  onRoomIdChange?: (nextRoom: string) => void;
  onDeployNow?: () => void;
  onClose: () => void;
}

const ROOM_PREFIXES = ['IRON', 'APEX', 'VIPER', 'TITAN', 'GHOST', 'FORGE', 'NOVA'];

function generatePrivateRoomCode(): string {
  const prefix = ROOM_PREFIXES[Math.floor(Math.random() * ROOM_PREFIXES.length)];
  const num = Math.floor(1000 + Math.random() * 8999);
  return `${prefix}-${num}`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const InviteModal: React.FC<InviteModalProps> = ({
  roomId,
  biome,
  storyChapterId = null,
  inMatch = false,
  squad = [],
  onRoomIdChange,
  onDeployNow,
  onClose,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [sharedStatus, setSharedStatus] = useState('');

  const cleanRoom = roomId.trim().toUpperCase() || 'CITADEL-1';
  const storyChapter = storyChapterId ? getStoryChapter(storyChapterId) : null;
  const activeBiome = storyChapter ? storyChapter.biome : biome;
  const biomeDef = BIOMES[activeBiome] || BIOMES.dust;

  const inviteUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('room', cleanRoom);
    url.searchParams.set('biome', activeBiome);
    if (storyChapter) {
      url.searchParams.set('chapter', String(storyChapter.id));
    }
    return url.toString();
  }, [cleanRoom, activeBiome, storyChapter]);

  const handleCopyLink = async () => {
    const ok = await copyTextSafe(inviteUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleCopyCode = async () => {
    const ok = await copyTextSafe(cleanRoom);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    const shareTitle = storyChapter
      ? `IRONBYTE Story Co-Op — Ch.${storyChapter.id}: ${storyChapter.title}`
      : `Join my IRONBYTE Squad (${cleanRoom})`;
    const shareText = `Play IRONBYTE by Ashin Varghese with me! Room Code: ${cleanRoom} · Map: ${biomeDef.name}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: inviteUrl });
        setSharedStatus('Invite shared!');
        window.setTimeout(() => setSharedStatus(''), 2400);
        return;
      } catch {
        // user cancelled or unavailable, fallback to copy
      }
    }
    await handleCopyLink();
  };

  const handleGeneratePrivate = () => {
    if (!onRoomIdChange) return;
    onRoomIdChange(generatePrivateRoomCode());
  };

  const humanSquad = squad.filter((m) => !m.isBot);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0B0E13]/82 pointer-events-auto">
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto mobile-scroll-modal bg-[#151A22] border border-white/18 p-5 sm:p-6 space-y-4 arcade-bevel">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-3">
          <div>
            <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-widest text-[#38BDF8]">
              <Users className="w-3.5 h-3.5" />
              <span>Co-Op Squad Invite</span>
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl tracking-wider uppercase text-[#F2EFE9]">
              Invite Friends to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Invite Modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-[#0D1015] border border-white/15 text-[#C8C2B8] hover:border-[#F59E0B] hover:text-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mission / Map Summary */}
        <div className="bg-[#0D1015] border border-white/12 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs">
          <div>
            <span className="text-[#8F897F] uppercase">Deployment: </span>
            <span className="font-bold text-[#F2EFE9]">
              {storyChapter
                ? `Story Ch.0${storyChapter.id} · ${storyChapter.title}`
                : biomeDef.name}
            </span>
          </div>
          <span className="text-[11px]" style={{ color: biomeDef.accent }}>
            1000m × 1000m Arena
          </span>
        </div>

        {/* Squad Room Code Box */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A298]">
            <span>Squad Room Code</span>
            {!inMatch && onRoomIdChange && (
              <button
                type="button"
                onClick={handleGeneratePrivate}
                className="inline-flex items-center gap-1 text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                New Private Room
              </button>
            )}
          </div>
          <div className="flex items-stretch gap-2">
            <div className="flex-1 px-3.5 py-2.5 bg-[#0D1015] border border-[#F59E0B]/55 font-mono-tech text-lg font-bold tracking-widest text-[#F59E0B] select-all">
              {cleanRoom}
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[44px] px-3.5 bg-[#1D2430] hover:bg-[#263040] border border-white/18 font-mono-tech text-xs uppercase font-semibold text-[#F2EFE9] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#58B368]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Code
                </>
              )}
            </button>
          </div>
        </div>

        {/* Direct Invite Link */}
        <div className="space-y-1.5">
          <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A298]">
            Direct Join Link
          </div>
          <div className="px-3 py-2 bg-[#0D1015] border border-white/12 font-mono-tech text-[11px] text-[#C8C2B8] break-all select-all">
            {inviteUrl}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[46px] px-4 py-2.5 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] font-display font-bold text-sm tracking-wider uppercase inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  Link Copied!
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  Copy Invite Link
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[46px] px-4 py-2.5 bg-[#1D2430] hover:bg-[#252E3D] border border-[#38BDF8]/50 text-[#F2EFE9] font-mono-tech font-bold text-xs tracking-wider uppercase inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 text-[#38BDF8]" />
              {sharedStatus || 'Share via App / Text'}
            </button>
          </div>
        </div>

        {/* Connected Players (when inside a match) */}
        {inMatch && (
          <div className="bg-[#0D1015] border border-white/12 p-3 space-y-2">
            <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-wider text-[#989288]">
              <span>Players in Room ({humanSquad.length || 1})</span>
              <span className="text-[#58B368]">Live Co-Op Sync</span>
            </div>
            <div className="space-y-1 font-mono-tech text-xs">
              {(humanSquad.length > 0 ? humanSquad : squad).map((m) => (
                <div key={m.id} className="flex items-center justify-between text-[#E8E3D9]">
                  <span className="font-semibold">{m.callsign}</span>
                  <span className="text-[#989288] tabular-nums">{m.kills} Slain</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Deploy CTA when opened from Lobby / Story Modal */}
        {!inMatch && onDeployNow && (
          <button
            type="button"
            onClick={onDeployNow}
            className="w-full min-h-[46px] py-2.5 bg-[#58B368] hover:bg-[#66C477] text-[#0D1015] font-display font-bold text-sm tracking-widest uppercase cursor-pointer"
          >
            Enter Room Now &amp; Wait for Friends
          </button>
        )}

        <div className="text-center font-mono-tech text-[10px] text-[#8F897F] pt-1">
          Send the link or room code to friends — they drop straight into your squad.
        </div>
      </div>
    </div>
  );
};
