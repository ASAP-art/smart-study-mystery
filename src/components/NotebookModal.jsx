import React, { useState, useEffect } from 'react';
import { X, BookOpen, Users, Strikethrough, FileText } from 'lucide-react';
import ClueVisual, { hasClueVisual } from './ClueVisual.jsx';

const ROOM_TABS = [
  { id: 'all', label: '전체' },
  { id: 'room_study', label: '2층 서재' },
  { id: 'room_lounge', label: '1층 라운지' },
  { id: 'room_server', label: '지하 서버실' },
  { id: 'field_notes', label: '현장 관찰' },
];

export default function NotebookModal({
  story,
  collectedClues,
  crossedOutClues,
  inspectedIds = [],
  flags,
  onToggleCrossOut,
  onClose,
}) {
  const [mainTab, setMainTab] = useState('clues');
  const [roomFilter, setRoomFilter] = useState('all');
  const [zoomedSuspect, setZoomedSuspect] = useState(null);
  const [zoomedClue, setZoomedClue] = useState(null);

  // Close zoomed lightbox first on Escape without closing the entire NotebookModal
  useEffect(() => {
    if (!zoomedClue && !zoomedSuspect) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (zoomedClue) setZoomedClue(null);
        else if (zoomedSuspect) setZoomedSuspect(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [zoomedClue, zoomedSuspect]);

  const clueObjects = collectedClues
    .map((id) => story.clues[id])
    .filter(Boolean)
    .filter((c) => roomFilter === 'all' || c.room === roomFilter);

  const inspectedFieldNotes = Object.values(story.rooms)
    .flatMap((room) =>
      room.hotspots
        .filter((hs) => hs.type === 'inspect' && inspectedIds.includes(hs.id))
        .map((hs) => ({
          id: hs.id,
          roomName: room.name,
          title: hs.label,
          description: hs.text,
          image: hs.image,
        })),
    );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="수사 수첩"
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-sm bg-[#141210] border border-stone-700 shadow-2xl overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 sm:px-5 py-3 sm:py-4 border-b border-stone-800 bg-[#0c0b0a] gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMainTab('clues')}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-sm text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                mainTab === 'clues'
                  ? 'bg-[#c9a86a] text-[#0c0b0a]'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800 border border-stone-800'
              }`}
            >
              <BookOpen className="hidden sm:inline w-4 h-4" />
              증거 수첩 ({collectedClues.length})
            </button>
            <button
              type="button"
              onClick={() => setMainTab('suspects')}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-sm text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                mainTab === 'suspects'
                  ? 'bg-[#c9a86a] text-[#0c0b0a]'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800 border border-stone-800'
              }`}
            >
              <Users className="hidden sm:inline w-4 h-4" />
              인물 수첩 (4)
            </button>
            <button
              type="button"
              onClick={() => setMainTab('casefile')}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-sm text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                mainTab === 'casefile'
                  ? 'bg-[#c9a86a] text-[#0c0b0a]'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800 border border-stone-800'
              }`}
            >
              <FileText className="hidden sm:inline w-4 h-4" />
              사건 파일
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="수첩 닫기"
            className="p-1.5 rounded-sm text-stone-400 hover:text-white hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {mainTab === 'clues' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {ROOM_TABS.filter(
                    (t) =>
                      t.id !== 'room_server' ||
                      flags.discovered_server_room ||
                      flags.cleared_secret_dohyun ||
                      flags.solved_p4_server_door,
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setRoomFilter(t.id)}
                      className={`px-3 py-1.5 rounded-sm text-xs font-semibold border transition tabular-nums ${
                        roomFilter === t.id
                          ? 'bg-[#c9a86a]/15 border-[#c9a86a] text-[#e3c891]'
                          : 'bg-[#0c0b0a] border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-600'
                      }`}
                    >
                      {t.id === 'field_notes'
                        ? `${t.label} (${inspectedFieldNotes.length})`
                        : t.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-stone-400">
                  {roomFilter === 'field_notes'
                    ? '달력·월패드·수건 등 현장에서 관찰한 핵심 메모입니다.'
                    : '함정이라 판단한 단서는 [제외]로 취소선을 그어 정리할 수 있습니다.'}
                </span>
              </div>

              {roomFilter === 'field_notes' ? (
                inspectedFieldNotes.length === 0 ? (
                  <div className="py-12 px-6 text-center rounded-sm bg-[#0c0b0a]/50 border border-stone-800/80 space-y-1.5">
                    <p className="text-sm font-medium text-stone-300">
                      아직 기록된 현장 관찰 메모가 없습니다.
                    </p>
                    <p className="text-xs text-stone-500">
                      탁상 달력, 벽면 월패드, 화장실 수건 등을 조사하면 이곳에 자동 저장됩니다.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {inspectedFieldNotes.map((note) => (
                      <div
                        key={note.id}
                        className="p-4 rounded-sm border bg-stone-900/70 border-stone-700 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#d4b475]">{note.title}</h3>
                          <span className="text-[10px] text-stone-500 shrink-0">
                            {note.roomName}
                          </span>
                        </div>
                        {hasClueVisual(note) && (
                          <button
                            type="button"
                            onClick={() => setZoomedClue(note)}
                            title="클릭해 관찰 사진/화면 크게 보기"
                            className="relative group w-full text-left rounded-sm overflow-hidden hover:ring-2 hover:ring-[#c9a86a] transition cursor-zoom-in"
                          >
                            <ClueVisual clue={note} compact />
                            <span className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                            <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded-sm bg-[#0c0b0a]/90 border border-stone-700 text-[10px] font-semibold text-[#d4b475] group-hover:border-[#c9a86a]">
                              확대
                            </span>
                          </button>
                        )}
                        <p className="text-xs text-stone-300 leading-relaxed">
                          {note.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )
              ) : clueObjects.length === 0 ? (
                <div className="py-12 px-6 text-center rounded-sm bg-[#0c0b0a]/50 border border-stone-800/80 space-y-1.5">
                  <p className="text-sm font-medium text-stone-300">
                    이 구역에서 수집한 단서가 아직 없습니다.
                  </p>
                  <p className="text-xs text-stone-500">
                    현장의 오브젝트를 클릭해 단서를 모으거나, 막힐 때는 [단서 훑기] 버튼으로 조사 가능한 지점을 훑어보세요.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {clueObjects.map((clue) => {
                    const isCrossed = !!crossedOutClues[clue.id];
                    return (
                      <div
                        key={clue.id}
                        className={`p-4 rounded-sm border transition ${
                          isCrossed
                            ? 'bg-[#0c0b0a]/60 border-stone-800 opacity-55'
                            : 'bg-stone-900/70 border-stone-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h3
                            className={`text-sm font-bold ${
                              isCrossed
                                ? 'line-through text-stone-500'
                                : 'text-[#d4b475]'
                            }`}
                          >
                            {clue.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onToggleCrossOut(clue.id)}
                            className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border transition ${
                              isCrossed
                                ? 'bg-stone-900 border-stone-600 text-stone-300 hover:bg-stone-800'
                                : 'bg-[#141210] border-stone-700 text-stone-400 hover:border-[#b93845] hover:text-[#f0b4ba]'
                            }`}
                          >
                            <Strikethrough className="w-3 h-3" />
                            {isCrossed ? '복구' : '제외'}
                          </button>
                        </div>
                        {hasClueVisual(clue) && (
                          <button
                            type="button"
                            onClick={() => setZoomedClue(clue)}
                            title="클릭해 증거 크게 보기"
                            className="relative group w-full mb-2.5 text-left rounded-sm overflow-hidden hover:ring-2 hover:ring-[#c9a86a] transition cursor-zoom-in"
                          >
                            <ClueVisual clue={clue} compact />
                            <span className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                            <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded-sm bg-[#0c0b0a]/90 border border-stone-700 text-[10px] font-semibold text-[#d4b475] group-hover:border-[#c9a86a]">
                              확대
                            </span>
                          </button>
                        )}
                        <p
                          className={`text-xs leading-relaxed ${
                            isCrossed
                              ? 'line-through text-stone-500'
                              : 'text-stone-300'
                          }`}
                        >
                          {clue.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : mainTab === 'suspects' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.values(story.suspects).map((s) => {
                const clearedSecret = !!flags[s.secretInterrogation.unlockFlag];
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-sm bg-stone-900/70 border border-stone-700 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {s.portrait && (
                          <button
                            type="button"
                            onClick={() => setZoomedSuspect(s)}
                            title="클릭해 초상화 크게 보기"
                            className="rounded-full overflow-hidden border border-[#c9a86a]/60 hover:border-amber-300 hover:scale-105 transition cursor-zoom-in shrink-0"
                          >
                            <img
                              src={s.portrait}
                              alt={s.name}
                              className="w-10 h-10 object-cover"
                            />
                          </button>
                        )}
                        <h3 className="text-base font-bold text-stone-100">
                          {s.name}
                        </h3>
                      </div>
                      {clearedSecret ? (
                        <span className="px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-[#101c16] text-[#86c9a5] border border-[#3e6b54]">
                          비밀 자백 확보
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-stone-800 text-stone-400">
                          미추궁
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-400">
                      표면 정보: <span className="text-stone-200">{s.surfaceRole}</span>
                    </p>
                    <div className="p-3 rounded-sm bg-[#0c0b0a]/70 border border-stone-800 text-xs leading-relaxed">
                      {clearedSecret ? (
                        <p className="text-[#a3d4ba] font-medium">
                          {s.secretInterrogation.testimonySummary}
                        </p>
                      ) : (
                        <p className="text-stone-500 italic">
                          [숨기는 비밀 / 알리바이] ??? — 단서를 모아 비밀 추궁에 성공하면 핵심 증언이 자동 기록됩니다.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-sm bg-[#0c0b0a]/80 border border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#d4b475]">
                    사건 개요
                  </span>
                  <span className="text-xs text-stone-400">
                    피해자: {story.meta.caseBrief.victim}
                  </span>
                </div>
                <div className="space-y-2">
                  {story.meta.caseBrief.timeline.map((item) => (
                    <div key={item.time} className="flex items-start gap-2.5 text-xs">
                      <span className="shrink-0 px-2 py-0.5 rounded bg-[#c9a86a]/15 text-[#d4b475] font-mono font-bold">
                        {item.time}
                      </span>
                      <span className="text-stone-300 leading-relaxed">{item.event}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold tracking-wider text-[#d95b67]">
                  최초 발견 현장 사진 & 초동 소견
                </h3>
                {story.meta.caseBrief.scenePhotos && story.meta.caseBrief.scenePhotos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {story.meta.caseBrief.scenePhotos.map((photo) => (
                      <button
                        key={photo.src}
                        type="button"
                        onClick={() =>
                          setZoomedClue({
                            title: photo.caption,
                            image: photo.src,
                            description:
                              '22:15 비상 마스터키로 서재 문을 열었을 때의 모습. 사진을 자세히 관찰해 보자.',
                          })
                        }
                        title="클릭해 현장 사진 크게 보기"
                        className="rounded-sm overflow-hidden border border-stone-700 hover:border-[#c9a86a] transition cursor-zoom-in bg-black text-left"
                      >
                        <div className="overflow-hidden bg-black">
                          <img
                            src={photo.src}
                            alt={photo.caption}
                            className="w-full h-36 object-cover scale-[1.07] object-center"
                          />
                        </div>
                        <div className="px-2.5 py-1.5 bg-[#0c0b0a]/90 border-t border-stone-800 text-[11px] font-semibold text-[#e3c891] flex items-center justify-between">
                          <span>{photo.caption}</span>
                          <span className="text-[10px] text-stone-400">확대</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {story.meta.caseBrief.forensic.map((f) => (
                    <div
                      key={f.label}
                      className="p-3 rounded-sm bg-stone-900/60 border border-stone-700 space-y-1"
                    >
                      <div className="text-xs font-bold text-[#d95b67]">{f.label}</div>
                      <p className="text-xs text-stone-300 leading-relaxed">{f.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold tracking-wider text-[#d4b475]">
                  용의자 4명 초기 주장 알리바이 (표면 진술)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {story.meta.caseBrief.surfaceAlibis.map((entry) => {
                    const s = story.suspects[entry.suspectId];
                    return (
                      <div
                        key={entry.suspectId}
                        className="p-3 rounded-sm bg-stone-900/60 border border-stone-700 space-y-1"
                      >
                        <div className="text-xs font-bold text-stone-100">
                          {s.name} <span className="font-normal text-stone-400">· {s.surfaceRole}</span>
                        </div>
                        <p className="text-xs text-stone-300 italic">"{entry.claim}"</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Clue Visual Zoom Lightbox (Image + Real Document/Screen UI) */}
      {zoomedClue && hasClueVisual(zoomedClue) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedClue.title}
          onClick={() => setZoomedClue(null)}
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 cursor-zoom-out animate-pop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full rounded-sm overflow-hidden border-2 border-[#c9a86a] bg-[#0c0b0a] shadow-2xl p-4 space-y-3"
          >
            <ClueVisual clue={zoomedClue} />
            <div className="pt-2 border-t border-stone-800">
              <div className="text-sm font-bold text-[#d4b475]">{zoomedClue.title}</div>
              <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                {zoomedClue.description}
              </p>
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
          aria-label={`${zoomedSuspect.name} 초상화 확대`}
          onClick={() => setZoomedSuspect(null)}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 cursor-zoom-out animate-pop-in"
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
            <div className="text-lg font-editorial font-bold text-stone-100">{zoomedSuspect.name}</div>
            <div className="text-xs text-stone-400 mt-0.5">바깥 영역 클릭 또는 Esc 키로 닫기</div>
          </div>
        </div>
      )}
    </div>
  );
}
