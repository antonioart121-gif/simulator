import { useEffect, useRef, useState } from 'react';
import { SKILL_CONFIG } from '../../sim/config';
import {
  ATTRIBUTE_DEFS,
  EYE_COLORS,
  HAIR_COLORS,
  MEDIEVAL_FEMALE_NAMES,
  MEDIEVAL_MALE_NAMES,
  MEDIEVAL_SURNAMES,
  NEGATIVE_TRAITS,
  ORIGINS,
  OUTFIT_COLORS,
  POSITIVE_TRAITS,
  SKIN_TONES,
} from '../../sim/data/character';
import type {
  Appearance,
  AttributeId,
  CharacterCreationInput,
  Direction,
  NegativeTraitId,
  OriginId,
  PositiveTraitId,
  Sex,
} from '../../sim/types';
import { drawCharacterSprite } from '../game/assets/proceduralTextures';

interface CharacterCreatorProps {
  onConfirm: (input: CharacterCreationInput) => void;
  onCancel: () => void;
}

const DEFAULT_ATTRS: Record<AttributeId, number> = {
  forca: 5,
  agilidade: 5,
  resistencia: 5,
  intelecto: 5,
  carisma: 5,
  percecao: 5,
  sobrevivencia: 5,
  comando: 5,
};

export function CharacterCreator({ onConfirm, onCancel }: CharacterCreatorProps) {
  const [firstName, setFirstName] = useState('Alden');
  const [lastName, setLastName] = useState('Thornwell');
  const [sex, setSex] = useState<Sex>('masculino');
  const [age, setAge] = useState(24);
  const [origin, setOrigin] = useState<OriginId>('cacador');
  const [withRelatives, setWithRelatives] = useState(true);

  const [appearance, setAppearance] = useState<Appearance>({
    sex: 'masculino',
    faceStyle: 0,
    skinTone: SKIN_TONES[1],
    hairStyle: 1,
    hairColor: HAIR_COLORS[1],
    eyeColor: EYE_COLORS[1],
    beardStyle: 1,
    build: 'media',
    height: 'media',
    outfitStyle: 0,
    outfitColor: OUTFIT_COLORS[0],
  });

  const [attributes, setAttributes] = useState<Record<AttributeId, number>>({ ...DEFAULT_ATTRS });
  const [positiveTraits, setPositiveTraits] = useState<PositiveTraitId[]>(['corajoso', 'prudente']);
  const [negativeTrait, setNegativeTrait] = useState<NegativeTraitId>('desconfiado');
  const [previewDir, setPreviewDir] = useState<Direction>('down');
  const [tab, setTab] = useState<'identidade' | 'origem' | 'atributos' | 'tracos'>('identidade');
  const [error, setError] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setAppearance((prev) => ({
      ...prev,
      sex,
      beardStyle: sex === 'feminino' ? 0 : prev.beardStyle,
    }));
  }, [sex]);

  // Render animado da pré-visualização da personagem
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let animId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      if (now - last > 280) {
        last = now;
        frame = (frame + 1) % 4;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      // Fundo relva simples com moldura sutil
      ctx.fillStyle = '#334d2c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#436939';
      ctx.beginPath();
      ctx.ellipse(canvas.width / 2, canvas.height - 22, 54, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCharacterSprite(ctx, appearance, previewDir, frame, 4, 16, 8);
      animId = requestAnimationFrame(draw);
    };
    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [appearance, previewDir]);

  const totalSpent = Object.values(attributes).reduce((a, b) => a + (b - SKILL_CONFIG.attributeBase), 0);
  const pointsLeft = SKILL_CONFIG.attributePointsToSpend - totalSpent;

  const adjustAttr = (id: AttributeId, delta: number) => {
    setAttributes((prev) => {
      const next = prev[id] + delta;
      if (next < SKILL_CONFIG.attributeBase || next > SKILL_CONFIG.attributeMaxCreation) return prev;
      if (delta > 0 && pointsLeft <= 0) return prev;
      return { ...prev, [id]: next };
    });
  };

  const togglePositiveTrait = (id: PositiveTraitId) => {
    setPositiveTraits((prev) => {
      if (prev.includes(id)) return prev.filter((t) => t !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const randomizeName = () => {
    const pool = sex === 'masculino' ? MEDIEVAL_MALE_NAMES : MEDIEVAL_FEMALE_NAMES;
    setFirstName(pool[Math.floor(Math.random() * pool.length)]);
    setLastName(MEDIEVAL_SURNAMES[Math.floor(Math.random() * MEDIEVAL_SURNAMES.length)]);
  };

  const handleSubmit = () => {
    if (!firstName.trim() || !lastName.trim()) {
      setError('Indicai o nome e o sobrenome da vossa personagem.');
      return;
    }
    if (positiveTraits.length !== 2) {
      setError('Escolhei exatamente 2 traços positivos.');
      return;
    }
    if (pointsLeft !== 0) {
      setError(`Distribuí todos os pontos de atributo (restam ${pointsLeft}).`);
      return;
    }
    setError(null);
    onConfirm({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      age,
      origin,
      appearance,
      attributes,
      positiveTraits,
      negativeTrait,
      withRelatives,
    });
  };

  const currentOrigin = ORIGINS.find((o) => o.id === origin)!;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#140f0a]/92">
      <div className="panel-wood w-full max-w-5xl rounded-md overflow-hidden flex flex-col max-h-[92vh]">
        {/* Cabeçalho */}
        <div className="px-6 py-4 border-b border-[#57432b] flex items-center justify-between bg-[#1d1610]">
          <div>
            <h1 className="font-display text-xl text-[#f3dfb0] tracking-wide">Criação de Personagem</h1>
            <p className="text-xs text-[#b8a586]">Defini a vossa identidade antes de chegar a Alderhaven.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onCancel} className="btn-wood px-4 py-2 rounded text-xs cursor-pointer">
              Voltar
            </button>
            <button type="button" onClick={handleSubmit} className="btn-brass px-5 py-2 rounded text-xs font-display tracking-wide cursor-pointer">
              Iniciar Jornada
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto medieval-scroll grid grid-cols-1 md:grid-cols-12">
          {/* Coluna Esquerda: Pré-visualização ao vivo */}
          <div className="md:col-span-4 p-6 border-b md:border-b-0 md:border-r border-[#4c3b28] flex flex-col items-center bg-[#1f1812]">
            <canvas
              ref={previewCanvasRef}
              width={160}
              height={148}
              className="rounded border border-[#7a6038] shadow-lg mb-3"
              aria-label="Pré-visualização da personagem"
            />
            <div className="flex gap-1.5 mb-4">
              {(['down', 'left', 'right', 'up'] as Direction[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPreviewDir(d)}
                  className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                    previewDir === d ? 'bg-[#9c722e] text-white' : 'btn-wood'
                  }`}
                >
                  {d === 'down' ? 'Frente' : d === 'up' ? 'Costas' : d === 'left' ? 'Esq.' : 'Dir.'}
                </button>
              ))}
            </div>

            <div className="w-full text-sm space-y-2 border-t border-[#4a3926] pt-4 text-[#e6d6b8]">
              <div className="font-display text-base text-[#f0d89d] text-center">
                {firstName || '—'} {lastName || '—'}
              </div>
              <div className="text-xs text-center text-[#bfa988]">
                {age} anos · {sex === 'masculino' ? 'Homem' : 'Mulher'} · {currentOrigin.name}
              </div>
              <div className="text-xs text-[#cab89a] pt-2 leading-relaxed">
                <strong className="text-[#e6be6c]">Traços:</strong>{' '}
                {[...positiveTraits, negativeTrait]
                  .map((t) => [...POSITIVE_TRAITS, ...NEGATIVE_TRAITS].find((x) => x.id === t)?.name)
                  .join(', ')}
              </div>
              <div className="text-xs text-[#cab89a]">
                <strong className="text-[#e6be6c]">Moedas iniciais:</strong>{' '}
                <span className="font-mono-num">{currentOrigin.startingCoins}</span>
              </div>
              <div className="text-xs text-[#cab89a]">
                <strong className="text-[#e6be6c]">Pontos por distribuir:</strong>{' '}
                <span className={`font-mono-num ${pointsLeft === 0 ? 'text-[#7fd17a]' : 'text-[#f0c060]'}`}>
                  {pointsLeft}
                </span>
              </div>
            </div>

            {error && (
              <div className="mt-4 w-full text-xs text-[#ffb4a8] bg-[#4a1e19] border border-[#9e3d33] rounded px-3 py-2">
                {error}
              </div>
            )}
          </div>

          {/* Coluna Direita: Abas de personalização */}
          <div className="md:col-span-8 flex flex-col">
            <div className="flex border-b border-[#4c3b28] px-4 pt-3 gap-1 bg-[#241c15]">
              {(
                [
                  ['identidade', 'Identidade e Aparência'],
                  ['origem', 'Origem'],
                  ['atributos', 'Atributos'],
                  ['tracos', 'Traços'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`px-4 py-2 text-xs font-display tracking-wide rounded-t cursor-pointer border-b-2 transition-colors ${
                    tab === key
                      ? 'bg-[#2e241b] text-[#f3d999] border-[#c9973e]'
                      : 'text-[#b5a184] border-transparent hover:text-[#efe0be]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-5 flex-1">
              {tab === 'identidade' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Nome próprio</span>
                      <input
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        maxLength={24}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-3 py-2 text-sm text-[#f3ead6] focus:outline-none focus:border-[#c9973e]"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Sobrenome (Casa)</span>
                      <input
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        maxLength={24}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-3 py-2 text-sm text-[#f3ead6] focus:outline-none focus:border-[#c9973e]"
                      />
                    </label>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={randomizeName}
                        className="btn-wood w-full py-2 px-3 rounded text-xs cursor-pointer"
                      >
                        Nome aleatório
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Sexo</span>
                      <select
                        value={sex}
                        onChange={(e) => setSex(e.target.value as Sex)}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-2.5 py-2 text-sm text-[#f3ead6]"
                      >
                        <option value="masculino">Masculino</option>
                        <option value="feminino">Feminino</option>
                      </select>
                    </label>
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Idade ({age} anos)</span>
                      <input
                        type="range"
                        min={16}
                        max={45}
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        className="w-full mt-2 accent-[#c9973e]"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Constituição</span>
                      <select
                        value={appearance.build}
                        onChange={(e) => setAppearance((p) => ({ ...p, build: e.target.value as Appearance['build'] }))}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-2.5 py-2 text-sm text-[#f3ead6]"
                      >
                        <option value="esguia">Esguia</option>
                        <option value="media">Média</option>
                        <option value="robusta">Robusta</option>
                      </select>
                    </label>
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Altura</span>
                      <select
                        value={appearance.height}
                        onChange={(e) => setAppearance((p) => ({ ...p, height: e.target.value as Appearance['height'] }))}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-2.5 py-2 text-sm text-[#f3ead6]"
                      >
                        <option value="baixa">Baixa</option>
                        <option value="media">Média</option>
                        <option value="alta">Alta</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-xs text-[#c9b491] block mb-1.5">Tom de pele</span>
                      <div className="flex gap-2">
                        {SKIN_TONES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearance((p) => ({ ...p, skinTone: c }))}
                            className={`w-7 h-7 rounded border-2 cursor-pointer ${
                              appearance.skinTone === c ? 'border-[#f3d485] scale-110' : 'border-[#3d2e1e]'
                            }`}
                            style={{ backgroundColor: c }}
                            aria-label={`Tom de pele ${c}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs text-[#c9b491] block mb-1.5">Cor do cabelo</span>
                      <div className="flex gap-2">
                        {HAIR_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearance((p) => ({ ...p, hairColor: c }))}
                            className={`w-7 h-7 rounded border-2 cursor-pointer ${
                              appearance.hairColor === c ? 'border-[#f3d485] scale-110' : 'border-[#3d2e1e]'
                            }`}
                            style={{ backgroundColor: c }}
                            aria-label={`Cor de cabelo ${c}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs text-[#c9b491] block mb-1.5">Cor dos olhos</span>
                      <div className="flex gap-2">
                        {EYE_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearance((p) => ({ ...p, eyeColor: c }))}
                            className={`w-7 h-7 rounded border-2 cursor-pointer ${
                              appearance.eyeColor === c ? 'border-[#f3d485] scale-110' : 'border-[#3d2e1e]'
                            }`}
                            style={{ backgroundColor: c }}
                            aria-label={`Cor dos olhos ${c}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs text-[#c9b491] block mb-1.5">Cor da roupa inicial</span>
                      <div className="flex gap-2">
                        {OUTFIT_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearance((p) => ({ ...p, outfitColor: c }))}
                            className={`w-7 h-7 rounded border-2 cursor-pointer ${
                              appearance.outfitColor === c ? 'border-[#f3d485] scale-110' : 'border-[#3d2e1e]'
                            }`}
                            style={{ backgroundColor: c }}
                            aria-label={`Cor da roupa ${c}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Cabelo</span>
                      <select
                        value={appearance.hairStyle}
                        onChange={(e) => setAppearance((p) => ({ ...p, hairStyle: Number(e.target.value) }))}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-2 py-2 text-xs text-[#f3ead6]"
                      >
                        <option value={0}>Curto</option>
                        <option value={1}>Franja</option>
                        <option value={2}>Comprido</option>
                        <option value={3}>Gorro medieval</option>
                        <option value={4}>Ondulado nobre</option>
                      </select>
                    </label>
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Barba</span>
                      <select
                        disabled={sex === 'feminino'}
                        value={appearance.beardStyle}
                        onChange={(e) => setAppearance((p) => ({ ...p, beardStyle: Number(e.target.value) }))}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-2 py-2 text-xs text-[#f3ead6] disabled:opacity-40"
                      >
                        <option value={0}>Sem barba</option>
                        <option value={1}>Curta</option>
                        <option value={2}>Cheia</option>
                        <option value={3}>Comprida</option>
                      </select>
                    </label>
                    <label className="block text-xs">
                      <span className="text-[#c9b491] block mb-1">Estilo da túnica</span>
                      <select
                        value={appearance.outfitStyle}
                        onChange={(e) => setAppearance((p) => ({ ...p, outfitStyle: Number(e.target.value) }))}
                        className="w-full bg-[#19130e] border border-[#634c30] rounded px-2 py-2 text-xs text-[#f3ead6]"
                      >
                        <option value={0}>Simples</option>
                        <option value={1}>Com manto</option>
                        <option value={2}>Camisa aberta</option>
                        <option value={3}>Orla dourada</option>
                      </select>
                    </label>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-[#e3d3b4] pt-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withRelatives}
                      onChange={(e) => setWithRelatives(e.target.checked)}
                      className="accent-[#c9973e] w-4 h-4"
                    />
                    <span>Ter alguns parentes vivos registados (pai, mãe e irmão/irmã)</span>
                  </label>
                </div>
              )}

              {tab === 'origem' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ORIGINS.map((o) => {
                    const active = origin === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setOrigin(o.id)}
                        className={`text-left p-3.5 rounded border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#36291b] border-[#d4a44a]'
                            : 'bg-[#1d1610] border-[#4c3b28] hover:border-[#8a6c40]'
                        }`}
                      >
                        <div className="font-display text-sm text-[#f3dfb0] flex justify-between">
                          <span>{o.name}</span>
                          <span className="font-mono-num text-xs text-[#d4a44a]">{o.startingCoins}m</span>
                        </div>
                        <p className="text-xs text-[#c7b698] mt-1 leading-relaxed">{o.description}</p>
                        <div className="text-[11px] text-[#9ec494] mt-2">{o.bonusLabel}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'atributos' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#cab89a] pb-2 border-b border-[#4c3b28]">
                    <span>Base {SKILL_CONFIG.attributeBase} · Máximo {SKILL_CONFIG.attributeMaxCreation} na criação</span>
                    <span className="font-mono-num text-sm text-[#f0c060]">
                      Pontos livres: {pointsLeft}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ATTRIBUTE_DEFS.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between p-3 rounded bg-[#1d1610] border border-[#4c3b28]"
                      >
                        <div className="pr-3">
                          <div className="text-sm font-display text-[#f3dfb0]">{a.name}</div>
                          <div className="text-[11px] text-[#b39e7e]">{a.desc}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustAttr(a.id, -1)}
                            disabled={attributes[a.id] <= SKILL_CONFIG.attributeBase}
                            className="btn-wood w-7 h-7 rounded font-mono-num text-sm cursor-pointer"
                            aria-label={`Diminuir ${a.name}`}
                          >
                            −
                          </button>
                          <span className="font-mono-num text-base w-6 text-center text-[#f3d999]">
                            {attributes[a.id]}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustAttr(a.id, 1)}
                            disabled={pointsLeft <= 0 || attributes[a.id] >= SKILL_CONFIG.attributeMaxCreation}
                            className="btn-wood w-7 h-7 rounded font-mono-num text-sm cursor-pointer"
                            aria-label={`Aumentar ${a.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'tracos' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-xs font-display text-[#9ed194] mb-2">
                      Traços positivos (escolhei 2 · selecionados {positiveTraits.length}/2)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {POSITIVE_TRAITS.map((t) => {
                        const sel = positiveTraits.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => togglePositiveTrait(t.id)}
                            className={`text-left p-3 rounded border cursor-pointer ${
                              sel
                                ? 'bg-[#263822] border-[#6fb364]'
                                : 'bg-[#1d1610] border-[#4c3b28] hover:border-[#6f8c67]'
                            }`}
                          >
                            <div className="text-xs font-display text-[#e6f5e4]">{t.name}</div>
                            <div className="text-[11px] text-[#bfd1bc] mt-0.5">{t.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-display text-[#e09386] mb-2">
                      Traço negativo (escolhei 1)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {NEGATIVE_TRAITS.map((t) => {
                        const sel = negativeTrait === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setNegativeTrait(t.id)}
                            className={`text-left p-3 rounded border cursor-pointer ${
                              sel
                                ? 'bg-[#3d211d] border-[#c46458]'
                                : 'bg-[#1d1610] border-[#4c3b28] hover:border-[#8f524a]'
                            }`}
                          >
                            <div className="text-xs font-display text-[#f5ddd9]">{t.name}</div>
                            <div className="text-[11px] text-[#d4b0aa] mt-0.5">{t.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
