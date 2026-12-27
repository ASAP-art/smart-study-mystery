import React from 'react';

export const DOC_CLUE_IDS = new Set([
  'clue_dohyun_audit',
  'clue_seoyeon_patent',
  'clue_chaeyoung_divorce',
  'clue_jinwoo_warning',
  'clue_allergy_rx409',
  'clue_dohyun_coup',
  'clue_seoyeon_diary',
  'clue_jinwoo_article',
  'clue_fake_resignation',
  'clue_fake_old_pill',
  'clue_heartrate_2158',
  'clue_dohyun_margincall',
  'clue_chaeyoung_broker',
  'clue_cctv_timeline',
  'clue_server_2147_denied',
  'clue_server_2153_kill',
  'hs_study_will',
  'hs_server_map',
  'hs_lounge_towel',
]);

export function hasClueVisual(clue) {
  if (!clue) return false;
  return Boolean(clue.image) || DOC_CLUE_IDS.has(clue.id);
}

export default function ClueVisual({ clue, compact = false }) {
  if (!clue) return null;

  if (clue.image) {
    return (
      <div className="rounded-sm overflow-hidden border border-stone-700 bg-black">
        <img
          src={clue.image}
          alt={clue.title}
          className={`w-full ${compact ? 'h-32 object-cover' : 'max-h-72 object-contain mx-auto'}`}
        />
      </div>
    );
  }

  const wrapClass = compact
    ? 'rounded-sm overflow-hidden border border-stone-700 text-[10px] leading-snug select-none pointer-events-none max-h-36'
    : 'rounded-sm overflow-hidden border border-stone-600 text-xs sm:text-sm leading-relaxed shadow-xl';

  switch (clue.id) {
    case 'clue_dohyun_audit':
      return (
        <div className={`${wrapClass} bg-stone-100 text-stone-900 p-4 font-serif relative`}>
          <div className="flex justify-between items-center border-b-2 border-stone-800 pb-1.5 mb-2">
            <span className="font-bold tracking-wider">아르카디아 내부 감사팀</span>
            <span className="px-1.5 py-0.5 border border-rose-700 text-rose-700 font-sans text-[10px] font-bold">
              대외비
            </span>
          </div>
          <div className="font-bold text-center mb-2">자금 유출 특별 감사 초안</div>
          <div className="space-y-1 text-stone-700">
            <div>• 유출 규모: <strong className="text-rose-800">50억 원</strong> (해외 불명 계좌)</div>
            <div className="flex items-center gap-1.5">
              <span>• 책임자명:</span>
              <span className="inline-block px-4 py-0.5 bg-stone-900 text-stone-900 rounded-sm blur-[1px]">
                잉크번짐
              </span>
              <span className="text-[10px] text-stone-500">(잉크 번짐으로 판독 불가)</span>
            </div>
            <div>• 조치 예정: 익일 오전 검찰 고발장 접수</div>
          </div>
        </div>
      );

    case 'clue_seoyeon_patent':
      return (
        <div className={`${wrapClass} bg-amber-50 text-stone-900 p-4 font-serif border-amber-900/30`}>
          <div className="text-center border-b border-stone-400 pb-1.5 mb-2">
            <div className="text-[10px] tracking-widest text-stone-500">서울중앙지방법원</div>
            <div className="font-extrabold text-sm">특허권 침해 소송 판결문</div>
          </div>
          <div className="space-y-1 text-stone-800">
            <div className="flex justify-between">
              <span>원고: (주)한성보안 대표 한민수</span>
              <span>피고: (주)아르카디아</span>
            </div>
            <div>주문: 원고의 청구를 기각한다. (원고 패소 · 파산 확정)</div>
            <div className="pt-1.5 text-right font-bold text-stone-900">
              선고일자: <span className="underline decoration-rose-600 decoration-2">2021년 11월 04일</span>
            </div>
          </div>
        </div>
      );

    case 'clue_chaeyoung_divorce':
      return (
        <div className={`${wrapClass} bg-white text-slate-900 p-4 font-serif`}>
          <div className="flex justify-between items-center border-b-2 border-slate-900 pb-1 mb-2">
            <span className="font-extrabold">이 혼 소 장 (초안)</span>
            <span className="text-[10px] text-slate-500">법무법인 정원</span>
          </div>
          <div className="space-y-1 text-slate-800">
            <div>원고: 강태산 / 피고: <strong>윤채영</strong></div>
            <div>청구 취지: 피고의 저택 미술품 무단 반출 및 위작 교체 적발에 따른 혼전 계약 위반.</div>
            <div className="p-1.5 mt-1 bg-rose-50 border border-rose-200 text-rose-900 font-bold">
              ※ 재산 분할 및 유언 상속분: 0원 (전액 삭감)
            </div>
          </div>
        </div>
      );

    case 'clue_jinwoo_warning':
      return (
        <div className={`${wrapClass} bg-slate-100 text-slate-900 p-3.5 font-sans space-y-1.5`}>
          <div className="text-[10px] text-slate-500 border-b border-slate-300 pb-1 flex justify-between">
            <span>FROM: 강태산 회장</span>
            <span>TO: 박진우 원장</span>
          </div>
          <div className="p-2 bg-white border-y border-dashed border-slate-400">
            박 원장, 신제품 임상 데이터 조작 건 내부 고발이 접수됐네.
          </div>
          <div className="p-2 bg-white border-y border-dashed border-slate-400">
            오늘 밤 유언장 서명 직후, 자네 재단 기부 조항을 전면 취소하고
          </div>
          <div className="p-2 bg-white border-y border-dashed border-slate-400 font-semibold text-rose-900">
            의사 면허 박탈 및 형사 고발을 진행할 테니 그리 알게. — 강태산
          </div>
        </div>
      );

    case 'clue_allergy_rx409':
      return (
        <div className={`${wrapClass} bg-slate-950 text-slate-100 p-4 border-sky-700/60`}>
          <div className="flex justify-between items-center border-b border-stone-800 pb-1.5 mb-2">
            <span className="text-sky-400 font-bold">아르카디아 헬스케어 · 개인 진료 요약</span>
            <span className="text-[10px] text-stone-400">환자: 강태산(68)</span>
          </div>
          <div className="p-2.5 rounded-sm bg-rose-950/60 border border-rose-600/60 text-rose-200 mb-2">
            <div className="font-bold text-rose-300">중증 아나필락시스 주의</div>
            <div>변성 시더우드 합성 향료 (코드 <strong>RX-409</strong> 계열) 흡입 시 5분 내 치명적 쇼크 유발.</div>
          </div>
          <div className="text-slate-300 flex justify-between text-[11px]">
            <span>필수 조치: 응급 에피펜 상시 비치</span>
            <span className="text-amber-300 font-semibold">전담 주치의: 박진우</span>
          </div>
        </div>
      );

    case 'clue_dohyun_coup':
      return (
        <div className={`${wrapClass} bg-amber-100 text-stone-900 p-4 font-serif shadow-inner`}>
          <div className="border-b border-amber-900/20 pb-1 mb-2 text-[10px] text-amber-900/70">
            구겨진 메모지 (강도현 외투 안주머니)
          </div>
          <div className="space-y-1.5 italic font-medium">
            <p>• 내일 오전 10시 긴급 이사회 소집 완료</p>
            <p>• 사외이사 4명 찬성 확보 → 강태산 회장 해임안 상정</p>
            <p>• 오늘 밤 22:15 유언장 서명만 막으면 끝!</p>
          </div>
          <div className="mt-2 pt-1.5 border-t border-dashed border-amber-800/30 text-right font-mono font-bold text-rose-800">
            10시 / 50억 → 1050
          </div>
        </div>
      );

    case 'clue_seoyeon_diary':
      return (
        <div className={`${wrapClass} bg-stone-900 text-stone-100 p-4 font-serif border-stone-600`}>
          <div className="flex justify-between items-center border-b border-stone-700 pb-1.5 mb-2">
            <span className="px-2 py-0.5 border border-stone-400 text-stone-200 text-[10px]">
              11월 04일 (아버지 기일)
            </span>
            <span className="text-[10px] text-stone-400">한서연 다이어리</span>
          </div>
          <p className="italic text-stone-200 leading-relaxed">
            "강태산에게 빼앗긴 한성보안 특허 원본 코드 USB. 오늘 밤 서재에서 그것만 되찾으면 5년의 잠입과 복수는 끝난다."
          </p>
        </div>
      );

    case 'clue_jinwoo_article':
      return (
        <div className={`${wrapClass} bg-stone-200 text-stone-950 p-4 font-serif`}>
          <div className="flex justify-between text-[10px] border-b-2 border-stone-900 pb-1 mb-2 font-sans font-bold">
            <span>대한경제신문 · IT/바이오</span>
            <span>스크랩 기사</span>
          </div>
          <div className="font-extrabold text-sm sm:text-base leading-snug mb-1.5">
            아르카디아 차세대 스마트 헬스케어, 박진우 원장 공동개발 자문 위촉
          </div>
          <p className="text-stone-700 text-[11px]">
            강태산 회장은 가문 주치의 박진우 원장을 헬스케어 스마트홈 시스템 공동개발 자문으로 위촉하고, 저택 내 생체·환경 중앙 서버 관리자 권한을 부여했다.
          </p>
        </div>
      );

    case 'clue_fake_resignation':
      return (
        <div className={`${wrapClass} bg-white text-slate-900 p-4 font-serif relative`}>
          <div className="absolute top-3 right-3 px-2 py-1 border-2 border-rose-600 text-rose-600 font-sans font-extrabold text-[10px] rotate-12 rounded">
            인사팀 반려
          </div>
          <div className="text-center font-extrabold text-base mb-2">사 직 서 (초안)</div>
          <div className="space-y-1 text-slate-700">
            <div>성명: 한서연 (비서실)</div>
            <div>사유: 일신상의 사유</div>
            <div className="pt-1 font-bold text-slate-900">
              작성일: 2026년 11월 12일 (1개월 전)
            </div>
          </div>
        </div>
      );

    case 'clue_fake_old_pill':
      return (
        <div className={`${wrapClass} bg-sky-50 text-slate-900 p-4 font-sans`}>
          <div className="flex justify-between border-b border-sky-300 pb-1 mb-2 font-bold text-sky-900">
            <span>의 료 처 방 전</span>
            <span className="text-rose-700">발급일: 2026-06-18</span>
          </div>
          <div className="space-y-1 text-slate-700">
            <div>환자 성명: <strong>윤채영</strong></div>
            <div>처방 약품: 졸피뎀 (불면증 치료)</div>
            <div className="text-[10px] text-slate-500 pt-1">
              ※ 발급일로부터 6개월 경과 (유효기간 만료)
            </div>
          </div>
        </div>
      );

    case 'clue_heartrate_2158':
      return (
        <div className={`${wrapClass} bg-slate-950 text-emerald-300 p-4 font-mono`}>
          <div className="flex justify-between text-[10px] text-stone-400 mb-2">
            <span>스마트워치 · 심박수 기록</span>
            <span className="text-rose-400 font-bold">21:58 심정지</span>
          </div>
          <svg viewBox="0 0 320 64" className="w-full h-14 bg-slate-900/90 rounded border border-slate-800 mb-2">
            <polyline
              fill="none"
              stroke="#34d399"
              strokeWidth="2"
              points="0,36 30,36 36,20 42,46 48,36 90,36 96,22 102,44 108,36 150,36"
            />
            <polyline
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.2"
              points="150,36 160,12 168,54 176,10 184,56 192,14 202,52 214,36 320,36"
            />
          </svg>
          <div className="grid grid-cols-4 gap-1 text-[10px] text-center">
            <div className="p-1 rounded bg-slate-900">21:40<br />수면(62)</div>
            <div className="p-1 rounded bg-slate-900">21:42<br />정상(61)</div>
            <div className="p-1 rounded bg-rose-950/60 text-rose-300">21:54<br />폭주(158)</div>
            <div className="p-1 rounded bg-rose-900/70 text-white font-bold">21:58<br />심정지(0)</div>
          </div>
        </div>
      );

    case 'clue_dohyun_margincall':
      return (
        <div className={`${wrapClass} bg-slate-950 text-slate-100 p-4 font-sans border-slate-600`}>
          <div className="flex justify-between text-[10px] text-slate-400 mb-2">
            <span>강도현 스마트폰 · 알림</span>
            <span>21:08 수신</span>
          </div>
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/70 space-y-1">
            <div className="text-xs font-extrabold text-rose-300">
              [긴급] 해외 가상자산 마진콜 경고
            </div>
            <p className="text-slate-100 text-[11px]">
              내일 정오까지 추가 증거금 <strong>50억 원</strong> 미납 시 전액 강제 청산 및 채권 추심이 개시됩니다.
            </p>
          </div>
        </div>
      );

    case 'clue_chaeyoung_broker':
      return (
        <div className={`${wrapClass} bg-slate-900 text-slate-100 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5`}>
          <div className="p-3 rounded-lg bg-stone-950 border border-amber-500/50 font-serif">
            <div className="text-[10px] text-amber-400 tracking-widest">GENEVA ART BROKER</div>
            <p className="text-[11px] text-stone-200 mt-1.5 italic">
              "진품 수령 완료. 잔금 30억 스위스 계좌 송금 예정. 저택 CCTV 주의."
            </p>
          </div>
          <div className="p-3 rounded-sm bg-stone-950 border border-stone-700 font-mono text-[11px]">
            <div className="text-emerald-400 font-bold mb-1">발신 통화 기록</div>
            <div>상대: 제네바 브로커</div>
            <div className="text-amber-300 font-bold mt-0.5">21:49 ~ 21:57 (8분 12초)</div>
          </div>
        </div>
      );

    case 'clue_cctv_timeline':
      return (
        <div className={`${wrapClass} bg-slate-950 text-sky-200 p-3.5 font-mono text-[11px] space-y-1`}>
          <div className="text-sky-400 font-bold border-b border-slate-800 pb-1 mb-1.5">
            [CCTV · 라운지/복도 통합 동선 로그]
          </div>
          <div><span className="text-slate-400">21:15</span> 강도현 미니 바 체류 (박진우 복도 통과)</div>
          <div><span className="text-slate-400">21:30</span> 박진우 2층 서재 입실 (3분 체류)</div>
          <div><span className="text-slate-400">21:42</span> 한서연 2층 서재 입실 (2분 체류)</div>
          <div><span className="text-slate-400">21:47</span> 윤채영 지하 계단 이동 (1분 후 복귀)</div>
          <div><span className="text-slate-400">21:49~21:57</span> 윤채영 라운지 테라스 통화</div>
          <div><span className="text-slate-400">21:50~22:00</span> 강도현 · 한서연 라운지 말다툼</div>
          <div><span className="text-slate-400">21:51~21:59</span> 박진우 라운지 시야 이탈</div>
        </div>
      );

    case 'clue_server_2147_denied':
      return (
        <div className={`${wrapClass} bg-slate-950 text-rose-300 p-4 font-mono`}>
          <div className="text-[10px] text-stone-400 mb-1.5">지하 보안문 출입 기록</div>
          <div className="p-2.5 rounded-sm bg-rose-950/60 border border-rose-600/60 space-y-1">
            <div>시각 : 2026-12-26 <strong>21:47:12</strong></div>
            <div>카드 : 윤채영 (가족 구성원)</div>
            <div className="text-rose-400 font-extrabold">결과 : ACCESS DENIED (관리자 권한 없음)</div>
          </div>
        </div>
      );

    case 'clue_server_2153_kill':
      return (
        <div className={`${wrapClass} bg-slate-950 text-cyan-200 p-4 font-mono`}>
          <div className="text-[10px] text-stone-400 mb-1.5">홈서버 중앙 제어 수동 조작 기록</div>
          <div className="p-2.5 rounded-sm bg-cyan-950/50 border border-cyan-500/60 space-y-1">
            <div>시각 : 2026-12-26 <strong>21:53:04</strong></div>
            <div>계정 : <strong className="text-[#d4b475]">헬스케어 자문 (관리자)</strong></div>
            <div className="text-rose-400 font-bold">
              명령 : 2층 서재 환기 팬 OFF + 디퓨저 100% + 비상 해제 차단
            </div>
          </div>
        </div>
      );

    case 'hs_study_will':
      return (
        <div className={`${wrapClass} bg-amber-50 text-stone-900 p-5 font-serif border-amber-900/40`}>
          <div className="text-center border-b-2 border-stone-800 pb-2 mb-3">
            <div className="text-[10px] tracking-widest text-stone-500">ARCADIA GROUP · 공정증서 초안</div>
            <div className="font-extrabold text-base mt-0.5">유 언 장 (개정본)</div>
          </div>
          <p className="text-stone-800 leading-relaxed">
            본인 강태산은 2026년 12월 26일 <strong>22시 15분</strong>부로 기존 유언장(가족 및 재단 상속 조항 일체)을 <strong>전면 폐기</strong>한다.
          </p>
          <div className="mt-4 pt-2 border-t border-dashed border-stone-400 flex justify-between text-xs text-stone-600">
            <span>작성인: 강 태 산</span>
            <span className="italic text-rose-700 font-semibold">(서명란: 미서명)</span>
          </div>
        </div>
      );

    case 'hs_server_map':
      return (
        <div className={`${wrapClass} bg-slate-950 text-cyan-200 p-4 font-mono border-cyan-700/60`}>
          <div className="flex justify-between text-[10px] text-cyan-400 border-b border-cyan-900 pb-1.5 mb-2">
            <span>지하 홈서버 제어실</span>
            <span>비상구 안내도</span>
          </div>
          <div className="p-3 rounded-sm bg-cyan-950/30 border border-cyan-800/60 space-y-1.5 text-xs">
            <div>• 유일 출입구: <strong>1층 라운지 직통 계단 (보안문)</strong></div>
            <div>• 외부 비상구: <strong className="text-rose-400">없음 (완전 지하 밀폐 구조)</strong></div>
            <div>• 환기 덕트: 2층 서재 연결 소형 덕트 (폭 25cm, 통행 불가)</div>
          </div>
        </div>
      );

    case 'hs_lounge_towel':
      return (
        <div className={`${wrapClass} bg-[#141210] text-stone-200 p-5 border-[#c9a86a]/40`}>
          <div className="text-[10px] tracking-widest text-[#d4b475] border-b border-stone-800 pb-1.5 mb-2.5 font-semibold">
            1층 손님용 화장실 · 현장 관찰 메모
          </div>
          <div className="space-y-1.5 text-xs sm:text-sm">
            <div>• 세면대 상태: <strong className="text-stone-100">물방울 없이 완전히 마름</strong></div>
            <div>• 수건 촉감: <strong className="text-[#e3c891]">이미 차갑게 식어 거의 마른 상태</strong></div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
