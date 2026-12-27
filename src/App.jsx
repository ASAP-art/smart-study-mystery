import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookOpen,
  ShieldAlert,
  Lock,
  MapPin,
  Briefcase,
  CheckCircle2,
  RotateCcw,
  Award,
  Volume2,
  VolumeX,
  Music,
  HelpCircle,
  X,
  ScanSearch,
} from 'lucide-react';
import story from './data/story.json';
import { sfx, bgm } from './utils/sound.js';
import RoomCanvas from './components/RoomCanvas.jsx';
import PuzzleModal from './components/PuzzleModal.jsx';
import NotebookModal from './components/NotebookModal.jsx';
import InterrogationModal from './components/InterrogationModal.jsx';
import BriefingScreen, { HOW_TO_PLAY_ITEMS } from './components/BriefingScreen.jsx';
import TitleScreen from './components/TitleScreen.jsx';
import ClueVisual, { hasClueVisual } from './components/ClueVisual.jsx';

const SAVE_KEY = 'smart_study_mystery_save_v1';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [hasSave, setHasSave] = useState(() => Boolean(loadSavedState()));
  const [screen, setScreen] = useState('prologue'); // prologue | play | true_ending | bad_ending
  const [currentRoomId, setCurrentRoomId] = useState('room_study');
  const [collectedClues, setCollectedClues] = useState([]);
  const [crossedOutClues, setCrossedOutClues] = useState({});
  const [inventory, setInventory] = useState([]);
  const [usedItems, setUsedItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [inspectedIds, setInspectedIds] = useState([]);
  const [flags, setFlags] = useState({});
  const [trustPoints, setTrustPoints] = useState(story.meta.maxTrustPoints);
  const [failCounts, setFailCounts] = useState({});
  const [retryCount, setRetryCount] = useState(0);
  const [hintUsedCount, setHintUsedCount] = useState(0);
  const [messageLog, setMessageLog] = useState(
    '2층 스마트 서재에 들어섰다. 방 곳곳의 오브젝트를 클릭해 단서를 수집하세요.',
  );

  // Modals, Toast & Dramatic Overlays
  const [activePuzzleId, setActivePuzzleId] = useState(null);
  const [activeSuspectId, setActiveSuspectId] = useState(null);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [muted, setMuted] = useState(false);
  const [bgmOn, setBgmOn] = useState(true);
  const [vignetteKey, setVignetteKey] = useState(0);
  const [cutIn, setCutIn] = useState(null); // { text, sub, variant: 'break' | 'culprit' }
  const [clueDetailModal, setClueDetailModal] = useState(null); // { header, clues: [...], buttonLabel }
  const [lastWrongRebuttal, setLastWrongRebuttal] = useState(null); // { name, text }
  const [scanPulseKey, setScanPulseKey] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [scanCooldownUntil, setScanCooldownUntil] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [hideLandscapeTip, setHideLandscapeTip] = useState(false);
  const [isTouchDevice] = useState(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches),
  );

  const toastTimerRef = useRef(null);
  const scanTimerRef = useRef(null);

  const SCAN_COOLDOWN_MS = isTouchDevice ? 60 * 1000 : 5 * 60 * 1000;
  const scanCooldownSec = Math.max(0, Math.ceil((scanCooldownUntil - nowTs) / 1000));

  useEffect(() => {
    if (scanCooldownSec <= 0) return;
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [scanCooldownSec > 0]);

  const formatCooldown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const triggerScanPulse = useCallback(() => {
    const room = story.rooms[currentRoomId];
    const hasScanTarget = room?.hotspots?.some((hs) => {
      if (hs.type === 'suspect') return false;
      if (hs.type === 'clue_pickup') return !collectedClues.includes(hs.rewardClue);
      if (hs.type === 'item_pickup') {
        return !inventory.includes(hs.rewardItem) && !usedItems.includes(hs.rewardItem);
      }
      if (hs.type === 'puzzle_item_use') return !flags[hs.setFlag];
      if (hs.type === 'puzzle_modal') {
        const p = story.puzzles?.[hs.puzzleId];
        return p ? !flags[p.unlockFlag] : false;
      }
      return !inspectedIds.includes(hs.id);
    });

    if (!hasScanTarget) {
      sfx.click();
      setMessageLog('이 공간에서 추가로 훑을 미조사 지점이 없다.');
      return;
    }

    const remaining = Math.max(0, Math.ceil((scanCooldownUntil - Date.now()) / 1000));
    if (remaining > 0) {
      sfx.error();
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      setMessageLog(
        `단서 훑기 재사용까지 ${m > 0 ? `${m}분 ` : ''}${s}초 남았다. 그동안 직접 현장을 살펴보자.`,
      );
      return;
    }
    sfx.click();
    const now = Date.now();
    setNowTs(now);
    setScanCooldownUntil(now + SCAN_COOLDOWN_MS);
    setScanPulseKey((k) => k + 1);
    setIsScanning(true);
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    scanTimerRef.current = setTimeout(() => {
      setIsScanning(false);
    }, 880);
  }, [
    currentRoomId,
    collectedClues,
    inventory,
    usedItems,
    flags,
    inspectedIds,
    scanCooldownUntil,
  ]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    };
  }, []);

  // Global keyboard shortcuts during gameplay (Esc to close topmost modal, Space to scan hotspots)
  useEffect(() => {
    if (screen !== 'play') return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (clueDetailModal) {
          setClueDetailModal(null);
        } else if (helpOpen) {
          setHelpOpen(false);
        } else if (notebookOpen) {
          setNotebookOpen(false);
        } else if (activePuzzleId) {
          setActivePuzzleId(null);
        } else if (activeSuspectId) {
          setActiveSuspectId(null);
        }
        return;
      }

      if (
        !clueDetailModal &&
        !helpOpen &&
        !notebookOpen &&
        !activePuzzleId &&
        !activeSuspectId
      ) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.code === 'Space') {
          if (document.activeElement?.matches?.('button:focus-visible, a:focus-visible')) {
            return;
          }
          e.preventDefault();
          triggerScanPulse();
          return;
        }
        if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          setNotebookOpen(true);
          return;
        }
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          const roomOrder = ['room_study', 'room_lounge', 'room_server'];
          const targetId = roomOrder[Number(e.key) - 1];
          const targetRoom = story.rooms[targetId];
          if (targetRoom && (!targetRoom.locked || flags.solved_p4_server_door)) {
            setCurrentRoomId(targetId);
            setMessageLog(`[${targetRoom.name}] 공간으로 이동했다.`);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    clueDetailModal,
    helpOpen,
    notebookOpen,
    activePuzzleId,
    activeSuspectId,
    flags.solved_p4_server_door,
    triggerScanPulse,
  ]);

  useEffect(() => {
    if (screen === 'play' && bgmOn) {
      bgm.setRoomMood(currentRoomId);
    }
  }, [currentRoomId, screen, bgmOn]);

  const toggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    bgm.setEnabled(next, currentRoomId);
  };

  // Auto-save progress to localStorage while playing
  useEffect(() => {
    if (screen !== 'play') return;
    try {
      const payload = {
        currentRoomId,
        collectedClues,
        crossedOutClues,
        inventory,
        usedItems,
        inspectedIds,
        flags,
        trustPoints,
        failCounts,
        retryCount,
        hintUsedCount,
        scanCooldownUntil,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      setHasSave(true);
    } catch {
      // Ignore storage quota errors
    }
  }, [
    screen,
    currentRoomId,
    collectedClues,
    crossedOutClues,
    inventory,
    usedItems,
    inspectedIds,
    flags,
    trustPoints,
    failCounts,
    retryCount,
    hintUsedCount,
    scanCooldownUntil,
  ]);

  const handleContinueSave = () => {
    const saved = loadSavedState();
    if (!saved) {
      setScreen('play');
      return;
    }
    setCurrentRoomId(saved.currentRoomId || 'room_study');
    setCollectedClues(saved.collectedClues || []);
    setCrossedOutClues(saved.crossedOutClues || {});
    setInventory(saved.inventory || []);
    setUsedItems(saved.usedItems || []);
    setInspectedIds(saved.inspectedIds || []);
    setFlags(saved.flags || {});
    setTrustPoints(saved.trustPoints ?? story.meta.maxTrustPoints);
    setFailCounts(saved.failCounts || {});
    setRetryCount(saved.retryCount || 0);
    setHintUsedCount(saved.hintUsedCount || 0);
    setNowTs(Date.now());
    setScanCooldownUntil(saved.scanCooldownUntil || 0);
    setMessageLog('이전 수사 기록을 다시 펼쳤다.');
    setScreen('play');
    if (bgmOn) bgm.start(saved.currentRoomId || 'room_study');
  };

  const handleStartFresh = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setHasSave(false);
    setCurrentRoomId('room_study');
    setCollectedClues([]);
    setCrossedOutClues({});
    setInventory([]);
    setUsedItems([]);
    setSelectedItem(null);
    setInspectedIds([]);
    setFlags({});
    setTrustPoints(story.meta.maxTrustPoints);
    setFailCounts({});
    setRetryCount(0);
    setHintUsedCount(0);
    setScanCooldownUntil(0);
    setMessageLog('2층 스마트 서재. 침묵 속에 짙은 나무 향기가 감돈다.');
    sfx.pageFlip();
    setScreen('briefing');
    if (bgmOn) bgm.start('room_study');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
  };

  const triggerCutIn = (text, sub, variant = 'break', duration = 1350) => {
    setCutIn({ id: Date.now(), text, sub, variant });
    setTimeout(() => {
      setCutIn(null);
    }, duration);
  };

  const showToast = (kind, title, detail) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), kind, title, detail });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3600);
  };

  const currentRoom = story.rooms[currentRoomId];

  // Dynamic 1-line investigation objective banner (no underground spoiler before discovery)
  const serverDiscovered = Boolean(
    flags.discovered_server_room ||
      flags.cleared_secret_dohyun ||
      flags.solved_p4_server_door,
  );

  const getObjectiveText = () => {
    if (!flags.solved_p1_diffuser || !flags.solved_p2_tablet) {
      return '2층 스마트 서재에서 강 회장의 정확한 사망 원인을 조사하라';
    }
    if (!serverDiscovered) {
      return '1층 라운지에서 용의자들의 진술과 숨겨진 비밀을 파헤쳐라';
    }
    if (!flags.solved_p4_server_door) {
      return '비밀 공간의 존재를 확인했다 — 1층 지하 보안문의 잠금을 해제하라';
    }
    if (!flags.solved_p6_panel) {
      return '지하 홈서버 제어실의 기록을 추출하고 숨겨진 물증을 확보하라';
    }
    return '모든 조각이 모였다 — 1층 라운지에서 진범을 지목하라';
  };

  // Room exploration progress (counts any hotspot clicked at least once)
  const roomInspectedCount = currentRoom.hotspots.filter((h) =>
    inspectedIds.includes(h.id),
  ).length;
  const roomTotalCount = currentRoom.hotspots.length;

  const markInspected = (id) => {
    setInspectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const addClues = (clueIds) => {
    setCollectedClues((prev) => {
      const next = [...prev];
      for (const id of clueIds) {
        if (id && !next.includes(id)) next.push(id);
      }
      return next;
    });
  };

  const addItem = (itemId) => {
    if (!itemId) return;
    setInventory((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
  };

  const consumeItemIfNeeded = (itemId) => {
    const item = story.items[itemId];
    if (item?.consumable) {
      setInventory((prev) => prev.filter((id) => id !== itemId));
      setUsedItems((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
      if (selectedItem === itemId) setSelectedItem(null);
    }
  };

  const handleHotspotClick = (hs) => {
    markInspected(hs.id);

    // Reveal hidden underground server room when player discovers wallpad code or basement door
    if (
      (hs.id === 'hs_study_wallpad' || hs.id === 'hs_lounge_serverdoor') &&
      !flags.discovered_server_room
    ) {
      setFlags((prev) => ({ ...prev, discovered_server_room: true }));
    }

    if (hs.type === 'inspect') {
      sfx.click();
      const pseudoClue = { id: hs.id, title: hs.label, description: hs.text, image: hs.image };
      if (hasClueVisual(pseudoClue)) {
        setClueDetailModal({
          header: `현장 관찰 — ${hs.label}`,
          clues: [pseudoClue],
          buttonLabel: '확인',
        });
      } else {
        showToast('inspect', hs.label, hs.text);
      }
      setMessageLog(`[${hs.label}] ${hs.text}`);
      return;
    }

    if (hs.type === 'item_pickup') {
      if (inventory.includes(hs.rewardItem) || usedItems.includes(hs.rewardItem)) {
        sfx.click();
        setMessageLog(`[${hs.label}] 이미 챙긴 물건이다.`);
      } else {
        sfx.clue();
        addItem(hs.rewardItem);
        const itemName = story.items[hs.rewardItem].name;
        showToast('item', `도구 확보 — ${itemName}`, hs.text);
        setMessageLog(`도구 확보: ${itemName} — ${hs.text}`);
      }
      return;
    }

    if (hs.type === 'clue_pickup') {
      const clue = story.clues[hs.rewardClue];
      const alreadyHas = collectedClues.includes(hs.rewardClue);
      if (!alreadyHas) {
        sfx.clue();
        addClues([hs.rewardClue]);
      } else {
        sfx.click();
      }
      if (hasClueVisual(clue)) {
        setClueDetailModal({
          header: alreadyHas ? `단서 재확인` : `새로운 단서 확보`,
          clues: [clue],
          buttonLabel: alreadyHas ? '확인' : '수첩에 기록하고 닫기',
        });
      } else if (!alreadyHas) {
        showToast('clue', `단서 확보 — ${clue.title}`, hs.text || clue.description);
      }
      setMessageLog(
        alreadyHas
          ? `[${clue.title}] ${hs.text || clue.description}`
          : `단서 확보: [${clue.title}] — ${hs.text || clue.description}`,
      );
      return;
    }

    if (hs.type === 'puzzle_item_use') {
      if (flags[hs.setFlag]) {
        sfx.click();
        setMessageLog(`[${hs.label}] 이미 열어본 곳이다. (${hs.afterText})`);
        return;
      }
      const hasRequired = inventory.includes(hs.requiredItem);
      if (selectedItem === hs.requiredItem || hasRequired) {
        if (selectedItem !== hs.requiredItem) {
          sfx.click();
          const equipMsg = `하단 도구 바에서 '${story.items[hs.requiredItem].name}'을(를) 선택해 장착한 뒤 다시 확인해 보자.`;
          showToast('locked', `도구 장착 필요 — ${hs.label}`, equipMsg);
          setMessageLog(`[${hs.label}] ${hs.beforeText} (${equipMsg})`);
          return;
        }
        sfx.unlock();
        setFlags((prev) => ({ ...prev, [hs.setFlag]: true }));
        if (hs.rewardClue) {
          addClues([hs.rewardClue]);
          setClueDetailModal({
            header: `잠금 해제 — ${hs.label}`,
            clues: [story.clues[hs.rewardClue]],
          });
        } else {
          showToast('puzzle', `잠금 해제 — ${hs.label}`, hs.afterText);
        }
        if (hs.rewardItem) addItem(hs.rewardItem);
        consumeItemIfNeeded(hs.requiredItem);
        setMessageLog(`잠금 해제: ${hs.afterText}`);
      } else {
        sfx.error();
        showToast('locked', `잠겨 있음 — ${hs.label}`, hs.beforeText);
        setMessageLog(`[${hs.label}] ${hs.beforeText}`);
      }
      return;
    }

    if (hs.type === 'puzzle_modal') {
      const puzzle = story.puzzles[hs.puzzleId];
      if (flags[puzzle.unlockFlag]) {
        if (puzzle.unlockRoom && story.rooms[puzzle.unlockRoom]) {
          sfx.click();
          setCurrentRoomId(puzzle.unlockRoom);
          setMessageLog(`[${story.rooms[puzzle.unlockRoom].name}] 공간으로 이동했다.`);
        } else {
          setMessageLog(`[${puzzle.title}] 이미 해제되었다. (${puzzle.successText})`);
        }
      } else {
        setActivePuzzleId(hs.puzzleId);
      }
      return;
    }

    if (hs.type === 'suspect') {
      setActiveSuspectId(hs.suspectId);
    }
  };

  const handleSolvePuzzle = (puzzle) => {
    sfx.unlock();
    setFlags((prev) => ({ ...prev, [puzzle.unlockFlag]: true }));
    setActivePuzzleId(null);
    if (puzzle.rewardClues && puzzle.rewardClues.length > 0) {
      addClues(puzzle.rewardClues);
      setClueDetailModal({
        header: `잠금 해제 — ${puzzle.title}`,
        clues: puzzle.rewardClues.map((id) => story.clues[id]).filter(Boolean),
      });
    } else {
      showToast('puzzle', `잠금 해제 — ${puzzle.title}`, puzzle.successText);
    }
    setMessageLog(puzzle.successText);
  };

  const handleAttemptSecret = (suspectId, submittedSlots) => {
    const suspect = story.suspects[suspectId];
    const secret = suspect.secretInterrogation;
    const isMatch = secret.slots.every((slotDef, idx) =>
      slotDef.validClues.includes(submittedSlots[idx]),
    );

    if (isMatch) {
      sfx.breakThrough();
      setFlags((prev) => ({ ...prev, [secret.unlockFlag]: true }));
      if (secret.rewardItem) addItem(secret.rewardItem);
      setFailCounts((prev) => ({ ...prev, [suspectId]: 0 }));
      triggerCutIn('모순 돌파', `${suspect.name}의 숨겨진 비밀을 밝혀냈다`, 'break', 1200);
      setMessageLog(`${suspect.name} 자백 확보 — ${secret.testimonySummary}`);
      return { ok: true, message: secret.successText };
    }

    sfx.error();
    setFailCounts((prev) => ({ ...prev, [suspectId]: (prev[suspectId] || 0) + 1 }));
    return { ok: false, message: secret.failText };
  };

  const handleAttemptCulprit = (suspectId, submittedSlots) => {
    const suspect = story.suspects[suspectId];
    const culpritDef = suspect.culpritInterrogation;

    const isMatch =
      !!culpritDef &&
      culpritDef.slots.every((slotDef, idx) =>
        slotDef.validClues.includes(submittedSlots[idx]),
      );

    if (isMatch) {
      sfx.culpritDramatic();
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch {
        // ignore
      }
      setHasSave(false);
      setActiveSuspectId(null);
      triggerCutIn(
        '범인은 바로 당신이다!',
        `진범 ${suspect.name.split(' ')[0]} 검거 완료`,
        'culprit',
        1400,
      );
      setTimeout(() => {
        setScreen('true_ending');
      }, 1350);
      return { ok: true, message: culpritDef.successText };
    }

    sfx.heartBreak();
    setVignetteKey((k) => k + 1);
    const failMessage =
      culpritDef?.failText ||
      suspect.culpritFailText ||
      '근거 없는 지목입니다! (신뢰도 -1)';
    const nextTrust = trustPoints - 1;
    setTrustPoints(nextTrust);
    if (nextTrust <= 0) {
      setLastWrongRebuttal({ name: suspect.name, text: failMessage });
      setTimeout(() => {
        setActiveSuspectId(null);
        setScreen('bad_ending');
      }, 1500);
    }
    return {
      ok: false,
      message: failMessage,
    };
  };

  const handleRetryFromBadEnding = () => {
    setRetryCount((c) => c + 1);
    setTrustPoints(story.meta.maxTrustPoints);
    setScreen('play');
    setCurrentRoomId('room_lounge');
    setMessageLog('수사 기록을 정리하고 1층 라운지로 돌아왔다.');
  };

  const getDetectiveRank = () => {
    if (retryCount === 0 && hintUsedCount === 0) return { grade: 'S', title: '전설의 명탐정' };
    if (retryCount === 0) return { grade: 'A', title: '예리한 수사관' };
    if (retryCount === 1) return { grade: 'B', title: '집요한 탐정' };
    return { grade: 'C', title: '신입 탐정' };
  };

  // --- TITLE / PROLOGUE SCREEN (Movie Poster Neo-Noir) ---
  if (screen === 'prologue') {
    const saved = loadSavedState();
    return (
      <TitleScreen
        story={story}
        hasSave={hasSave}
        savedClueCount={saved?.collectedClues?.length || 0}
        savedInspectedCount={saved?.inspectedIds?.length || 0}
        onContinue={handleContinueSave}
        onStartFresh={handleStartFresh}
      />
    );
  }

  // --- BRIEFING SCREEN (4-slide Case File) ---
  if (screen === 'briefing') {
    return (
      <BriefingScreen
        story={story}
        onFinish={() => {
          setScreen('play');
          if (bgmOn) bgm.start('room_study');
        }}
      />
    );
  }

  // --- TRUE ENDING SCREEN ---
  if (screen === 'true_ending') {
    const rank = getDetectiveRank();
    const culpritSuspect = Object.values(story.suspects).find((s) => s.culpritInterrogation);
    return (
      <div className="min-h-screen bg-[#0c0b0a] flex items-center justify-center p-6 film-grain">
        <div className="max-w-2xl w-full rounded-sm bg-[#141210] border border-[#c9a86a]/50 p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-stone-800 pb-5">
            <div>
              <h1 className="text-2xl font-editorial font-extrabold text-stone-100">
                {story.endings.trueEnding.title}
              </h1>
              <p className="text-xs text-[#d4b475] mt-1">
                탐정 등급 {rank.grade} · {rank.title}
              </p>
            </div>
            <div className="flex flex-col items-center justify-center w-16 h-16 rounded-sm bg-[#c9a86a]/15 border border-[#c9a86a]">
              <Award className="w-4 h-4 text-[#c9a86a]" />
              <span className="text-2xl font-editorial font-black text-[#e3c891] leading-none">
                {rank.grade}
              </span>
            </div>
          </div>

          {culpritSuspect?.culpritInterrogation?.successText && (
            <div className="p-4 rounded-sm bg-[#0c0b0a] border border-stone-800 text-sm font-editorial text-[#e3c891] italic leading-relaxed">
              "{culpritSuspect.culpritInterrogation.successText}"
            </div>
          )}

          <div className="space-y-3 text-sm text-stone-300 leading-relaxed">
            {story.endings.trueEnding.epilogue.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="pt-3 border-t border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400 tabular-nums">
            <span>사건 종결 기록</span>
            <div className="flex items-center gap-4">
              <span>
                수집 단서 <strong className="text-[#d4b475]">{collectedClues.length}/{Object.keys(story.clues).length}</strong>
              </span>
              <span>
                재도전 <strong className="text-stone-200">{retryCount}회</strong>
              </span>
              <span>
                힌트 <strong className="text-stone-200">{hintUsedCount}회</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartFresh}
            className="w-full py-3 rounded-sm bg-stone-900 border border-stone-700 text-stone-200 font-semibold text-sm hover:border-[#c9a86a] transition"
          >
            처음부터 다시 플레이
          </button>
        </div>
      </div>
    );
  }

  // --- BAD ENDING SCREEN ---
  if (screen === 'bad_ending') {
    return (
      <div className="min-h-screen bg-[#0c0b0a] flex items-center justify-center p-6 film-grain">
        <div className="max-w-xl w-full rounded-sm bg-[#141210] border border-[#8f2430]/70 p-8 shadow-2xl space-y-5">
          <h1 className="text-2xl font-editorial font-extrabold text-stone-100">
            {story.endings.badEnding.title}
          </h1>
          {lastWrongRebuttal && (
            <div className="p-4 rounded-sm bg-[#1f1012] border border-[#8f2430]/70 text-xs sm:text-sm text-[#f0b4ba] leading-relaxed">
              <div className="font-bold text-[#d95b67] mb-1">{lastWrongRebuttal.name}의 반박</div>
              <p className="italic">"{lastWrongRebuttal.text}"</p>
            </div>
          )}
          <p className="text-sm text-stone-300 leading-relaxed">
            {story.endings.badEnding.description}
          </p>
          <div className="p-4 rounded-sm bg-[#0c0b0a] border border-[#c9a86a]/40 text-sm text-[#e3c891] leading-relaxed">
            {serverDiscovered
              ? story.endings.badEnding.hint
              : '힌트: 아직 결정적인 증거가 부족합니다. 먼저 용의자들의 [숨기는 비밀 추궁]을 통해 숨겨진 알리바이와 저택의 비밀을 밝혀내세요.'}
          </div>
          <button
            type="button"
            onClick={handleRetryFromBadEnding}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-sm bg-[#c9a86a] text-[#0c0b0a] font-bold text-sm hover:bg-[#d7ba82] transition"
          >
            <RotateCcw className="w-4 h-4" />
            진행도 유지하고 다시 추리하기 (기회 복구)
          </button>
        </div>
      </div>
    );
  }

  // --- MAIN PLAY SCREEN (Single-viewport desktop game frame) ---
  const loungeSuspectHotspots =
    currentRoomId === 'room_lounge'
      ? currentRoom.hotspots.filter((hs) => hs.type === 'suspect')
      : [];

  return (
    <div className="min-h-screen lg:h-dvh lg:overflow-hidden bg-[#0c0b0a] text-stone-100 flex flex-col film-grain">
      {/* Top HUD (strict single row on desktop; 2-row readable layout on <640px mobile) */}
      <header className="shrink-0 border-b border-stone-800/90 bg-[#141210]/95 backdrop-blur px-3 sm:px-4 py-2 sm:py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2.5 min-w-0 text-xs sm:text-sm font-editorial text-[#d4b475]">
            <span className="w-1.5 h-1.5 bg-[#c9a86a] shrink-0" />
            <span className="truncate">{getObjectiveText()}</span>
          </div>

          <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-1.5 sm:gap-2 shrink-0">
            {/* Help / How to Play Button */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              title="수사 수칙"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[#0c0b0a] border border-stone-800 text-stone-400 hover:text-[#d4b475] hover:border-stone-600 text-xs font-medium transition"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">수칙</span>
            </button>

            {/* Return to Title / Menu */}
            <button
              type="button"
              onClick={() => setScreen('prologue')}
              title="타이틀 화면으로 (자동 저장됨)"
              className="px-2.5 py-1.5 rounded-sm bg-[#0c0b0a] border border-stone-800 text-stone-400 hover:text-stone-100 hover:border-stone-600 text-xs font-medium transition"
            >
              메뉴
            </button>

            {/* Grouped Audio Controls (배경음 / 효과음) */}
            <div className="flex items-center rounded-sm bg-[#0c0b0a] border border-stone-800 divide-x divide-stone-800">
              <button
                type="button"
                onClick={toggleBgm}
                title={bgmOn ? '배경음 끄기' : '배경음 켜기'}
                className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition ${
                  bgmOn
                    ? 'text-[#d4b475] hover:text-[#e3c891]'
                    : 'text-stone-500 hover:text-stone-300'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{bgmOn ? '배경음' : '끔'}</span>
              </button>
              <button
                type="button"
                onClick={toggleMute}
                title={muted ? '효과음 켜기' : '효과음 끄기'}
                aria-label={muted ? '효과음 켜기' : '효과음 끄기'}
                className="p-1.5 text-stone-300 hover:text-[#d4b475] transition"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-stone-500" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Trust points (unified noir shield badge) */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#0c0b0a] border text-xs tabular-nums ${
                trustPoints < story.meta.maxTrustPoints
                  ? 'border-[#b93845] text-[#f0a5ad]'
                  : 'border-stone-800 text-stone-300'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#c84b59] shrink-0" />
              <span className="hidden md:inline text-stone-400">지목 기회</span>
              <span className="font-mono font-bold text-[#e3c891]">
                {trustPoints}/{story.meta.maxTrustPoints}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setNotebookOpen(true)}
              title="수사 수첩 열기 (단축키: N)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#c9a86a] text-[#0c0b0a] font-bold text-xs sm:text-sm hover:bg-[#d7ba82] transition tabular-nums"
            >
              <BookOpen className="w-4 h-4" />
              <span>수첩 ({collectedClues.length})</span>
            </button>
          </div>
        </div>
        {/* Mobile-only full objective row (zero truncation on 375px screens) */}
        <div className="sm:hidden mt-2 pt-2 border-t border-stone-800/80 flex items-start gap-2 text-xs font-editorial text-[#d4b475] leading-snug">
          <span className="w-1.5 h-1.5 bg-[#c9a86a] shrink-0 mt-1.5" />
          <span>{getObjectiveText()}</span>
        </div>
      </header>

      {/* Mobile portrait-only dismissible landscape hint */}
      {!hideLandscapeTip && (
        <div className="hidden max-sm:portrait:flex items-center justify-between gap-2 px-3 py-1.5 bg-[#1a1612] border-b border-[#c9a86a]/30 text-[11px] text-[#e3c891]">
          <span>가로 모드로 돌리면 현장을 더 넓고 정확하게 탐색할 수 있습니다.</span>
          <button
            type="button"
            onClick={() => setHideLandscapeTip(true)}
            aria-label="가로 모드 안내 닫기"
            className="p-2 -mr-1.5 text-stone-400 hover:text-stone-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-h-0 max-w-7xl w-full mx-auto px-4 py-2.5 flex flex-col gap-2.5">
        {/* Room Navigation + Hotspot Scan + Exploration Counter */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {Object.values(story.rooms)
              .filter((r) => !r.locked || serverDiscovered)
              .map((r) => {
                const isLocked = r.locked && !flags.solved_p4_server_door;
                const isCurrent = r.id === currentRoomId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => {
                      setCurrentRoomId(r.id);
                      setMessageLog(`[${r.name}] 공간으로 이동했다.`);
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs sm:text-sm font-bold border transition ${
                      isCurrent
                        ? 'bg-[#c9a86a]/15 text-[#e3c891] border-[#c9a86a]'
                        : isLocked
                          ? 'bg-[#141210]/60 text-stone-500 border-stone-800 cursor-not-allowed'
                          : 'bg-[#141210] text-stone-400 border-stone-800 hover:text-stone-100 hover:border-stone-600'
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-3.5 h-3.5 text-[#c9a86a]" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5" />
                    )}
                    {r.name}
                  </button>
                );
              })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={scanCooldownSec > 0}
              onClick={triggerScanPulse}
              title={
                scanCooldownSec === 0
                  ? `조사 가능한 지점을 잠시 비춥니다 (${isTouchDevice ? '1분 쿨타임' : '단축키: Space · 5분 쿨타임'})`
                  : `단서 훑기 재사용 대기 중 (${formatCooldown(scanCooldownSec)})`
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm border text-xs transition tabular-nums ${
                scanCooldownSec === 0
                  ? 'bg-[#141210] border-stone-800 text-stone-300 hover:border-[#c9a86a] hover:text-[#e3c891]'
                  : 'bg-[#0c0b0a] border-stone-800/70 text-stone-500 cursor-not-allowed'
              }`}
            >
              <ScanSearch
                className={`w-3.5 h-3.5 ${
                  scanCooldownSec === 0 ? 'text-[#c9a86a]' : 'text-stone-600'
                }`}
              />
              <span>
                {scanCooldownSec === 0
                  ? '단서 훑기'
                  : `단서 훑기 (${formatCooldown(scanCooldownSec)})`}
              </span>
              {scanCooldownSec === 0 && (
                <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] font-mono rounded-sm bg-[#0c0b0a] border border-stone-700 text-stone-400">
                  Space
                </kbd>
              )}
            </button>

            <div className="px-3 py-1.5 rounded-sm bg-[#141210] border border-stone-800 text-xs text-stone-400 tabular-nums">
              {currentRoom.name} 탐색
              <span className="font-mono font-bold text-[#d4b475] ml-1.5">
                {roomInspectedCount}/{roomTotalCount}
              </span>
            </div>
          </div>
        </div>

        {/* Dedicated Lounge Suspect Cast Bar (Option 2 — outside canvas, never truncated or occluding art) */}
        {loungeSuspectHotspots.length > 0 && (
          <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2">
            {loungeSuspectHotspots.map((hs) => {
              const s = story.suspects[hs.suspectId];
              const cleared = !!flags[`cleared_secret_${hs.suspectId}`];
              return (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => handleHotspotClick(hs)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-sm border text-left transition ${
                    cleared
                      ? 'bg-[#101c16] border-[#3e6b54] hover:border-[#5a9a7a]'
                      : 'bg-[#141210] border-stone-800 hover:border-[#c9a86a]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {s?.portrait && (
                      <img
                        src={s.portrait}
                        alt={s.name}
                        className="w-9 h-9 rounded-full object-cover border border-[#c9a86a]/60 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-editorial font-bold text-stone-100 leading-snug">
                        {hs.label}
                      </div>
                      <div className="hidden sm:block text-[11px] text-stone-400 truncate mt-0.5">
                        {s?.surfaceRole}
                      </div>
                    </div>
                  </div>
                  {cleared && (
                    <span className="shrink-0 px-2 py-0.5 rounded-sm text-[10px] font-bold border bg-[#1a3326] border-[#3e6b54] text-[#86c9a5]">
                      자백 확보
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Room Canvas (strict 16:9 container query fit on desktop; natural aspect-video on mobile) */}
        <div className="lg:flex-1 lg:min-h-0 lg:[container-type:size] flex items-center justify-center">
          <RoomCanvas
            room={currentRoom}
            puzzles={story.puzzles}
            inspectedIds={inspectedIds}
            flags={flags}
            collectedClues={collectedClues}
            inventory={inventory}
            usedItems={usedItems}
            scanPulseKey={scanPulseKey}
            isScanning={isScanning}
            onHotspotClick={handleHotspotClick}
          />
        </div>

        {/* Red Vignette Flash on Trust Point Loss */}
        {vignetteKey > 0 && (
          <div
            key={`vig-${vignetteKey}`}
            className="fixed inset-0 z-[60] pointer-events-none animate-vignette-flash"
            style={{
              background:
                'radial-gradient(circle at center, transparent 35%, rgba(185, 56, 69, 0.65) 100%)',
            }}
          />
        )}

        {/* Dramatic Cut-in Banner (editorial neo-noir style, no arcade skew) */}
        {cutIn && (
          <div className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center bg-black/65 backdrop-blur-[2px]">
            <div
              key={cutIn.id}
              className={`w-full py-8 px-6 text-center border-y-2 shadow-2xl animate-cut-in ${
                cutIn.variant === 'culprit'
                  ? 'bg-[#140b0d]/95 border-[#b93845] text-stone-100'
                  : 'bg-[#11100e]/95 border-[#c9a86a] text-stone-100'
              }`}
            >
              <div className="text-3xl sm:text-5xl font-editorial font-black tracking-wider drop-shadow-lg">
                {cutIn.text}
              </div>
              <div className="text-xs sm:text-sm font-medium mt-2.5 text-[#d4b475] tracking-widest">
                {cutIn.sub}
              </div>
            </div>
          </div>
        )}

        {/* Clue / Item / Puzzle Toast Popup (unified noir palette + aria-live) */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            onClick={() => setToast(null)}
            className={`fixed top-16 right-4 z-40 max-w-sm p-4 rounded-sm border bg-[#141210]/95 backdrop-blur shadow-2xl cursor-pointer animate-pop-in ${
              toast.kind === 'puzzle'
                ? 'border-[#5a9a7a] text-stone-100'
                : toast.kind === 'locked'
                  ? 'border-[#b93845] text-stone-100'
                  : toast.kind === 'inspect'
                    ? 'border-stone-600 text-stone-100'
                    : 'border-[#c9a86a] text-stone-100'
            }`}
          >
            <div
              className={`text-[11px] font-bold tracking-wider ${
                toast.kind === 'puzzle'
                  ? 'text-[#86c9a5]'
                  : toast.kind === 'locked'
                    ? 'text-[#e07a84]'
                    : 'text-[#d4b475]'
              }`}
            >
              {toast.kind === 'puzzle'
                ? '잠금 해제'
                : toast.kind === 'item'
                  ? '도구 확보'
                  : toast.kind === 'locked'
                    ? '잠김'
                    : toast.kind === 'inspect'
                      ? '현장 관찰'
                      : '단서 확보'}
            </div>
            <div className="text-sm font-bold mt-0.5 text-stone-100">{toast.title}</div>
            <div className="text-xs text-stone-300 mt-1 leading-relaxed">
              {toast.detail}
            </div>
          </div>
        )}

        {/* Bottom Panel: Message Log + Tool Inventory (always above the fold) */}
        <div className="shrink-0 grid grid-cols-1 lg:grid-cols-3 gap-2.5">
          <div
            aria-live="polite"
            className="lg:col-span-2 px-4 py-3 rounded-sm bg-[#141210] border border-stone-800 min-h-[68px] flex items-center"
          >
            <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">{messageLog}</p>
          </div>

          <div className="px-4 py-2.5 rounded-sm bg-[#141210] border border-stone-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-stone-400">
              <Briefcase className="w-3.5 h-3.5 text-[#c9a86a]" />
              보유 도구 (선택해 장착 후 사용)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {inventory.length === 0 && usedItems.length === 0 && (
                <span className="text-xs text-stone-500">아직 확보한 도구가 없다.</span>
              )}
              {inventory.map((id) => {
                const item = story.items[id];
                const isSelected = selectedItem === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      setSelectedItem(isSelected ? null : id)
                    }
                    className={`px-2.5 py-1 rounded-sm text-xs font-semibold border transition ${
                      isSelected
                        ? 'bg-[#c9a86a] text-[#0c0b0a] border-[#d7ba82]'
                        : 'bg-[#0c0b0a] text-stone-200 border-stone-700 hover:border-[#c9a86a]'
                    }`}
                  >
                    {item.name} {isSelected && '· 장착'}
                  </button>
                );
              })}
              {usedItems.map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs bg-[#0c0b0a] text-stone-500 border border-stone-800 line-through"
                >
                  <CheckCircle2 className="w-3 h-3 text-[#5a9a7a]" />
                  {story.items[id].name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Help / How to Play Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="수사 수칙"
          onClick={() => setHelpOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-sm bg-[#141210] border border-stone-700 shadow-2xl overflow-hidden animate-pop-in"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800 bg-[#0c0b0a]/70">
              <div className="flex items-center gap-2 text-[#d4b475] font-editorial font-bold">
                <HelpCircle className="w-5 h-5" />
                <span>수사 수칙</span>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="수사 수칙 닫기"
                className="p-1 rounded-sm text-stone-400 hover:text-white hover:bg-stone-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HOW_TO_PLAY_ITEMS.map((item) => {
                const IconComp = item.Icon;
                return (
                  <div
                    key={item.title}
                    className="p-4 rounded-sm bg-[#0c0b0a] border border-stone-800 space-y-1.5"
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
        </div>
      )}

      {/* Clue Detail Modal for Puzzle Rewards & Visual Clues */}
      {clueDetailModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={clueDetailModal.header}
          onClick={() => setClueDetailModal(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-sm bg-[#141210] border border-[#c9a86a]/70 shadow-2xl overflow-hidden animate-pop-in"
          >
            <div className="px-5 py-4 border-b border-stone-800 bg-[#0c0b0a]">
              <h2 className="text-lg font-editorial font-bold text-stone-100">
                {clueDetailModal.header}
              </h2>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              {clueDetailModal.clues.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-sm bg-[#0c0b0a]/80 border border-stone-800 space-y-3"
                >
                  {hasClueVisual(c) && <ClueVisual clue={c} />}
                  <div className="text-sm font-bold text-[#d4b475]">{c.title}</div>
                  <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                    {c.description}
                  </p>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-stone-800 flex justify-end">
              <button
                type="button"
                onClick={() => setClueDetailModal(null)}
                className="px-5 py-2 rounded-sm bg-[#c9a86a] text-[#0c0b0a] font-bold text-sm hover:bg-[#d7ba82] transition"
              >
                {clueDetailModal.buttonLabel || '수첩에 기록하고 닫기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals (Notebook rendered last at z-[60] so it can overlay Puzzle/Interrogation for cross-referencing) */}
      {activePuzzleId && (
        <PuzzleModal
          puzzle={story.puzzles[activePuzzleId]}
          inventory={inventory}
          onSolve={handleSolvePuzzle}
          onOpenNotebook={() => setNotebookOpen(true)}
          onClose={() => setActivePuzzleId(null)}
        />
      )}

      {activeSuspectId && (
        <InterrogationModal
          suspect={story.suspects[activeSuspectId]}
          story={story}
          collectedClues={collectedClues}
          crossedOutClues={crossedOutClues}
          flags={flags}
          trustPoints={trustPoints}
          failCount={failCounts[activeSuspectId] || 0}
          onAttemptSecret={handleAttemptSecret}
          onAttemptCulprit={handleAttemptCulprit}
          onUseHint={() => setHintUsedCount((c) => c + 1)}
          onOpenNotebook={() => setNotebookOpen(true)}
          onClose={() => setActiveSuspectId(null)}
        />
      )}

      {notebookOpen && (
        <NotebookModal
          story={story}
          collectedClues={collectedClues}
          crossedOutClues={crossedOutClues}
          inspectedIds={inspectedIds}
          flags={flags}
          onToggleCrossOut={(id) =>
            setCrossedOutClues((prev) => ({ ...prev, [id]: !prev[id] }))
          }
          onClose={() => setNotebookOpen(false)}
        />
      )}
    </div>
  );
}
