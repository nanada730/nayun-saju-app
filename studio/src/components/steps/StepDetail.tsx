/**
 * StepDetail.tsx — 「04 · 세부 조정」
 * 팬톤 기반 팔레트 · 의상/배경/포인트 HEX · 얼굴 특징 조합 30종 · 개별 조정.
 */
import { FACE_COMBOS, PALETTES, faceComboById } from '../../lib/styles';
import type { Palette, Persona } from '../../lib/types';
import { Field } from '../ui';

const ROLE_KEYS: { key: keyof Pick<Palette, 'main' | 'sub' | 'bg' | 'point' | 'deco'>; label: string }[] = [
  { key: 'main', label: '의상 메인' },
  { key: 'sub', label: '의상 보조' },
  { key: 'bg', label: '배경' },
  { key: 'point', label: '포인트' },
  { key: 'deco', label: '장식' },
];

export function StepDetail({
  persona,
  update,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
}) {
  const activeCombo = faceComboById(persona.faceComboId);
  const combosFor = (gender: Persona['gender']) => FACE_COMBOS.filter((c) => c.gender === gender);

  return (
    <div className="stack">
      <Field label="팬톤 기반 컬러 팔레트" hint="카드를 고르면 다섯 색이 한 번에 바뀝니다">
        <div className="paletteRow">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`palette${persona.paletteId === p.id ? ' is-active' : ''}`}
              onClick={() => update({ paletteId: p.id, palette: p })}
              title={p.pantone}
            >
              <span className="palette__chips">
                {[p.main, p.sub, p.bg, p.point, p.deco].map((color) => (
                  <i key={color} style={{ background: color }} />
                ))}
              </span>
              <strong>{p.name}</strong>
              <span>{p.pantone}</span>
            </button>
          ))}
        </div>
      </Field>

      <Field label="색 직접 조정" hint="HEX 값을 직접 넣어도 됩니다">
        <div className="hexRow">
          {ROLE_KEYS.map((role) => (
            <label key={role.key} className="hexField">
              <span>{role.label}</span>
              <span className="hexField__input">
                <input
                  type="color"
                  value={persona.palette[role.key]}
                  onChange={(event) =>
                    update({
                      paletteId: 'custom',
                      palette: { ...persona.palette, id: 'custom', name: '직접 조정', [role.key]: event.target.value },
                    })
                  }
                  aria-label={`${role.label} 색상 선택`}
                />
                <input
                  className="input input--mono"
                  value={persona.palette[role.key]}
                  onChange={(event) =>
                    update({
                      paletteId: 'custom',
                      palette: { ...persona.palette, id: 'custom', name: '직접 조정', [role.key]: event.target.value },
                    })
                  }
                  aria-label={`${role.label} HEX`}
                />
              </span>
            </label>
          ))}
        </div>
      </Field>

      <Field label="얼굴 특징 조합 30종" hint={activeCombo ? activeCombo.label : '조합을 고르면 아래 값이 채워집니다'}>
        <select
          className="input"
          value={persona.faceComboId ?? ''}
          onChange={(event) => {
            const combo = FACE_COMBOS.find((c) => c.id === event.target.value);
            if (!combo) {
              update({ faceComboId: null });
              return;
            }
            update({
              faceComboId: combo.id,
              gender: combo.gender,
              face: {
                faceShape: combo.faceShape,
                eyes: combo.eyes,
                brows: combo.brows,
                lips: combo.lips,
                hair: combo.hair,
                point: combo.point,
              },
            });
          }}
        >
          <option value="">조합을 고르지 않고 직접 조정</option>
          <optgroup label={`여성 ${combosFor('female').length}종`}>
            {combosFor('female').map((combo) => (
              <option key={combo.id} value={combo.id}>
                {combo.label} · {combo.faceShape}
              </option>
            ))}
          </optgroup>
          <optgroup label={`남성 ${combosFor('male').length}종`}>
            {combosFor('male').map((combo) => (
              <option key={combo.id} value={combo.id}>
                {combo.label} · {combo.faceShape}
              </option>
            ))}
          </optgroup>
        </select>
      </Field>

      <div className="grid3">
        {(
          [
            ['faceShape', '얼굴형'],
            ['eyes', '눈'],
            ['brows', '눈썹'],
            ['lips', '입술'],
            ['hair', '머리 색·모양'],
            ['point', '나만의 포인트'],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              className="input"
              value={persona.face[key]}
              onChange={(event) => update({ face: { ...persona.face, [key]: event.target.value } })}
            />
          </Field>
        ))}
      </div>

      <p className="hint">
        지금 팔레트: {persona.palette.name} · 이 값이 릴스 배경·자막·카드뉴스 색으로 함께 쓰입니다.
      </p>
    </div>
  );
}
