import React, { useEffect, useState } from 'react';
import { Flame, X } from 'lucide-react';
import { BIOMES } from '../../shared/protocol';
import type {
  DailyChallengeDef,
  DailyLeaderboardEntry,
  MatchHistoryRecord,
  PlayerProfileStats,
} from '../../shared/protocol';
import { RankBadge, RankProgressBar } from './RankBadge';
import { EvolutionBestiary } from './EvolutionBestiary';

interface RankingsModalProps {
  callsign: string;
  onClose: () => void;
}

type TabKey = 'leaderboard' | 'daily' | 'bestiary' | 'profile' | 'history';

function formatTimeAgo(ts: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export const RankingsModal: React.FC<RankingsModalProps> = ({ callsign, onClose }) => {
  const [tab, setTab] = useState<TabKey>('leaderboard');
  const [leaderboard, setLeaderboard] = useState<PlayerProfileStats[]>([]);
  const [dailyInfo, setDailyInfo] = useState<DailyChallengeDef | null>(null);
  const [dailyBoard, setDailyBoard] = useState<DailyLeaderboardEntry[]>([]);
  const [profile, setProfile] = useState<PlayerProfileStats | null>(null);
  const [matches, setMatches] = useState<MatchHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [lbRes, dailyRes, mRes, pRes] = await Promise.all([
          fetch('/api/leaderboard'),
          fetch('/api/daily'),
          fetch('/api/matches'),
          fetch(`/api/profile/${encodeURIComponent(callsign || 'OPERATIVE')}`),
        ]);
        if (!active) return;
        if (lbRes.ok) {
          const lb = (await lbRes.json()) as { leaderboard: PlayerProfileStats[] };
          setLeaderboard(lb.leaderboard || []);
        }
        if (dailyRes.ok) {
          const d = (await dailyRes.json()) as {
            daily: DailyChallengeDef;
            leaderboard: DailyLeaderboardEntry[];
          };
          setDailyInfo(d.daily || null);
          setDailyBoard(d.leaderboard || []);
        }
        if (mRes.ok) {
          const m = (await mRes.json()) as { matches: MatchHistoryRecord[] };
          setMatches(m.matches || []);
        }
        if (pRes.ok) {
          const p = (await pRes.json()) as { profile: PlayerProfileStats };
          setProfile(p.profile || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [callsign]);

  const kd = (k: number, d: number) => (d === 0 ? k.toFixed(2) : (k / d).toFixed(2));
  const acc = (hit: number, fired: number) =>
    fired === 0 ? '0%' : `${Math.min(100, Math.round((hit / fired) * 100))}%`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B0E13]/82 pointer-events-auto">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#151A22] border border-white/18 arcade-bevel">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-white/12">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 max-w-full">
            <h2 className="font-display font-bold text-lg sm:text-xl tracking-wider uppercase text-[#F2EFE9] whitespace-nowrap shrink-0">
              Combat Rankings
            </h2>
            <div className="flex items-center bg-[#0D1015] border border-white/12 p-0.5 overflow-x-auto max-w-full">
              {(
                [
                  ['leaderboard', 'Leaderboard'],
                  ['daily', 'Daily Challenge'],
                  ['bestiary', 'Evolution Bestiary'],
                  ['profile', 'Career Stats'],
                  ['history', 'Run History'],
                ] as [TabKey, string][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`px-3 py-1.5 text-xs font-mono-tech uppercase cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    tab === k
                      ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                      : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rankings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#A8A298] hover:text-[#F2EFE9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto mobile-scroll-modal p-4 sm:p-6">
          {loading ? (
            <div className="py-12 text-center font-mono-tech text-xs text-[#A8A298]">
              Loading survivor records...
            </div>
          ) : tab === 'leaderboard' ? (
            <table className="w-full text-left font-mono-tech text-xs tabular-nums">
              <thead className="text-[#8F897F] border-b border-white/12">
                <tr>
                  <th className="py-2 font-medium w-10">#</th>
                  <th className="py-2 font-medium">Callsign</th>
                  <th className="py-2 font-medium">Tier</th>
                  <th className="py-2 font-medium text-right">RP</th>
                  <th className="py-2 font-medium text-right">Best Wave</th>
                  <th className="py-2 font-medium text-right">Slain</th>
                  <th className="py-2 font-medium text-right">Runs</th>
                  <th className="py-2 font-medium text-right">Acc</th>
                  <th className="py-2 font-medium text-right">Breached</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {leaderboard.map((row, i) => {
                  const isSelf = row.callsign === callsign.toUpperCase();
                  return (
                    <tr
                      key={row.callsign}
                      className={isSelf ? 'bg-[#F59E0B]/10 text-[#F2EFE9]' : 'text-[#DCD6CC]'}
                    >
                      <td className="py-2.5 text-[#8F897F]">{i + 1}</td>
                      <td className="py-2.5 font-semibold">{row.callsign}</td>
                      <td className="py-2.5">
                        <span className="inline-flex items-center gap-2">
                          <RankBadge tier={row.tier} size={16} />
                          <span>{row.tier}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#F59E0B]">{row.rp}</td>
                      <td className="py-2.5 text-right text-[#38BDF8] font-semibold">
                        W{row.highestWave || 1}
                      </td>
                      <td className="py-2.5 text-right">{row.kills}</td>
                      <td className="py-2.5 text-right">{row.matches}</td>
                      <td className="py-2.5 text-right">{acc(row.shotsHit, row.shotsFired)}</td>
                      <td className="py-2.5 text-right">{row.blocksDestroyed}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : tab === 'daily' ? (
            <div className="space-y-5">
              {dailyInfo && (
                <div className="bg-[#0D1015] border border-[#F97316]/45 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono-tech text-xs text-[#F97316] font-bold uppercase tracking-wider">
                      <Flame className="w-3.5 h-3.5" />
                      Daily Challenge · {dailyInfo.dateKey} · {BIOMES[dailyInfo.biome].name}
                    </div>
                    <div className="font-display font-bold text-xl text-[#F2EFE9]">
                      {dailyInfo.title}
                    </div>
                    <div className="font-mono-tech text-xs text-[#C8C2B8]">
                      {dailyInfo.subtitle}
                    </div>
                  </div>
                  <div className="px-3 py-1.5 bg-[#F97316]/15 border border-[#F97316]/50 font-mono-tech text-xs font-bold text-[#F97316] uppercase">
                    2x Iron Credits Reward
                  </div>
                </div>
              )}

              {dailyBoard.length === 0 ? (
                <div className="py-10 text-center font-mono-tech text-xs text-[#8F897F]">
                  No Daily Challenge runs logged today yet. Be the first on today&apos;s board.
                </div>
              ) : (
                <table className="w-full text-left font-mono-tech text-xs tabular-nums">
                  <thead className="text-[#8F897F] border-b border-white/12">
                    <tr>
                      <th className="py-2 font-medium w-10">#</th>
                      <th className="py-2 font-medium">Callsign</th>
                      <th className="py-2 font-medium">Tier</th>
                      <th className="py-2 font-medium text-right">Wave Reached</th>
                      <th className="py-2 font-medium text-right">Stalkers Slain</th>
                      <th className="py-2 font-medium text-right">Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {dailyBoard.map((row, idx) => {
                      const isSelf = row.callsign === callsign.toUpperCase();
                      return (
                        <tr
                          key={`${row.callsign}_${idx}`}
                          className={isSelf ? 'bg-[#F97316]/12 text-[#F2EFE9]' : 'text-[#DCD6CC]'}
                        >
                          <td className="py-2.5 text-[#8F897F]">{idx + 1}</td>
                          <td className="py-2.5 font-semibold">{row.callsign}</td>
                          <td className="py-2.5">
                            <span className="inline-flex items-center gap-2">
                              <RankBadge tier={row.tier} size={16} />
                              <span>{row.tier}</span>
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-bold text-[#F97316]">
                            Wave {row.waveReached}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-[#F2EFE9]">
                            {row.kills}
                          </td>
                          <td className="py-2.5 text-right text-[#8F897F]">
                            {formatTimeAgo(row.timestamp)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          ) : tab === 'bestiary' ? (
            <EvolutionBestiary profile={profile} />
          ) : tab === 'profile' && profile ? (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/12">
                <div className="flex items-center gap-4">
                  <RankBadge tier={profile.tier} size={44} />
                  <div>
                    <div className="font-display font-bold text-2xl text-[#F2EFE9] tracking-wide">
                      {profile.callsign}
                    </div>
                    <div className="font-mono-tech text-xs text-[#A8A298]">
                      {profile.matches} Runs · Best Wave {profile.highestWave || 1} · {profile.ironCredits} Iron Credits
                    </div>
                  </div>
                </div>
                <div className="w-full md:w-72">
                  <RankProgressBar rp={profile.rp} />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-tech tabular-nums">
                {[
                  ['Best Wave', `Wave ${profile.highestWave || 1}`],
                  ['Monsters Slain', String(profile.kills)],
                  ['Critical Hits', String(profile.headshots)],
                  ['Slain / Down', kd(profile.kills, profile.deaths)],
                  ['Accuracy', acc(profile.shotsHit, profile.shotsFired)],
                  ['Blocks Breached', String(profile.blocksDestroyed)],
                  ['Iron Credits', `${profile.ironCredits}c`],
                  ['Rank Points', `${profile.rp} RP`],
                ].map(([label, val]) => (
                  <div key={label} className="bg-[#0D1015] border border-white/10 p-4 space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-[#8F897F]">{label}</div>
                    <div className="text-xl font-bold text-[#F2EFE9]">{val}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {matches.length === 0 ? (
                <div className="py-10 text-center font-mono-tech text-xs text-[#8F897F]">
                  No completed survival runs recorded yet. Hold the citadel to log your history.
                </div>
              ) : (
                matches.map((m) => {
                  const selfRow = m.participants.find((p) => p.callsign === callsign.toUpperCase());
                  return (
                    <div key={m.id} className="bg-[#0D1015] border border-white/12 p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tech">
                        <div className="flex items-center gap-2 text-[#D4CEC3]">
                          <span className="font-bold text-[#F59E0B]">{m.roomId}</span>
                          {m.biome && (
                            <>
                              <span className="text-white/25">·</span>
                              <span className="text-[#A8A298]">{BIOMES[m.biome]?.name || m.biome}</span>
                            </>
                          )}
                          <span className="text-white/25">·</span>
                          <span className="font-semibold text-[#38BDF8]">
                            Wave {m.waveReached || 1}
                          </span>
                          <span className="text-white/25">·</span>
                          <span>Top Slayer: {m.winnerCallsign}</span>
                          <span className="text-white/25">·</span>
                          <span className="text-[#8F897F]">{m.durationSec}s</span>
                        </div>
                        <span className="text-[#8F897F]">{formatTimeAgo(m.timestamp)}</span>
                      </div>

                      {selfRow && (
                        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tech text-[#E8E3D9] pt-1 border-t border-white/8 tabular-nums">
                          <span>Squad Rank: #{selfRow.placement}</span>
                          <span>Slain: {selfRow.kills}</span>
                          <span>Downs: {selfRow.deaths}</span>
                          <span>Crits: {selfRow.headshots}</span>
                          <span>Breached: {selfRow.blocksDestroyed}</span>
                          <span
                            className={`font-bold ${
                              selfRow.rpDelta >= 0 ? 'text-[#58B368]' : 'text-[#EF4444]'
                            }`}
                          >
                            {selfRow.rpDelta >= 0 ? `+${selfRow.rpDelta}` : selfRow.rpDelta} RP
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono-tech text-[#9A948A] tabular-nums">
                        {m.participants.slice(0, 4).map((p) => (
                          <span key={p.callsign}>
                            #{p.placement} {p.callsign} ({p.kills} Slain)
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
