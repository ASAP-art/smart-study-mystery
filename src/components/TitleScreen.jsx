import React, { useState, useEffect } from 'react';
import { Play, RotateCcw, X } from 'lucide-react';

const SNOWFLAKES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${(i * 5.3) % 100}%`,
  size: `${(i % 3) + 2}px`,
  duration: `${8 + (i % 7) * 2.1}s`,
  delay: `-${(i * 1.3) % 10}s`,
}));

export default function TitleScreen({
  story,
  savedClueCount,
  savedInspectedCount = 0,
  hasSave,
  onContinue,
  onStartFresh,
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewSuspect, setPreviewSuspect] = useState(null);
  const totalClues = Object.keys(story.clues).length;
  const suspects = Object.values(story.suspects);
  const hasMeaningfulSave = hasSave && savedClueCount > 0;

  useEffect(() => {
    if (!previewSuspect) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewSuspect(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewSuspect]);

  const previewAlibi = previewSuspect
    ? story.meta.caseBrief?.surfaceAlibis?.find((a) => a.suspectId === previewSuspect.id)?.claim
    : null;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0c0b0a] text-stone-100 flex flex-col justify-between film-grain">
      {/* Full-screen cinematic study background */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/bg_study.jpg"
          alt="2층 스마트 서재"
          className="w-full h-full object-cover opacity-45 animate-slow-zoom"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(12, 11, 10, 0.32) 0%, rgba(12, 11, 10, 0.86) 68%, rgba(12, 11, 10, 0.97) 100%)',
          }}
        />
      </div>

      {/* Subtle falling snow particles */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
            }}
            className="absolute top-0 rounded-full bg-stone-200/45 blur-[0.5px] animate-snowfall"
          />
        ))}
      </div>

      {/* Center Movie Poster Hero */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center text-center px-6 py-12 max-w-3xl mx-auto space-y-8">
        <div className="animate-card-rise">
          <p className="text-xs sm:text-sm font-editorial tracking-[0.35em] text-[#c9a86a] mb-3">
            유언장 서명 전 15분
          </p>
          <h1 className="text-4xl sm:text-6xl font-editorial font-black tracking-tight text-stone-100 leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
            스마트 서재의 침묵
          </h1>
          <div className="w-16 h-px bg-[#c9a86a]/60 mx-auto my-5" />
          <p className="text-sm sm:text-base font-editorial text-stone-300 max-w-xl mx-auto leading-relaxed">
            22:00 자동 잠금. 외상 없는 시신. 그리고 네 명의 완벽한 알리바이.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="w-full max-w-sm space-y-2.5 pt-1">
          {hasMeaningfulSave && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full py-3.5 px-6 rounded-sm bg-[#c9a86a] text-[#0c0b0a] font-bold text-sm tracking-wide hover:bg-[#d7ba82] transition shadow-xl flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-[#0c0b0a]" />
              <span>이전 수사 이어하기</span>
              <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-sm bg-[#0c0b0a]/15">
                {savedClueCount}/{totalClues}
              </span>
            </button>
          )}

          {hasMeaningfulSave && confirmReset ? (
            <div className="p-3.5 rounded-sm bg-[#141210]/95 border border-[#b93845]/70 space-y-2.5 text-left">
              <p className="text-xs text-stone-200 leading-relaxed">
                저장된 수사 기록({savedClueCount}/{totalClues})이 초기화됩니다. 처음부터 새로 시작할까요?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-sm text-xs text-stone-300 bg-stone-900 border border-stone-700 hover:border-stone-500 transition"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={onStartFresh}
                  className="px-3 py-1.5 rounded-sm text-xs font-bold bg-[#b93845] text-stone-100 hover:bg-[#c84b59] transition"
                >
                  초기화 후 시작
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => (hasMeaningfulSave ? setConfirmReset(true) : onStartFresh())}
              className={`w-full py-3.5 px-6 rounded-sm font-bold text-sm tracking-wide transition flex items-center justify-center gap-2 ${
                hasMeaningfulSave
                  ? 'bg-[#141210]/90 text-stone-200 border border-stone-700 hover:border-[#c9a86a] backdrop-blur-md'
                  : 'bg-[#c9a86a] text-[#0c0b0a] hover:bg-[#d7ba82] shadow-xl'
              }`}
            >
              {hasMeaningfulSave ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  <span>처음부터 새로 수사 시작</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-[#0c0b0a]" />
                  <span>사건 브리핑 및 수사 시작</span>
                </>
              )}
            </button>
          )}
        </div>
      </main>

      {/* Bottom Interactive Suspect Cast Strip (Option 2 — click to preview suspect dossier) */}
      <footer className="relative z-20 px-6 pb-6 max-w-6xl w-full mx-auto">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {suspects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setPreviewSuspect(s)}
              title={`${s.name} 표면 프로필 보기`}
              className="group relative rounded-sm overflow-hidden border border-stone-700/80 bg-[#141210]/90 backdrop-blur-sm hover:border-[#c9a86a]/85 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 p-3">
                {s.portrait && (
                  <img
                    src={s.portrait}
                    alt={s.name}
                    className="w-11 h-11 rounded-full object-cover border border-stone-600 grayscale-[25%] brightness-90 group-hover:grayscale-0 group-hover:brightness-100 group-hover:border-[#c9a86a] transition duration-300 shrink-0"
                  />
                )}
                <div className="min-w-0 text-left">
                  <div className="text-xs font-editorial font-bold text-stone-100 group-hover:text-[#e3c891] truncate transition">
                    {s.name}
                  </div>
                  <div className="text-[11px] text-stone-300/85 line-clamp-2 leading-snug mt-0.5">
                    {s.surfaceRole}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </footer>

      {/* Suspect Surface Profile Preview Modal */}
      {previewSuspect && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewSuspect.name} 인물 프리뷰`}
          onClick={() => setPreviewSuspect(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6 animate-pop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-md w-full rounded-sm bg-[#141210] border border-[#c9a86a]/70 p-6 shadow-2xl text-center space-y-4"
          >
            <button
              type="button"
              onClick={() => setPreviewSuspect(null)}
              aria-label="인물 프리뷰 닫기"
              className="absolute top-3.5 right-3.5 p-1 rounded-sm text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition"
            >
              <X className="w-4 h-4" />
            </button>

            {previewSuspect.portrait && (
              <div className="w-36 h-36 mx-auto rounded-full overflow-hidden border-2 border-[#c9a86a] shadow-xl">
                <img
                  src={previewSuspect.portrait}
                  alt={previewSuspect.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-1">
              <h2 className="text-xl font-editorial font-bold text-stone-100">
                {previewSuspect.name}
              </h2>
              <p className="text-xs text-[#d4b475] font-medium">{previewSuspect.surfaceRole}</p>
            </div>

            {previewAlibi && (
              <div className="p-3.5 rounded-sm bg-[#0c0b0a] border border-stone-800 text-xs text-stone-300 leading-relaxed text-left">
                <div className="text-[11px] font-bold text-stone-400 mb-1">초기 주장 알리바이</div>
                <p className="italic">"{previewAlibi}"</p>
              </div>
            )}

            <p className="text-[11px] text-stone-500">
              바깥 영역 클릭 또는 Esc 키로 닫기
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
