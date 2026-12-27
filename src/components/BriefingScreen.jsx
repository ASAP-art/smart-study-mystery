import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  FastForward,
  Search,
  MessageSquare,
  Layers,
  Crosshair,
  ZoomIn,
} from 'lucide-react';
import { sfx } from '../utils/sound.js';

export const HOW_TO_PLAY_ITEMS = [
  {
    Icon: Search,
    title: '01 · 현장 탐색 및 도구 장착',
    desc: '배경 그림 속 물건을 클릭해 단서와 도구를 찾습니다. 탐색이 막히면 Space 키(단서 훑기 · 5분 쿨타임)로 조사 가능한 지점을 잠깐 확인할 수 있습니다.',
  },
  {
    Icon: MessageSquare,
    title: '02 · 용의자 심문 (1층 메인 라운지)',
    desc: '상단 이동 버튼으로 1층 메인 라운지에 가면 용의자 4명을 선택해 대화하고 추궁할 수 있습니다.',
  },
  {
    Icon: Layers,
    title: '03 · 함정 소거 및 단축키',
    desc: '수첩의 [제외]로 함정을 지우고 먼저 [숨기는 비밀 추궁]으로 핵심 도구를 확보하세요. (단축키: 수첩 N · 방 이동 1~3 · 닫기 Esc)',
  },
  {
    Icon: Crosshair,
    title: '04 · 사건 종결 (기회 단 1번)',
    desc: '진범을 특정해 [당신이 진범이다!]에 정답 증거 3장을 제출하면 사건이 종결됩니다. 진범 지목 기회는 단 1번뿐이니 확신이 설 때 지목하세요.',
  },
];

export default function BriefingScreen({ story, onFinish }) {
  const [step, setStep] = useState(0);
  const [zoomedSuspect, setZoomedSuspect] = useState(null);
  const [zoomedPhoto, setZoomedPhoto] = useState(null);
  const brief = story.meta.caseBrief;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (zoomedPhoto) setZoomedPhoto(null);
        else if (zoomedSuspect) setZoomedSuspect(null);
        return;
      }
      if (zoomedPhoto || zoomedSuspect) return;
      if (e.key === 'ArrowRight' && step < 3) {
        sfx.pageFlip();
        setStep((s) => Math.min(3, s + 1));
      } else if (e.key === 'ArrowLeft' && step > 0) {
        sfx.pageFlip();
        setStep((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedPhoto, zoomedSuspect, step]);

  const goStep = (nextStep) => {
    sfx.pageFlip();
    setStep(nextStep);
  };

  const handleComplete = () => {
    sfx.unlock();
    onFinish();
  };

  const stampConfig = [
    { label: '사건 개요', color: 'border-[#c9a86a] text-[#d4b475]' },
    { label: '현장 소견', color: 'border-[#b93845] text-[#d95b67]' },
    { label: '용의자', color: 'border-stone-500 text-stone-300' },
    { label: '수사 수칙', color: 'border-[#c9a86a] text-[#d4b475]' },
  ][step];

  return (
    <div className="min-h-screen bg-[#0c0b0a] flex flex-col items-center pt-8 sm:pt-12 pb-10 px-4 sm:px-6 film-grain">
      <div className="max-w-3xl w-full space-y-4">
        {/* Top Progress Bar (fixed vertical anchor — never jumps between steps) */}
        <div className="flex items-center justify-between text-xs text-stone-400 px-1">
          <div className="font-medium text-stone-300 tabular-nums">
            사건 브리핑 · {step + 1} / 4
          </div>
          <button
            type="button"
            onClick={handleComplete}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#141210] border border-stone-800 text-stone-400 hover:text-stone-100 hover:border-stone-600 transition"
          >
            <FastForward className="w-3.5 h-3.5" />
            건너뛰고 바로 수사
          </button>
        </div>

        {/* Animated Case File Card (consistent min-height prevents layout jump) */}
        <div
          key={step}
          className="relative min-h-[540px] flex flex-col justify-between rounded-sm bg-[#141210] border border-stone-800 p-6 sm:p-8 shadow-2xl overflow-hidden animate-file-slide"
        >
          {/* Slamming Stamp */}
          <div
            className={`absolute top-5 right-5 px-3 py-1 border-2 rounded-sm font-mono font-black text-xs tracking-wider pointer-events-none select-none animate-stamp-slam ${stampConfig.color}`}
          >
            {stampConfig.label}
          </div>

          <div className="flex-1">
            {step === 0 && (
              <div className="space-y-5">
                <div className="pr-24">
                  <h2 className="text-2xl font-editorial font-bold text-stone-100">
                    {story.meta.title}
                  </h2>
                  <p className="text-sm text-stone-400 mt-1.5">피해자 — {brief.victim}</p>
                </div>
                <div className="space-y-3 pt-2">
                  {brief.timeline.map((item, idx) => (
                    <div
                      key={item.time}
                      style={{ animationDelay: `${idx * 70}ms` }}
                      className="flex items-start gap-3 p-4 rounded-sm bg-[#0c0b0a] border border-stone-800/90 animate-card-rise"
                    >
                      <span className="shrink-0 px-2.5 py-0.5 rounded-sm bg-[#c9a86a]/15 border border-[#c9a86a]/40 text-[#d4b475] font-mono tabular-nums text-xs font-bold">
                        {item.time}
                      </span>
                      <p className="text-sm text-stone-200 leading-relaxed">{item.event}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="pr-24">
                  <h2 className="text-2xl font-editorial font-bold text-stone-100">
                    22:15 서재 최초 발견 당시
                  </h2>
                  <p className="text-sm text-stone-400 mt-1.5">
                    사진을 클릭해 크게 관찰해 보세요. 시신과 현장 상태는 직접 눈으로 보고 판단해야 합니다.
                  </p>
                </div>
                {brief.scenePhotos && brief.scenePhotos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {brief.scenePhotos.map((photo, idx) => (
                      <button
                        key={photo.src}
                        type="button"
                        onClick={() => setZoomedPhoto(photo)}
                        style={{ animationDelay: `${idx * 70}ms` }}
                        title="클릭해 현장 사진 크게 보기"
                        className="rounded-sm overflow-hidden border border-stone-800 hover:border-[#c9a86a] transition cursor-zoom-in bg-black text-left animate-card-rise group"
                      >
                        <div className="overflow-hidden relative">
                          <img
                            src={photo.src}
                            alt={photo.caption}
                            className="w-full h-40 sm:h-44 object-cover scale-[1.04] object-center group-hover:scale-[1.08] transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                        </div>
                        <div className="px-3 py-2 bg-[#0c0b0a] border-t border-stone-800 text-xs font-semibold text-[#d4b475] flex items-center justify-between">
                          <span>{photo.caption}</span>
                          <span className="inline-flex items-center gap-1 text-stone-400 text-[11px]">
                            <ZoomIn className="w-3 h-3" /> 확대
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {brief.forensic.map((f, idx) => (
                    <div
                      key={f.label}
                      style={{ animationDelay: `${idx * 70}ms` }}
                      className="p-4 rounded-sm bg-[#0c0b0a] border border-stone-800 space-y-1.5 animate-card-rise"
                    >
                      <div className="text-xs font-bold text-[#d95b67]">{f.label}</div>
                      <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                        {f.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="pr-24">
                  <h2 className="text-2xl font-editorial font-bold text-stone-100">
                    저택 안에 있던 네 사람
                  </h2>
                  <p className="text-sm text-stone-400 mt-1.5">
                    아래는 각자가 주장하는 표면적인 정보뿐입니다. 숨겨진 동기와 비밀은 직접 찾아내야 합니다.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {brief.surfaceAlibis.map((entry, idx) => {
                    const s = story.suspects[entry.suspectId];
                    return (
                      <div
                        key={entry.suspectId}
                        style={{ animationDelay: `${idx * 70}ms` }}
                        className="p-3.5 rounded-sm bg-[#0c0b0a] border border-stone-800 flex items-start gap-3 animate-card-rise"
                      >
                        {s.portrait && (
                          <button
                            type="button"
                            onClick={() => setZoomedSuspect(s)}
                            title="클릭해 초상화 크게 보기"
                            className="relative group rounded-full overflow-hidden border border-[#c9a86a]/60 hover:border-[#d4b475] hover:scale-105 transition cursor-zoom-in shrink-0"
                          >
                            <img
                              src={s.portrait}
                              alt={s.name}
                              className="w-12 h-12 object-cover"
                            />
                          </button>
                        )}
                        <div className="space-y-1 min-w-0">
                          <div className="text-sm font-editorial font-bold text-stone-100">
                            {s.name}
                          </div>
                          <div className="text-xs text-[#c9a86a]">{s.surfaceRole}</div>
                          <p className="text-xs text-stone-300 leading-relaxed pt-0.5">
                            "{entry.claim}"
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="pr-24">
                  <h2 className="text-2xl font-editorial font-bold text-stone-100">
                    수사 진행 방법 및 사건 종결 조건
                  </h2>
                  <p className="text-sm text-stone-400 mt-1.5">
                    수사 도중 잊어버려도 상단의 [?] 버튼으로 언제든 다시 확인할 수 있습니다.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {HOW_TO_PLAY_ITEMS.map((item, idx) => {
                    const IconComp = item.Icon;
                    return (
                      <div
                        key={item.title}
                        style={{ animationDelay: `${idx * 70}ms` }}
                        className="p-4 rounded-sm bg-[#0c0b0a] border border-stone-800 space-y-1.5 animate-card-rise"
                      >
                        <div className="flex items-center gap-2 text-sm font-bold text-[#d4b475]">
                          <IconComp className="w-4 h-4 shrink-0" />
                          <span>{item.title}</span>
                        </div>
                        <p className="text-xs text-stone-300 leading-relaxed">{item.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer Navigation */}
          <div className="mt-7 pt-4 border-t border-stone-800 flex items-center justify-between">
            <div className="flex items-center gap-1.5" aria-label={`4단계 중 ${step + 1}단계`}>
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`h-1 rounded-sm transition-all ${
                    idx === step ? 'w-7 bg-[#c9a86a]' : 'w-2 bg-stone-700'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => goStep(step - 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-sm bg-stone-900 border border-stone-700 text-stone-200 text-sm font-semibold hover:border-stone-500 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  이전
                </button>
              )}
              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => goStep(step + 1)}
                  className="inline-flex items-center gap-1 px-5 py-2 rounded-sm bg-[#c9a86a] text-[#0c0b0a] text-sm font-bold hover:bg-[#d7ba82] transition"
                >
                  다음 파일
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleComplete}
                  className="inline-flex items-center gap-1 px-5 py-2.5 rounded-sm bg-[#c9a86a] text-[#0c0b0a] text-sm font-bold hover:bg-[#d7ba82] transition shadow-lg"
                >
                  2층 스마트 서재로 입장
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Crime Scene Photo Zoom Lightbox (object-contain so nothing is cropped) */}
      {zoomedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedPhoto.caption}
          onClick={() => setZoomedPhoto(null)}
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 cursor-zoom-out animate-pop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full rounded-sm overflow-hidden border border-[#c9a86a] bg-[#0c0b0a] shadow-2xl"
          >
            <div className="bg-black flex items-center justify-center">
              <img
                src={zoomedPhoto.src}
                alt={zoomedPhoto.caption}
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
            <div className="px-4 py-3 border-t border-stone-800 text-sm font-editorial font-bold text-[#d4b475] text-center">
              {zoomedPhoto.caption}
            </div>
          </div>
          <div className="mt-3 text-xs text-stone-400 pointer-events-none">
            바깥 영역 클릭 또는 Esc 키로 닫기
          </div>
        </div>
      )}

      {/* Circular Portrait Zoom Lightbox */}
      {zoomedSuspect?.portrait && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedSuspect.name}
          onClick={() => setZoomedSuspect(null)}
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 cursor-zoom-out animate-pop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 h-72 sm:w-80 sm:h-80 rounded-full overflow-hidden border-2 border-[#c9a86a] shadow-2xl"
          >
            <img
              src={zoomedSuspect.portrait}
              alt={zoomedSuspect.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="mt-4 text-center pointer-events-none">
            <div className="text-lg font-editorial font-bold text-stone-100">
              {zoomedSuspect.name}
            </div>
            <div className="text-xs text-stone-400 mt-0.5">바깥 영역 클릭 또는 Esc 키로 닫기</div>
          </div>
        </div>
      )}
    </div>
  );
}
