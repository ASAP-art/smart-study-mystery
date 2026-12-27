import React from 'react';
import { Lock, Check, User, Search } from 'lucide-react';

export default function RoomCanvas({
  room,
  puzzles,
  inspectedIds,
  flags,
  collectedClues,
  inventory,
  usedItems,
  scanPulseKey,
  isScanning,
  onHotspotClick,
}) {
  const isHotspotLocked = (hs) => {
    if (hs.type === 'puzzle_item_use') return !flags[hs.setFlag];
    if (hs.type === 'puzzle_modal') {
      const p = puzzles?.[hs.puzzleId];
      return p ? !flags[p.unlockFlag] : false;
    }
    return false;
  };

  const isHotspotDone = (hs) => {
    if (hs.type === 'clue_pickup') return collectedClues.includes(hs.rewardClue);
    if (hs.type === 'item_pickup') {
      return inventory.includes(hs.rewardItem) || usedItems.includes(hs.rewardItem);
    }
    if (hs.type === 'puzzle_item_use') return !!flags[hs.setFlag];
    if (hs.type === 'puzzle_modal') return !isHotspotLocked(hs);
    if (hs.type === 'suspect') return !!flags[`cleared_secret_${hs.suspectId}`];
    return inspectedIds.includes(hs.id);
  };

  const hasBg = Boolean(room.bgImage);
  // When bgImage is present, suspects live in the dedicated Cast Bar outside the canvas (Option 2)
  const visibleHotspots = hasBg
    ? room.hotspots.filter((hs) => hs.type !== 'suspect')
    : room.hotspots;

  return (
    <div className="relative w-full lg:w-[min(100cqw,calc(100cqh*16/9))] aspect-[16/9] mx-auto rounded-sm border border-stone-800 bg-[#141210] overflow-hidden shadow-2xl">
      {room.bgImage ? (
        <img
          src={room.bgImage}
          alt={room.name}
          className="absolute inset-0 w-full h-full object-cover select-none"
          draggable={false}
        />
      ) : (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
      )}

      {/* Room watermark for Greybox MVP */}
      {!room.bgImage && (
        <div className="absolute top-3 left-4 pointer-events-none select-none">
          <span className="text-xs uppercase tracking-widest text-stone-500 font-semibold">
            {room.name} ({room.subtitle})
          </span>
        </div>
      )}

      {/* Clickable hotspots (percentage coordinates) */}
      {visibleHotspots.map((hs) => {
        const inspected = inspectedIds.includes(hs.id);
        const locked = isHotspotLocked(hs);
        const done = isHotspotDone(hs);
        const isSuspect = hs.type === 'suspect';

        let boxStyle = hasBg
          ? 'bg-transparent border-transparent focus-visible:border-[#c9a86a] focus-visible:bg-[#c9a86a]/15'
          : 'bg-stone-900/80 border-stone-600 text-stone-200 hover:bg-stone-800/90 hover:border-[#c9a86a]';

        if (!hasBg) {
          if (isSuspect) {
            boxStyle = done
              ? 'bg-emerald-950/80 border-emerald-500/70 text-emerald-100 hover:bg-emerald-900/90'
              : 'bg-[#1a1612]/90 border-[#c9a86a]/70 text-stone-100 hover:border-[#d4b475]';
          } else if (locked) {
            boxStyle =
              'bg-amber-950/75 border-[#c9a86a]/70 text-amber-100 hover:bg-amber-900/90';
          } else if (done) {
            boxStyle =
              'bg-stone-900/50 border-stone-700 text-stone-400 hover:bg-stone-900/80 hover:text-stone-200';
          }
        }

        const shouldPulse = hasBg && isScanning && (!done || locked);

        return (
          <button
            key={shouldPulse ? `${hs.id}-scan-${scanPulseKey}` : hs.id}
            type="button"
            aria-label={hs.label}
            onClick={() => onHotspotClick(hs)}
            style={{
              left: `${hs.rect.x}%`,
              top: `${hs.rect.y}%`,
              width: `${hs.rect.w}%`,
              height: `${hs.rect.h}%`,
            }}
            className={`hotspot-btn absolute rounded-sm border transition-colors duration-150 flex flex-col items-center justify-center text-center cursor-pointer group ${boxStyle} ${
              shouldPulse ? 'animate-hotspot-pulse' : ''
            }`}
          >
            {hasBg ? null : (
              <>
                <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold leading-tight">
                  {isSuspect ? (
                    <User className="w-3.5 h-3.5 shrink-0" />
                  ) : locked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[#c9a86a]" />
                  ) : done ? (
                    <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <Search className="w-3 h-3 shrink-0 text-stone-400 group-hover:text-[#d4b475]" />
                  )}
                  <span className="line-clamp-2">{hs.label}</span>
                </div>

                {locked && (
                  <span className="mt-1 px-1.5 py-0.5 text-[10px] rounded bg-[#c9a86a]/20 text-[#d4b475] border border-[#c9a86a]/40">
                    잠김
                  </span>
                )}
                {isSuspect && done && (
                  <span className="mt-1 px-1.5 py-0.5 text-[10px] rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    1차 자백 완료
                  </span>
                )}
                {!inspected && !isSuspect && !locked && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#c9a86a] animate-pulse" />
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
