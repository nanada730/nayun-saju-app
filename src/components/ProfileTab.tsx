import { useState } from 'react';
import type { BirthInput } from '../lib/engine';
import { DAY_BOUNDARY_LABEL, PLACES, formatBirth } from '../lib/engine';
import type { Profile } from '../lib/profiles';
import { APP_VERSION, appVersionLabel, ENGINE_VERSION, RULESET_VERSION } from '../lib/version';
import type { LegalKind } from './LegalSheet';
import { IconCheck, IconEdit, IconPlus, IconTrash } from './Icons';

interface Props {
  profiles: Profile[];
  activeId: string | null;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onEdit: (p: Profile) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onOpenLegal?: (kind: LegalKind) => void;
}

export function ProfileTab({ profiles, activeId, onSwitch, onAdd, onEdit, onDelete, onClearAll, onOpenLegal }: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const active = profiles.find((p) => p.id === activeId) ?? profiles[0];

  return (
    <div className="fade-in">
      <div className="section-title" style={{ marginTop: 10 }}>
        <h2>저장한 프로필</h2>
        <span>{profiles.length}명 · 이 기기에만</span>
      </div>

      <div className="card">
        {profiles.length === 0 && <p className="tiny">저장된 프로필이 없어요.</p>}
        {profiles.map((p) => (
          <div className="profile-item" key={p.id}>
            <div className="info">
              <div className="name">
                {p.name}
                {p.id === activeId && <span className="chip gold" style={{ fontSize: 9.5 }}>보는 중</span>}
              </div>
              <div className="meta">{formatBirth(p.input)}</div>
            </div>
            <div className="actions">
              <button
                className={`icon-btn${p.id === activeId ? ' active' : ''}`}
                aria-label={`${p.name} 프로필 보기`}
                onClick={() => onSwitch(p.id)}
              >
                <IconCheck width={15} height={15} />
              </button>
              <button className="icon-btn" aria-label={`${p.name} 프로필 수정`} onClick={() => onEdit(p)}>
                <IconEdit width={15} height={15} />
              </button>
              <button className="icon-btn" aria-label={`${p.name} 프로필 삭제`} onClick={() => setConfirmId(p.id)}>
                <IconTrash width={15} height={15} />
              </button>
            </div>
          </div>
        ))}
        <button className="btn btn-block" style={{ marginTop: 12 }} onClick={onAdd}>
          <IconPlus width={15} height={15} /> 프로필 추가하기
        </button>
      </div>

      {confirmId && (
        <div className="card" style={{ marginTop: 12, borderColor: 'rgba(138,58,48,0.3)' }}>
          <p style={{ margin: '0 0 10px', fontSize: 12.5, lineHeight: 1.7 }}>
            이 프로필을 이 기기에서 지울까요? 저장한 입력값도 함께 사라지고 되돌릴 수 없어요.
          </p>
          <div className="form-actions">
            <button className="btn" onClick={() => setConfirmId(null)}>취소</button>
            <button
              className="btn btn-danger"
              onClick={() => {
                onDelete(confirmId);
                setConfirmId(null);
              }}
            >
              지우기
            </button>
          </div>
        </div>
      )}

      {active && (
        <>
          <div className="section-title">
            <h2>이 프로필의 계산 설정</h2>
            <span>{active.name}</span>
          </div>
          <div className="card">
            <SettingRow label="달력" value={active.input.calendar === 'solar' ? '양력' : `음력${active.input.isLeapMonth ? ' 윤달' : ''}`} />
            <SettingRow label="출생 시각" value={active.input.unknownTime ? '모름 (삼주 모드)' : `${String(active.input.hour).padStart(2, '0')}:${String(active.input.minute).padStart(2, '0')}`} />
            <SettingRow
              label="진태양시"
              value={
                active.input.trueSolarTime
                  ? `켜짐 · ${PLACES.find((p) => p.id === active.input.placeId)?.name ?? '서울'}`
                  : '꺼짐 (표준시 그대로)'
              }
            />
            <SettingRow label="야자시 관법" value={active.input.unknownTime ? '해당 없음' : DAY_BOUNDARY_LABEL[active.input.dayBoundary as BirthInput['dayBoundary']]} />
            <button className="btn btn-block" style={{ marginTop: 12 }} onClick={() => onEdit(active)}>
              <IconEdit width={15} height={15} /> 설정 바꾸기
            </button>
          </div>
        </>
      )}

      <div className="section-title">
        <h2>앱 정보</h2>
      </div>
      <div className="card">
        <SettingRow label="앱 버전" value={appVersionLabel} />
        <SettingRow label="계산 규칙표" value={`v${RULESET_VERSION} (규칙표)`} />
        <SettingRow label="계산 엔진" value={`manseryeok ${ENGINE_VERSION}`} />
        <SettingRow label="절입표" value="한국천문연구원 기준 (1800~2300)" />
        <SettingRow label="저장 위치" value="이 브라우저 localStorage" />
        <SettingRow label="서버 전송" value="없음" />
        <p className="tiny" style={{ marginTop: 12 }}>
          사주 계산은 모두 이 기기 안에서 이뤄져요. 이름·생년월일시가 서버로 전송되지 않아서 로그인도 필요 없어요.
          브라우저 데이터를 지우면 저장한 프로필도 함께 사라집니다.
        </p>
        <nav className="legal-links" aria-label="약관 및 정책" style={{ marginTop: 14, justifyContent: 'flex-start' }}>
          <button type="button" className="link-btn" onClick={() => onOpenLegal?.('privacy')}>개인정보처리방침</button>
          <span aria-hidden="true">·</span>
          <button type="button" className="link-btn" onClick={() => onOpenLegal?.('terms')}>이용약관</button>
        </nav>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">데이터 관리</div>
        {!confirmClear ? (
          <button className="btn btn-danger btn-block" style={{ marginTop: 10 }} onClick={() => setConfirmClear(true)}>
            저장한 프로필 모두 지우기
          </button>
        ) : (
          <>
            <p style={{ margin: '10px 0', fontSize: 12.5, lineHeight: 1.7 }}>
              모든 프로필과 입력값을 이 기기에서 지워요. 되돌릴 수 없어요.
            </p>
            <div className="form-actions">
              <button className="btn" onClick={() => setConfirmClear(false)}>취소</button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
              >
                모두 지우기
              </button>
            </div>
          </>
        )}
      </div>

      <p className="tiny" style={{ marginTop: 16, textAlign: 'center' }}>
        만든 사람: 달빛사주 · 달빛 토끼 도사 · 버전 {APP_VERSION}
      </p>
    </div>
  );
}

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="setting-row">
      <span>{label}</span>
      <span className="value">{value}</span>
    </div>
  );
}
