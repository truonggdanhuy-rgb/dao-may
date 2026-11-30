import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Feather,
  Heart,
  PawPrint,
  Pencil,
  RotateCcw,
  Shirt,
  Smartphone,
  Smile,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  ACTION_OPTIONS,
  ActionType,
  BOTTOM_COLOR_SWATCHES,
  BOTTOM_OPTIONS,
  CAMERA_PRESETS,
  CameraPreset,
  CHARACTER_PRESETS,
  CharacterSpecies,
  HAT_OPTIONS,
  OutfitConfig,
  PROP_OPTIONS,
  TOP_COLOR_SWATCHES,
  TOP_OPTIONS,
} from '../types/character';
import { PET_CATALOG, PetCategory } from '../types/townSystem';
import {
  BottomItemIcon,
  HatItemIcon,
  PropItemIcon,
  SpeciesMiniAvatar,
  TopItemIcon,
} from '../wardrobe/WardrobeItemIcon';

type PhoneScreen = 'home' | 'wardrobe' | 'character' | 'action' | 'pet' | 'camera';
type WardrobeTab = 'top' | 'bottom' | 'hat' | 'prop';

interface PhoneHUDProps {
  open: boolean;
  onToggleOpen: () => void;
  species: CharacterSpecies;
  onSelectSpecies: (species: CharacterSpecies) => void;
  characterName: string;
  customNames: Record<CharacterSpecies, string>;
  onChangeCharacterName: (name: string) => void;
  outfit: OutfitConfig;
  onChangeOutfit: (next: OutfitConfig) => void;
  action: ActionType;
  onSelectAction: (action: ActionType) => void;
  cameraPreset: CameraPreset;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onResetPosition: () => void;
  arrivalDateLabel: string;
  energy: number;
  happiness: number;
  xuMay: number;
  activePetLabel?: string | null;
  adoptedPets?: string[];
  activePetId?: string | null;
  onSelectActivePet?: (petId: string | null) => void;
  onWhistlePet?: () => void;
  inlineTrigger?: boolean;
}

const SHORT_TOP_LABELS: Record<string, string> = {
  'explorer-vest': 'Ghi-lê',
  'cozy-sweater': 'Áo len',
  'garden-overalls': 'Áo yếm',
  'forest-hoodie': 'Hoodie',
};

const SHORT_BOTTOM_LABELS: Record<string, string> = {
  'adventure-shorts': 'Short',
  'pleated-skirt': 'Váy xòe',
  'comfy-pants': 'Quần dài',
};

const SHORT_HAT_LABELS: Record<string, string> = {
  none: 'Không',
  'pot-hat': 'Mũ nồi',
  'straw-hat': 'Mũ rơm',
  beret: 'Beret',
};

const SHORT_PROP_LABELS: Record<string, string> = {
  none: 'Không',
  'wooden-stick': 'Gậy gỗ',
  'leaf-umbrella': 'Ô lá',
  'explorer-pack': 'Ba lô',
  'pastel-parasol': 'Ô dù hoa',
  'star-lantern': 'Đèn sao',
};

export const PhoneHUD: React.FC<PhoneHUDProps> = ({
  open,
  onToggleOpen,
  species,
  onSelectSpecies,
  characterName,
  customNames,
  onChangeCharacterName,
  outfit,
  onChangeOutfit,
  action,
  onSelectAction,
  cameraPreset,
  onSelectCameraPreset,
  onResetPosition,
  arrivalDateLabel,
  energy,
  happiness,
  xuMay,
  activePetLabel = null,
  adoptedPets = [],
  activePetId = null,
  onSelectActivePet,
  onWhistlePet,
  inlineTrigger = false,
}) => {
  const [screen, setScreen] = useState<PhoneScreen>('home');
  const [wardrobeTab, setWardrobeTab] = useState<WardrobeTab>('top');
  const [petCategory, setPetCategory] = useState<PetCategory>('ground');
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(characterName);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const presetInfo = CHARACTER_PRESETS[species];

  useEffect(() => {
    setDraftName(characterName);
    setEditingName(false);
  }, [characterName, species]);

  useEffect(() => {
    if (editingName) {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    }
  }, [editingName]);

  const commitNameEdit = () => {
    onChangeCharacterName(draftName);
    setEditingName(false);
  };

  // Minimal, clean smartphone icon (closed state)
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setScreen('home');
          onToggleOpen();
        }}
        aria-label="Mở điện thoại Đảo Mây"
        title="Điện thoại"
        className={`${
          inlineTrigger ? '' : 'fixed right-3 top-3 z-20 sm:right-5 sm:top-5'
        } flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#7CC79D] bg-[#FFFDF8] text-[#3E8E63] shadow-md transition-transform hover:scale-105 active:scale-95`}
      >
        <Smartphone className="h-5 w-5" />
      </button>
    );
  }

  const screenTitle: Record<PhoneScreen, string> = {
    home: 'Đảo Mây',
    wardrobe: 'Tủ đồ',
    character: 'Nhân vật',
    action: 'Điệu bộ',
    pet: 'Thú cưng',
    camera: 'Góc nhìn',
  };

  const CAMERA_SUBTITLES: Record<CameraPreset, string> = {
    'animal-crossing': 'Góc nhìn cổ điển, ổn định',
    overview: 'Ngắm toàn bộ Đảo Mây',
    closeup: 'Nhìn gần biểu cảm & trang phục',
  };

  return (
    <aside
      aria-label="Điện thoại Đảo Mây"
      className="fixed right-2.5 top-2.5 z-30 flex max-h-[calc(100dvh-96px)] w-[min(266px,calc(100vw-20px))] flex-col rounded-[24px] border-[3px] border-[#8AD1AA] bg-[#FFFDF7] p-2.5 shadow-xl sm:right-4 sm:top-4"
    >
      {/* Top Cute Phone Speaker Notch */}
      <div className="mb-1 flex items-center justify-center gap-1.5">
        <span className="h-1 w-8 rounded-full bg-[#CBEAD8]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#97D8B4]" />
      </div>

      {/* Screen Title Bar (with Back button on sub-screens) */}
      <div className="mb-2 flex items-center justify-between border-b border-[#EFE6D6] pb-1.5">
        <div className="flex items-center gap-1.5">
          {screen !== 'home' && (
            <button
              type="button"
              onClick={() => setScreen('home')}
              aria-label="Quay lại màn hình chính"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] transition-colors hover:bg-[#EAE0CE] active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          )}
          <span className="pl-0.5 font-display text-xs font-extrabold text-[#2D2620]">
            {screenTitle[screen]}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Đóng điện thoại"
          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] hover:bg-[#EAE0CE] active:scale-95"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Scroll-safe Body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Screen 1: Compact Home Screen */}
        {screen === 'home' && (
          <div className="space-y-2.5">
            {/* Compact Resident Card (No gender, tap name to rename) */}
            <div className="rounded-2xl border border-[#E6DAC6] bg-[#F7EFE2] p-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2D6C3] bg-[#FFFDF7]">
                  <SpeciesMiniAvatar
                    species={species}
                    furColor={outfit.furColor}
                    secondaryColor={outfit.secondaryFurColor}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  {editingName ? (
                    <div className="flex items-center gap-1">
                      <input
                        ref={nameInputRef}
                        type="text"
                        maxLength={18}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitNameEdit();
                          if (e.key === 'Escape') {
                            setDraftName(characterName);
                            setEditingName(false);
                          }
                        }}
                        onBlur={commitNameEdit}
                        aria-label="Đổi tên nhân vật"
                        className="w-full min-w-0 rounded-lg border border-[#7CC79D] bg-white px-1.5 py-0.5 font-display text-xs font-bold text-[#2D2620] outline-none"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          commitNameEdit();
                        }}
                        aria-label="Lưu tên"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#469B6C] text-white"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingName(true)}
                      title="Chạm để đổi tên"
                      className="group flex max-w-full items-center gap-1 rounded-md px-0.5 text-left transition-colors hover:bg-[#EDE2D0]"
                    >
                      <span className="truncate font-display text-xs font-extrabold text-[#2D2620]">
                        {characterName}
                      </span>
                      <Pencil className="h-3 w-3 shrink-0 text-[#8C7B6B] group-hover:text-[#469B6C]" />
                    </button>
                  )}

                  <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] font-medium text-[#6B5D50]">
                    <span>Đến đảo: {arrivalDateLabel}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-1.5 py-0.5 font-bold text-[#9A5B13]">
                      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                      {xuMay} Xu Mây
                    </span>
                  </div>
                  {activePetLabel && (
                    <p className="mt-0.5 truncate text-[10px] font-semibold text-[#3E8E63]">
                      Thú cưng: {activePetLabel}
                    </p>
                  )}
                </div>
              </div>

              {/* Compact Side-by-Side Energy & Happiness Bars */}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <div className="mb-0.5 flex items-center justify-between gap-1 text-[10px] font-semibold text-[#4B3F35]">
                    <span className="flex items-center gap-0.5 whitespace-nowrap">
                      <Zap className="h-2.5 w-2.5 shrink-0 text-[#469B6C]" />
                      Sức khỏe
                    </span>
                    <span className="tabular-nums">{energy}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5DAC7]">
                    <div
                      className="h-full rounded-full bg-[#53AC6D] transition-all duration-300"
                      style={{ width: `${energy}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex items-center justify-between gap-1 text-[10px] font-semibold text-[#4B3F35]">
                    <span className="flex items-center gap-0.5 whitespace-nowrap">
                      <Heart className="h-2.5 w-2.5 shrink-0 text-[#E26D7A]" />
                      Vui vẻ
                    </span>
                    <span className="tabular-nums">{happiness}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5DAC7]">
                    <div
                      className="h-full rounded-full bg-[#EE7C87] transition-all duration-300"
                      style={{ width: `${happiness}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Compact 5-Icon App Grid */}
            <div className="grid grid-cols-5 gap-0.5">
              <button
                type="button"
                onClick={() => setScreen('wardrobe')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E07A42] text-white shadow-sm">
                  <Shirt className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9.5px] font-bold text-[#3B3128]">
                  Tủ đồ
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('character')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#469B6C] text-white shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9.5px] font-bold text-[#3B3128]">
                  Nhân vật
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('action')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E3A735] text-white shadow-sm">
                  <Smile className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9.5px] font-bold text-[#3B3128]">
                  Điệu bộ
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('pet')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EC4899] text-white shadow-sm">
                  <PawPrint className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9.5px] font-bold text-[#3B3128]">
                  Pet
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('camera')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#4FA4D8] text-white shadow-sm">
                  <Camera className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9.5px] font-bold text-[#3B3128]">
                  Góc nhìn
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onResetPosition();
                onToggleOpen();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2D5C1] bg-[#FAF4E8] py-1.5 text-[11px] font-bold text-[#5A4E43] transition-colors hover:bg-[#F2E7D4] active:scale-98"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Về giữa đảo</span>
            </button>
          </div>
        )}

        {/* Screen 2: Tabbed Wardrobe ("Tủ đồ" - zero clutter, instant tabs) */}
        {screen === 'wardrobe' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F3E9D8] p-1">
              {(
                [
                  ['top', 'Áo'],
                  ['bottom', 'Quần'],
                  ['hat', 'Mũ'],
                  ['prop', 'Đồ'],
                ] as [WardrobeTab, string][]
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setWardrobeTab(tabId)}
                  className={`rounded-lg py-1 text-[11px] font-bold transition-colors ${
                    wardrobeTab === tabId
                      ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                      : 'text-[#6B5D50] hover:text-[#2D2620]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {wardrobeTab === 'top' && (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1">
                  {TOP_OPTIONS.map((opt) => {
                    const selected = outfit.top === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeOutfit({ ...outfit, top: opt.id })}
                        className={`flex flex-col items-center justify-center rounded-xl border p-1 transition-colors ${
                          selected
                            ? 'border-[#D96D36] bg-[#FDECE2] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                        }`}
                      >
                        <TopItemIcon id={opt.id} color={outfit.topColor} />
                        <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-semibold leading-tight">
                          {SHORT_TOP_LABELS[opt.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2 py-1.5">
                  <span className="text-[10px] font-bold text-[#6B5D50]">Màu áo</span>
                  <div className="flex items-center gap-1.5">
                    {TOP_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        title={sw.label}
                        aria-label={`Màu áo ${sw.label}`}
                        onClick={() =>
                          onChangeOutfit({ ...outfit, topColor: sw.color })
                        }
                        className={`h-4 w-4 rounded-full border ${
                          outfit.topColor === sw.color
                            ? 'scale-110 border-[#2D2620] ring-1 ring-[#E07A42]'
                            : 'border-[#D5C8B5]'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {wardrobeTab === 'bottom' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {BOTTOM_OPTIONS.map((opt) => {
                    const selected = outfit.bottom === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeOutfit({ ...outfit, bottom: opt.id })
                        }
                        className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
                          selected
                            ? 'border-[#D96D36] bg-[#FDECE2] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                        }`}
                      >
                        <BottomItemIcon id={opt.id} color={outfit.bottomColor} />
                        <span className="mt-0.5 whitespace-nowrap text-[10px] font-semibold leading-tight">
                          {SHORT_BOTTOM_LABELS[opt.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2 py-1.5">
                  <span className="text-[10px] font-bold text-[#6B5D50]">Màu quần</span>
                  <div className="flex items-center gap-1.5">
                    {BOTTOM_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        title={sw.label}
                        aria-label={`Màu quần ${sw.label}`}
                        onClick={() =>
                          onChangeOutfit({ ...outfit, bottomColor: sw.color })
                        }
                        className={`h-4 w-4 rounded-full border ${
                          outfit.bottomColor === sw.color
                            ? 'scale-110 border-[#2D2620] ring-1 ring-[#E07A42]'
                            : 'border-[#D5C8B5]'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {wardrobeTab === 'hat' && (
              <div className="grid grid-cols-4 gap-1">
                {HAT_OPTIONS.map((opt) => {
                  const selected = outfit.hat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeOutfit({ ...outfit, hat: opt.id })}
                      className={`flex flex-col items-center justify-center rounded-xl border p-1 transition-colors ${
                        selected
                          ? 'border-[#469B6C] bg-[#E8F4EC] text-[#2D2620]'
                          : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                      }`}
                    >
                      <HatItemIcon id={opt.id} />
                      <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-semibold leading-tight">
                        {SHORT_HAT_LABELS[opt.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {wardrobeTab === 'prop' && (
              <div className="grid grid-cols-3 gap-1.5">
                {PROP_OPTIONS.map((opt) => {
                  const selected = outfit.prop === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeOutfit({ ...outfit, prop: opt.id })}
                      className={`flex flex-col items-center justify-center rounded-xl border p-1 transition-colors ${
                        selected
                          ? 'border-[#469B6C] bg-[#E8F4EC] text-[#2D2620]'
                          : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                      }`}
                    >
                      <PropItemIcon id={opt.id} />
                      <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-semibold leading-tight">
                        {SHORT_PROP_LABELS[opt.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Screen 3: Character Switcher & Fur Swatches (No gender!) */}
        {screen === 'character' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {(['dog', 'rabbit'] as CharacterSpecies[]).map((sp) => {
                const info = CHARACTER_PRESETS[sp];
                const selected = species === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onSelectSpecies(sp)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition-colors ${
                      selected
                        ? 'border-[#3E8E63] bg-[#E8F4EC] text-[#2D2620]'
                        : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#4B3F35] hover:bg-[#F3E9D8]'
                    }`}
                  >
                    <SpeciesMiniAvatar
                      species={sp}
                      furColor={
                        selected ? outfit.furColor : info.defaultOutfit.furColor
                      }
                      secondaryColor={
                        selected
                          ? outfit.secondaryFurColor
                          : info.defaultOutfit.secondaryFurColor
                      }
                    />
                    <span className="truncate max-w-full font-display text-xs font-bold">
                      {customNames[sp]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#FAF4E8] px-2.5 py-2">
              <span className="text-[11px] font-bold text-[#6B5D50]">Màu lông</span>
              <div className="flex items-center gap-2">
                {presetInfo.furSwatches.map((sw) => {
                  const active = outfit.furColor === sw.primary;
                  return (
                    <button
                      key={sw.label}
                      type="button"
                      title={sw.label}
                      aria-label={`Màu lông ${sw.label}`}
                      onClick={() =>
                        onChangeOutfit({
                          ...outfit,
                          furColor: sw.primary,
                          secondaryFurColor: sw.secondary,
                        })
                      }
                      className={`h-6 w-6 rounded-full border-2 transition-transform ${
                        active
                          ? 'scale-110 border-[#2D2620] ring-2 ring-[#E07A42]'
                          : 'border-[#D5C8B5]'
                      }`}
                      style={{ backgroundColor: sw.primary }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Screen 4: Actions ("Điệu bộ" - tap to perform, moving cancels back to idle) */}
        {screen === 'action' && (
          <div className="grid grid-cols-2 gap-1.5">
            {ACTION_OPTIONS.map((opt) => {
              const selected = action === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectAction(selected ? 'idle' : opt.id)}
                  className={`whitespace-nowrap rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#3E8E63] bg-[#469B6C] text-white'
                      : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128] hover:bg-[#F2E7D5]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Screen 5: Pet Manager (Compact 3-Col Grid for Pet thường & Pet bay) */}
        {screen === 'pet' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F3E9D8] p-1">
              <button
                type="button"
                onClick={() => setPetCategory('ground')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-bold transition-colors ${
                  petCategory === 'ground'
                    ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                    : 'text-[#6B5D50] hover:text-[#2D2620]'
                }`}
              >
                <PawPrint className="h-3 w-3 text-[#EC4899]" />
                <span>Pet thường</span>
              </button>
              <button
                type="button"
                onClick={() => setPetCategory('flying')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-bold transition-colors ${
                  petCategory === 'flying'
                    ? 'bg-[#FFFDF7] text-[#2D2620] shadow-sm'
                    : 'text-[#6B5D50] hover:text-[#2D2620]'
                }`}
              >
                <Feather className="h-3 w-3 text-[#38BDF8]" />
                <span>Pet bay</span>
              </button>
            </div>

            {petCategory === 'ground' ? (
              <div className="grid grid-cols-3 gap-1.5">
                {PET_CATALOG.filter((p) => p.category === 'ground').map((pet) => {
                  const adopted = adoptedPets.includes(pet.id);
                  const active = activePetId === pet.id;
                  return (
                    <div
                      key={pet.id}
                      className={`relative flex flex-col items-center justify-between rounded-xl border p-1.5 text-center ${
                        active
                          ? 'border-[#56B48F] bg-[#E8F6EE]'
                          : 'border-[#E6DAC6] bg-[#FAF4E8]'
                      }`}
                    >
                      {active && onWhistlePet && (
                        <button
                          type="button"
                          onClick={() => {
                            onWhistlePet();
                            onToggleOpen();
                          }}
                          title="Huýt sáo gọi lại"
                          aria-label="Huýt sáo gọi pet"
                          className="absolute right-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow-xs active:scale-90"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-2.5 w-2.5"
                          >
                            <path d="M3 12a5 5 0 1 0 9.4 2.4L14 13h6a2 2 0 0 0 0-4h-9a5 5 0 0 0-8 3Z" />
                            <circle cx="8" cy="14" r="1.4" fill="currentColor" stroke="none" />
                          </svg>
                        </button>
                      )}

                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                        <svg viewBox="0 0 36 36" className="h-7.5 w-7.5">
                          <circle cx="9.5" cy="11" r="6" fill={pet.color} stroke="#D5C8B5" strokeWidth="1" />
                          <circle cx="26.5" cy="11" r="6" fill={pet.color} stroke="#D5C8B5" strokeWidth="1" />
                          <circle cx="9.8" cy="11.2" r="3.4" fill="#F9B4CA" />
                          <circle cx="26.2" cy="11.2" r="3.4" fill="#F9B4CA" />
                          <ellipse cx="18" cy="21" rx="9.2" ry="7.8" fill={pet.color} stroke="#D5C8B5" strokeWidth="1" />
                          <circle cx="14.5" cy="19.5" r="1.4" fill="#1F1613" />
                          <circle cx="21.5" cy="19.5" r="1.4" fill="#1F1613" />
                          <ellipse cx="18" cy="22.8" rx="1.8" ry="1.3" fill="#F4729B" />
                        </svg>
                      </div>

                      <p className="mt-1 line-clamp-2 min-h-[22px] w-full text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                        {pet.name}
                      </p>

                      {adopted ? (
                        <button
                          type="button"
                          onClick={() => onSelectActivePet?.(active ? null : pet.id)}
                          className={`mt-1 w-full rounded-lg py-0.5 text-[9.5px] font-extrabold active:scale-95 ${
                            active
                              ? 'bg-[#2D2620] text-white'
                              : 'bg-[#56B48F] text-white'
                          }`}
                        >
                          {active ? 'Cất' : 'Gọi ra'}
                        </button>
                      ) : (
                        <span className="mt-1 w-full rounded-lg bg-[#EDE2CF] py-0.5 text-[9px] font-bold text-[#7A6350]">
                          Tiệm Ollie
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#CBE2EC] bg-[#F2FAFD] px-3 py-5 text-center">
                <Feather className="mb-1.5 h-6 w-6 text-[#38BDF8]" />
                <p className="text-[11px] font-extrabold text-[#23546B]">
                  Pet bay sắp ra mắt
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-[#5B7A8C]">
                  Các bé thú cưng biết bay sẽ sớm cập bến Đảo Mây ở bản cập nhật tới!
                </p>
              </div>
            )}
          </div>
        )}

        {/* Screen 6: Camera Presets (3 clean views, Animal Crossing auto-follow default) */}
        {screen === 'camera' && (
          <div className="flex flex-col gap-1.5">
            {CAMERA_PRESETS.map((preset) => {
              const selected = cameraPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectCameraPreset(preset.id)}
                  className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'border-[#3989BA] bg-[#4FA4D8] text-white'
                      : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128] hover:bg-[#F2E7D5]'
                  }`}
                >
                  <span className="text-xs font-bold leading-tight">
                    {preset.label}
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] leading-tight ${
                      selected ? 'text-white/90' : 'text-[#7C6D5F]'
                    }`}
                  >
                    {CAMERA_SUBTITLES[preset.id]}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
