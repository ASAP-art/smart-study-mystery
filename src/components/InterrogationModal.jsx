import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  SearchCheck,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  ZoomIn,
  Check,
} from 'lucide-react';

const CULPRIT_GENERIC_SLOTS = [
  { label: '1. 살해 동기' },
  { label: '2. 결정적 범행 증거' },
  { label: '3. 핵심 물증' },
];

const ROOM_FILTERS = [
  { id: 'all', label: '전체' },
  { id: 'room_study', label: '2층 서재' },
  { id: 'room_lounge', label: '1층 라운지' },
  { id: 'room_server', label: '지하 서버실' },
];

export default function InterrogationModal({
  suspect,
  story,
  collectedClues,
  crossedOutClues,
  flags,
  trustPoints,
  failCount,
  onAttemptSecret,
  onAttemptCulprit,
  onUseHint,
  onOpenNotebook,
  onClose,
}) {
  const secretCleared = !!flags[suspect.secretInterrogation.unlockFlag];
  // Never auto-default into the 1-chance culprit tab; let the player switch deliberately
  const [mode, setMode] = useState('secret');
  const [slots, setSlots] = useState([null, null, null]);
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [successFlash, setSuccessFlash] = useState(false);
  const [hideCrossedOut, setHideCrossedOut] = useState(false);
  const [roomFilter, setRoomFilter] = useState('all');
  const [zoomPortrait, setZoomPortrait] = useState(false);
  const [confirmingCulprit, setConfirmingCulprit] = useState(false);

  // Close zoomed portrait first on Escape without closing the entire InterrogationModal
  useEffect(() => {
    if (!zoomPortrait) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setZoomPortrait(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [zoomPortrait]);

  const serverDiscovered = Boolean(
    flags.discovered_server_room ||
      flags.cleared_secret_dohyun ||
      flags.solved_p4_server_door,
  );

  const currentSlotDefs =
    mode === 'secret'
      ? suspect.secretInterrogation.slots
      : suspect.culpritInterrogation?.slots || CULPRIT_GENERIC_SLOTS;

  const filledCount = slots.filter(Boolean).length;
  const allFilled = filledCount === 3;

  const triggerShake = () => {
    setIsShaking(false);
    requestAnimationFrame(() => setIsShaking(true));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setSlots([null, null, null]);
    setActiveSlotIdx(0);
    setFeedback(null);
    setConfirmingCulprit(false);
  };

  const assignClue = (clueId) => {
    const next = [...slots];
    const existingIdx = next.indexOf(clueId);
    if (existingIdx !== -1) next[existingIdx] = null;
    next[activeSlotIdx] = clueId;
    setSlots(next);
    setConfirmingCulprit(false);
    const nextEmpty = next.findIndex((s) => s === null);
    if (nextEmpty !== -1) setActiveSlotIdx(nextEmpty);
  };

  const clearSlot = (idx, e) => {
    e.stopPropagation();
    const next = [...slots];
    next[idx] = null;
    setSlots(next);
    setActiveSlotIdx(idx);
    setConfirmingCulprit(false);
  };

  const executeCulpritAccusation = () => {
    setConfirmingCulprit(false);
    const res = onAttemptCulprit(suspect.id, slots);
    setFeedback({
      type: res.ok ? 'success' : 'error',
      text: res.message,
    });
    if (!res.ok) {
      triggerShake();
    }
  };

  const handleSubmit = () => {
    if (!allFilled) {
      setFeedback({ type: 'error', text: '3개의 증거 슬롯을 모두 채운 뒤 제출해 주세요.' });
      triggerShake();
      return;
    }

    if (mode === 'secret') {
      const res = onAttemptSecret(suspect.id, slots);
      setFeedback({
        type: res.ok ? 'success' : 'error',
        text: res.message,
      });
      if (res.ok) {
        setSuccessFlash(true);
        setTimeout(() => setSuccessFlash(false), 800);
      } else {
        triggerShake();
      }
    } else {
      // Require explicit confirmation before spending the single culprit accusation chance
      setConfirmingCulprit(true);
    }
  };

  const filteredClueIds = collectedClues.filter((id) => {
    if (hideCrossedOut && crossedOutClues[id]) return false;
    const clue = story.clues[id];
    if (!clue) return false;
    if (roomFilter !== 'all' && clue.room !== roomFilter) return false;
    return true;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${suspect.name} 심문`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={() => setIsShaking(false)}
        className={`w-full max-w-3xl max-h-[90vh] flex flex-col rounded-sm bg-[#141210] border shadow-2xl overflow-hidden animate-pop-in ${
          successFlash
            ? 'border-[#5a9a7a] animate-success-pulse'
            : isShaking
              ? 'border-[#b93845] animate-shake'
              : 'border-stone-700'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-800 bg-[#0c0b0a]">
          <div className="flex items-center gap-3">
            {suspect.portrait && (
              <button
                type="button"
                onClick={() => setZoomPortrait(true)}
                title="클릭해 초상화 크게 보기"
                className="relative group rounded-full overflow-hidden border-2 border-[#c9a86a]/70 hover:border-[#d4b475] transition shadow cursor-zoom-in shrink-0"
              >
                <img
                  src={suspect.portrait}
                  alt={suspect.name}
                  className="w-12 h-12 object-cover"
                />
                <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <ZoomIn className="w-4 h-4 text-[#e3c891]" />
                </span>
              </button>
            )}
            <div>
              <h2 className="text-lg font-editorial font-bold text-stone-100">{suspect.name}</h2>
              <p className="text-xs text-stone-400">{suspect.surfaceRole}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenNotebook && (
              <button
                type="button"
                onClick={onOpenNotebook}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#141210] border border-[#c9a86a]/50 text-[#d4b475] hover:bg-[#c9a86a]/15 text-xs font-semibold transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                수첩 대조
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="심문 창 닫기"
              className="p-1.5 rounded-sm text-stone-400 hover:text-white hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Intro dialogue */}
          <div className="p-4 rounded-sm bg-[#0c0b0a]/70 border border-stone-800 text-sm text-stone-200 leading-relaxed">
            "{suspect.introDialogue}"
          </div>

          {/* 2-track mode tabs (unified champagne gold & muted crimson palette) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => switchMode('secret')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-sm text-sm font-bold border transition ${
                mode === 'secret'
                  ? 'bg-[#c9a86a]/15 border-[#c9a86a] text-[#e3c891]'
                  : 'bg-[#0c0b0a] border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-600'
              }`}
            >
              <SearchCheck className="w-4 h-4" />
              숨기는 비밀 추궁 {secretCleared && '(완료)'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('culprit')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-sm text-sm font-bold border transition ${
                mode === 'culprit'
                  ? 'bg-[#b93845]/20 border-[#b93845] text-[#f0a5ad]'
                  : 'bg-[#0c0b0a] border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-600'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              당신이 진범이다! (기회 {trustPoints}/{story.meta.maxTrustPoints})
            </button>
          </div>

          {mode === 'secret' && secretCleared ? (
            <div className="p-4 rounded-sm bg-[#101c16] border border-[#3e6b54] space-y-2">
              <div className="flex items-center gap-2 text-[#86c9a5] font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                비밀 자백 확보 완료
              </div>
              <p className="text-sm text-stone-100 leading-relaxed">
                "{suspect.secretInterrogation.successText}"
              </p>
              <p className="text-xs text-[#a3d4ba] pt-1">
                {suspect.secretInterrogation.testimonySummary}
              </p>
            </div>
          ) : (
            <>
              {mode === 'culprit' && (
                <div className="flex items-center gap-2 p-3 rounded-sm bg-[#1f1012] border border-[#8f2430]/70 text-xs text-[#f0b4ba]">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#d95b67]" />
                  <span>
                    주의: 진범 지목 기회는 <strong>단 1번</strong>뿐입니다. 틀리면 즉시 추리 실패(배드 엔딩) 처리되며, 어느 증거가 틀렸는지는 알려주지 않습니다.
                  </span>
                </div>
              )}

              {/* 3 labeled slots (sibling buttons — no nested interactive elements) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {currentSlotDefs.map((slotDef, idx) => {
                  const clue = slots[idx] ? story.clues[slots[idx]] : null;
                  const isActive = activeSlotIdx === idx;
                  return (
                    <div
                      key={slotDef.label}
                      className={`relative rounded-sm border transition min-h-[82px] ${
                        isActive
                          ? 'bg-[#c9a86a]/12 border-[#c9a86a]'
                          : 'bg-[#0c0b0a]/80 border-stone-700 hover:border-stone-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSlotIdx(idx)}
                        className="w-full h-full p-3 pr-8 text-left flex flex-col justify-between cursor-pointer"
                      >
                        <span className="text-[11px] font-bold text-[#d4b475]">
                          {slotDef.label}
                        </span>
                        <span
                          className={`text-xs font-semibold mt-1 line-clamp-2 ${
                            clue ? 'text-stone-100' : 'text-stone-500'
                          }`}
                        >
                          {clue ? clue.title : '아래 증거에서 선택...'}
                        </span>
                      </button>
                      {clue && (
                        <button
                          type="button"
                          onClick={(e) => clearSlot(idx, e)}
                          aria-label={`${slotDef.label} 슬롯 비우기`}
                          className="absolute top-2 right-2 p-1 rounded-sm text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Feedback banner */}
              {feedback && (
                <div
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={`p-3.5 rounded-sm border text-sm leading-relaxed ${
                    feedback.type === 'success'
                      ? 'bg-[#101c16] border-[#3e6b54] text-stone-100'
                      : 'bg-[#1f1012] border-[#8f2430] text-[#f0b4ba]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* Optional abstract hint after 2 consecutive fails */}
              {mode === 'secret' && failCount >= 2 && (
                <div className="flex flex-col gap-2">
                  {!showHint ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowHint(true);
                        onUseHint();
                      }}
                      className="self-start flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold bg-stone-900 text-[#d4b475] border border-[#c9a86a]/40 hover:bg-stone-800"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      탐정 메모(추상 힌트) 보기
                    </button>
                  ) : (
                    <div className="p-3 rounded-sm bg-[#0c0b0a] border border-[#c9a86a]/50 text-xs text-[#e3c891]">
                      탐정 메모 — {suspect.secretInterrogation.abstractHint}
                    </div>
                  )}
                </div>
              )}

              {/* Clue picker with room filters */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ROOM_FILTERS.filter(
                      (r) => r.id !== 'room_server' || serverDiscovered,
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRoomFilter(r.id)}
                        className={`px-2.5 py-1 rounded-sm text-[11px] font-semibold border transition ${
                          roomFilter === r.id
                            ? 'bg-[#c9a86a]/15 border-[#c9a86a] text-[#e3c891]'
                            : 'bg-[#0c0b0a] border-stone-800 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={hideCrossedOut}
                    onClick={() => setHideCrossedOut((v) => !v)}
                    className="inline-flex items-center gap-2 text-xs text-stone-300 hover:text-stone-100 cursor-pointer select-none transition"
                  >
                    <span
                      className={`w-4 h-4 rounded-sm border flex items-center justify-center transition ${
                        hideCrossedOut
                          ? 'bg-[#c9a86a] border-[#c9a86a] text-[#0c0b0a]'
                          : 'bg-[#0c0b0a] border-stone-600 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <span>제외한 함정 숨기기</span>
                  </button>
                </div>

                {filteredClueIds.length === 0 ? (
                  <p className="text-xs text-stone-500 py-6 text-center bg-[#0c0b0a]/50 rounded-sm border border-stone-800/70">
                    {collectedClues.length === 0
                      ? '아직 수집한 증거가 없습니다. 방을 탐색해 단서를 모아오세요.'
                      : '선택한 구역 조건에 해당하는 단서가 없습니다.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                    {filteredClueIds.map((clueId) => {
                      const clue = story.clues[clueId];
                      if (!clue) return null;
                      const isSelected = slots.includes(clueId);
                      const isCrossed = !!crossedOutClues[clueId];
                      return (
                        <button
                          key={clueId}
                          type="button"
                          onClick={() => assignClue(clueId)}
                          className={`p-3 rounded-sm border text-left transition ${
                            isSelected
                              ? 'bg-[#c9a86a]/18 border-[#c9a86a] text-[#f2dfb3]'
                              : isCrossed
                                ? 'bg-[#0c0b0a]/40 border-stone-800 text-stone-500 line-through opacity-55 hover:opacity-80'
                                : 'bg-[#0c0b0a]/80 border-stone-800 text-stone-200 hover:border-stone-500'
                          }`}
                        >
                          <div className="text-xs font-bold">{clue.title}</div>
                          <div className="text-[11px] text-stone-400 leading-relaxed mt-1">
                            {clue.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2-step confirmation for 1-chance culprit accusation */}
              {confirmingCulprit && mode === 'culprit' ? (
                <div className="p-3.5 rounded-sm bg-[#1f1012] border border-[#b93845] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#f0b4ba] leading-relaxed">
                    단 한 번의 기회입니다. 정말 <strong>{suspect.name}</strong>을(를) 진범으로 지목하시겠습니까?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmingCulprit(false)}
                      className="px-3 py-1.5 rounded-sm text-xs bg-stone-900 border border-stone-700 text-stone-300 hover:border-stone-500 transition"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={executeCulpritAccusation}
                      className="px-4 py-1.5 rounded-sm text-xs font-bold bg-[#b93845] text-stone-100 hover:bg-[#c84b59] transition"
                    >
                      최종 지목 확정
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2.5 border-t border-stone-800">
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <span className="text-xs text-stone-400 tabular-nums whitespace-nowrap">
                      선택 슬롯: <strong className="text-[#d4b475]">{filledCount} / 3</strong>
                    </span>
                    <button
                      type="button"
                      disabled={filledCount === 0}
                      onClick={() => {
                        setSlots([null, null, null]);
                        setActiveSlotIdx(0);
                      }}
                      className="sm:hidden px-2.5 py-1.5 rounded-sm text-xs text-stone-400 hover:text-white hover:bg-stone-800 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap transition"
                    >
                      슬롯 초기화
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={filledCount === 0}
                      onClick={() => {
                        setSlots([null, null, null]);
                        setActiveSlotIdx(0);
                      }}
                      className="hidden sm:inline-flex px-3 py-2 rounded-sm text-xs text-stone-400 hover:text-white hover:bg-stone-800 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap transition"
                    >
                      슬롯 초기화
                    </button>
                    <button
                      type="button"
                      disabled={!allFilled || (mode === 'culprit' && trustPoints <= 0)}
                      onClick={handleSubmit}
                      className={`w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-sm text-sm font-bold whitespace-nowrap transition ${
                        !allFilled || (mode === 'culprit' && trustPoints <= 0)
                          ? 'bg-stone-800/80 text-stone-500 border border-stone-700 cursor-not-allowed'
                          : mode === 'culprit'
                            ? 'bg-[#b93845] text-stone-100 hover:bg-[#c84b59]'
                            : 'bg-[#c9a86a] text-[#0c0b0a] hover:bg-[#d7ba82]'
                      }`}
                    >
                      {!allFilled
                        ? `증거 3장 선택 필요 (${filledCount}/3)`
                        : mode === 'culprit'
                          ? '진범으로 지목하기'
                          : '증거 3장 제출'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Circular Portrait Zoom Lightbox */}
      {zoomPortrait && suspect.portrait && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${suspect.name} 초상화 확대`}
          onClick={() => setZoomPortrait(false)}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 cursor-zoom-out animate-pop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 h-72 sm:w-80 sm:h-80 rounded-full overflow-hidden border-2 border-[#c9a86a] shadow-2xl"
          >
            <img
              src={suspect.portrait}
              alt={suspect.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="mt-4 text-center pointer-events-none">
            <div className="text-lg font-editorial font-bold text-stone-100">{suspect.name}</div>
            <div className="text-xs text-stone-400 mt-0.5">바깥 영역 클릭 또는 Esc 키로 닫기</div>
          </div>
        </div>
      )}
    </div>
  );
}
