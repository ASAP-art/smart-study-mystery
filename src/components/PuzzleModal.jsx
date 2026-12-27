import React, { useState } from 'react';
import {
  X,
  Lock,
  Terminal,
  KeyRound,
  AlertCircle,
  FileText,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { sfx } from '../utils/sound.js';

export default function PuzzleModal({
  puzzle,
  inventory,
  onSolve,
  onOpenNotebook,
  onClose,
}) {
  const [inputValue, setInputValue] = useState('');
  const [selectedTime, setSelectedTime] = useState(puzzle.timeOptions?.[0] || '');
  const [selectedMode, setSelectedMode] = useState(puzzle.modeOptions?.[0] || '');
  const [fragmentOrder, setFragmentOrder] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isShaking, setIsShaking] = useState(false);

  const hasRequiredChip =
    !puzzle.requiredItem || inventory.includes(puzzle.requiredItem);

  const triggerError = (msg) => {
    sfx.error();
    setErrorMsg(msg);
    setIsShaking(false);
    requestAnimationFrame(() => setIsShaking(true));
  };

  const toggleFragment = (fragId) => {
    setErrorMsg('');
    if (fragmentOrder.includes(fragId)) {
      setFragmentOrder((prev) => prev.filter((id) => id !== fragId));
    } else {
      setFragmentOrder((prev) => [...prev, fragId]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (puzzle.type === 'pin') {
      if (inputValue.trim() === puzzle.answer) {
        onSolve(puzzle);
      } else {
        triggerError('번호가 일치하지 않습니다. 관련 단서의 숫자를 다시 확인하세요.');
      }
      return;
    }

    if (puzzle.type === 'chip_and_code') {
      if (!hasRequiredChip) {
        triggerError('2차 인증 칩이 없습니다! 용의자 심문을 통해 인증 칩을 확보하세요.');
        return;
      }
      if (inputValue.trim().toUpperCase() === puzzle.answer.toUpperCase()) {
        onSolve(puzzle);
      } else {
        triggerError('동적 코드가 일치하지 않습니다. 2층 서재 월패드 화면을 확인하세요.');
      }
      return;
    }

    if (puzzle.type === 'log_filter') {
      if (
        selectedTime === puzzle.correctTime &&
        selectedMode === puzzle.correctMode
      ) {
        onSolve(puzzle);
      } else {
        triggerError(
          `[${selectedTime} / ${selectedMode}] 구간에서는 일상적인 자동 온도·조명 기록만 142건 조회되었습니다. 다른 시간대와 조작 모드를 선택해 보세요.`,
        );
      }
      return;
    }

    if (puzzle.type === 'order_fragments') {
      if (fragmentOrder.length !== puzzle.correctOrder.length) {
        triggerError('모든 종이 조각을 순서대로 선택해 주세요.');
        return;
      }
      const isRight = puzzle.correctOrder.every(
        (id, idx) => fragmentOrder[idx] === id,
      );
      if (isRight) {
        onSolve(puzzle);
      } else {
        triggerError('문맥이 자연스럽게 이어지지 않습니다. 순서를 다시 맞춰 보세요.');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={puzzle.title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={() => setIsShaking(false)}
        className={`w-full max-w-lg rounded-sm bg-[#141210] border shadow-2xl overflow-hidden animate-pop-in ${
          isShaking ? 'animate-shake border-[#b93845]' : 'border-stone-700'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800 bg-[#0c0b0a]">
          <div className="flex items-center gap-2.5">
            {puzzle.type === 'log_filter' ? (
              <Terminal className="w-5 h-5 text-[#c9a86a]" />
            ) : puzzle.type === 'order_fragments' ? (
              <FileText className="w-5 h-5 text-[#c9a86a]" />
            ) : (
              <Lock className="w-5 h-5 text-[#c9a86a]" />
            )}
            <h2 className="text-lg font-editorial font-bold text-stone-100">{puzzle.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {onOpenNotebook && (
              <button
                type="button"
                onClick={onOpenNotebook}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#141210] border border-[#c9a86a]/50 text-[#d4b475] hover:bg-[#c9a86a]/15 text-xs font-semibold transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                수첩
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="퍼즐 창 닫기"
              className="p-1 rounded-sm text-stone-400 hover:text-white hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-stone-300 leading-relaxed">{puzzle.prompt}</p>

          {puzzle.type === 'chip_and_code' && (
            <div
              className={`flex items-center gap-2.5 p-3 rounded-sm border text-sm ${
                hasRequiredChip
                  ? 'bg-[#101c16] border-[#3e6b54] text-[#86c9a5]'
                  : 'bg-[#1f1012] border-[#8f2430] text-[#f0b4ba]'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>
                {hasRequiredChip
                  ? '지하 보안문 2차 인증 칩 장착 완료'
                  : '지하 보안문 2차 인증 칩이 필요합니다 (용의자 중 누군가 숨기고 있을지 모릅니다)'}
              </span>
            </div>
          )}

          {(puzzle.type === 'pin' || puzzle.type === 'chip_and_code') && (
            <div>
              <label
                htmlFor="puzzle-code-input"
                className="block text-xs tracking-wider text-stone-400 mb-1.5"
              >
                {puzzle.type === 'pin'
                  ? `${puzzle.answer.length}자리 숫자 입력`
                  : '동적 코드 4자리 입력'}
              </label>
              <input
                id="puzzle-code-input"
                type="text"
                inputMode={puzzle.type === 'pin' ? 'numeric' : 'text'}
                maxLength={puzzle.answer.length}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  puzzle.type === 'pin'
                    ? '0'.repeat(puzzle.answer.length)
                    : '예: A1B2'
                }
                className="w-full px-4 py-3 rounded-sm bg-[#0c0b0a] border border-stone-700 text-center text-2xl tracking-[0.4em] font-mono text-[#d4b475] focus:outline-none focus:border-[#c9a86a]"
                autoFocus
              />
            </div>
          )}

          {puzzle.type === 'order_fragments' && (
            <div className="space-y-3">
              <div className="space-y-2">
                {puzzle.fragments.map((frag) => {
                  const orderIdx = fragmentOrder.indexOf(frag.id);
                  const selected = orderIdx !== -1;
                  return (
                    <button
                      key={frag.id}
                      type="button"
                      onClick={() => toggleFragment(frag.id)}
                      className={`w-full p-3.5 rounded-sm border text-left text-xs sm:text-sm leading-relaxed transition flex items-start gap-3 ${
                        selected
                          ? 'bg-[#c9a86a]/15 border-[#c9a86a] text-amber-100'
                          : 'bg-[#0c0b0a] border-stone-700 text-stone-300 hover:border-stone-500'
                      }`}
                    >
                      <span
                        className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          selected
                            ? 'bg-[#c9a86a] text-stone-950'
                            : 'bg-stone-900 text-stone-500'
                        }`}
                      >
                        {selected ? orderIdx + 1 : '?'}
                      </span>
                      <span>"{frag.text}"</span>
                    </button>
                  );
                })}
              </div>

              {fragmentOrder.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setFragmentOrder([])}
                    className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-white"
                  >
                    <RotateCcw className="w-3 h-3" /> 순서 초기화
                  </button>
                </div>
              )}
            </div>
          )}

          {puzzle.type === 'log_filter' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-stone-400 mb-2">
                  1. 조회 시간대 선택
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {puzzle.timeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedTime(opt)}
                      className={`px-3 py-2.5 rounded-sm text-xs font-mono border transition ${
                        selectedTime === opt
                          ? 'bg-[#c9a86a]/15 border-[#c9a86a] text-[#e3c891]'
                          : 'bg-[#0c0b0a] border-stone-800 text-stone-400 hover:border-stone-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-400 mb-2">
                  2. 제어 모드 필터
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {puzzle.modeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedMode(opt)}
                      className={`px-3 py-2.5 rounded-sm text-xs font-mono border text-left transition ${
                        selectedMode === opt
                          ? 'bg-[#c9a86a]/15 border-[#c9a86a] text-[#e3c891]'
                          : 'bg-[#0c0b0a] border-stone-800 text-stone-400 hover:border-stone-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-sm bg-[#1f1012] border border-[#8f2430] text-[#f0b4ba] text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#d95b67]" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-sm text-sm text-stone-400 hover:text-white hover:bg-stone-800"
            >
              닫기
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-sm text-sm font-bold bg-[#c9a86a] text-[#0c0b0a] hover:bg-[#d7ba82] transition"
            >
              확인
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
