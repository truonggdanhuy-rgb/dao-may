import React, { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Heart,
  RotateCcw,
  Shirt,
  Smile,
  Smartphone,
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
import {
  BottomItemIcon,
  HatItemIcon,
  PropItemIcon,
  SpeciesMiniAvatar,
  TopItemIcon,
} from '../wardrobe/WardrobeItemIcon';

type PhoneScreen = 'home' | 'wardrobe' | 'character' | 'action' | 'camera';

interface PhoneHUDProps {
  open: boolean;
  onToggleOpen: () => void;
  species: CharacterSpecies;
  onSelectSpecies: (species: CharacterSpecies) => void;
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
};

export const PhoneHUD: React.FC<PhoneHUDProps> = ({
  open,
  onToggleOpen,
  species,
  onSelectSpecies,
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
}) => {
  const [screen, setScreen] = useState<PhoneScreen>('home');
  const presetInfo = CHARACTER_PRESETS[species];

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setScreen('home');
          onToggleOpen();
        }}
        aria-label="Mở điện thoại Đảo Mây"
        className="fixed right-3 top-3 z-20 flex h-12 w-10 flex-col items-center justify-between rounded-[14px] border-2 border-[#D9CCB8] bg-[#FFFDF7] p-1.5 shadow-md transition-transform active:scale-95 hover:scale-105 sm:right-5 sm:top-5"
      >
        <div className="h-0.5 w-3.5 rounded-full bg-[#D1C3AF]" />
        <div className="flex h-6 w-full items-center justify-center rounded-[7px] bg-[#E8F4EC]">
          <Smartphone className="h-4 w-4 text-[#469B6C]" />
        </div>
        <div className="h-1 w-1 rounded-full bg-[#C9BBA7]" />
      </button>
    );
  }

  const screenTitle: Record<PhoneScreen, string> = {
    home: 'Đảo Mây',
    wardrobe: 'Tủ đồ',
    character: 'Nhân vật',
    action: 'Hành động',
    camera: 'Góc nhìn',
  };

  return (
    <aside
      aria-label="Điện thoại Đảo Mây"
      className="fixed right-3 top-3 z-30 flex w-[min(308px,calc(100vw-24px))] flex-col rounded-[26px] border-[3px] border-[#DDD0BC] bg-[#FFFDF7] p-3 shadow-xl sm:right-5 sm:top-5"
    >
      {/* Top Smartphone Bezel / Header */}
      <div className="mb-2.5 flex items-center justify-between border-b border-[#EFE6D6] pb-2">
        <div className="flex items-center gap-1.5">
          {screen !== 'home' ? (
            <button
              type="button"
              onClick={() => setScreen('home')}
              aria-label="Quay lại"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5EDE0] text-[#4B3F35] hover:bg-[#EAE0CE]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <span className="ml-1 h-2 w-2 rounded-full bg-[#469B6C]" />
          )}
          <span className="font-display text-sm font-extrabold text-[#2D2620]">
            {screenTitle[screen]}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Đóng điện thoại"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] hover:bg-[#EAE0CE]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Screen 1: Phone Home (Resident Card + App Grid) */}
      {screen === 'home' && (
        <div className="space-y-3">
          {/* Top Resident Card */}
          <div className="rounded-2xl border border-[#E6DAC6] bg-[#F7EFE2] p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2D6C3] bg-[#FFFDF7]">
                <SpeciesMiniAvatar
                  species={species}
                  furColor={outfit.furColor}
                  secondaryColor={outfit.secondaryFurColor}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-display text-sm font-extrabold text-[#2D2620]">
                    {presetInfo.name}
                  </span>
                  <span className="rounded-md bg-[#EAE0CE] px-1.5 py-0.5 text-[10px] font-semibold text-[#5C4E42]">
                    {presetInfo.genderLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#6B5D50]">
                  Đến Đảo Mây: {arrivalDateLabel}
                </p>
              </div>
            </div>

            {/* 2 Progress Bars: Năng lượng & Hạnh phúc */}
            <div className="mt-2.5 space-y-1.5">
              <div>
                <div className="mb-0.5 flex items-center justify-between text-[11px] font-semibold text-[#4B3F35]">
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3 text-[#469B6C]" />
                    Năng lượng
                  </span>
                  <span>{energy}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5DAC7]">
                  <div
                    className="h-full rounded-full bg-[#53AC6D] transition-all duration-300"
                    style={{ width: `${energy}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-0.5 flex items-center justify-between text-[11px] font-semibold text-[#4B3F35]">
                  <span className="flex items-center gap-1">
                    <Heart className="h-3 w-3 text-[#E26D7A]" />
                    Hạnh phúc
                  </span>
                  <span>{happiness}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5DAC7]">
                  <div
                    className="h-full rounded-full bg-[#EE7C87] transition-all duration-300"
                    style={{ width: `${happiness}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* App Icons Grid */}
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setScreen('wardrobe')}
              className="flex flex-col items-center gap-1 rounded-xl p-1.5 transition-transform hover:bg-[#F7EFE2] active:scale-95"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E07A42] text-white shadow-sm">
                <Shirt className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-[#3B3128]">
                Tủ đồ
              </span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('character')}
              className="flex flex-col items-center gap-1 rounded-xl p-1.5 transition-transform hover:bg-[#F7EFE2] active:scale-95"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#469B6C] text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-[#3B3128]">
                Nhân vật
              </span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('action')}
              className="flex flex-col items-center gap-1 rounded-xl p-1.5 transition-transform hover:bg-[#F7EFE2] active:scale-95"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E3A735] text-white shadow-sm">
                <Smile className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-[#3B3128]">
                Hành động
              </span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('camera')}
              className="flex flex-col items-center gap-1 rounded-xl p-1.5 transition-transform hover:bg-[#F7EFE2] active:scale-95"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4FA4D8] text-white shadow-sm">
                <Camera className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-[#3B3128]">
                Góc nhìn
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetPosition();
                onToggleOpen();
              }}
              className="flex flex-col items-center gap-1 rounded-xl p-1.5 transition-transform hover:bg-[#F7EFE2] active:scale-95"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#9B8672] text-white shadow-sm">
                <RotateCcw className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-[#3B3128]">
                Về giữa
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Screen 2: Compact Visual Wardrobe ("Tủ đồ") */}
      {screen === 'wardrobe' && (
        <div className="max-h-[355px] space-y-2.5 overflow-y-auto pr-0.5">
          {/* Áo */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#6B5D50]">Áo</span>
              <div className="flex items-center gap-1">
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
            <div className="grid grid-cols-4 gap-1.5">
              {TOP_OPTIONS.map((opt) => {
                const selected = outfit.top === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeOutfit({ ...outfit, top: opt.id })}
                    className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
                      selected
                        ? 'border-[#D96D36] bg-[#FDECE2] text-[#2D2620]'
                        : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                    }`}
                  >
                    <TopItemIcon id={opt.id} color={outfit.topColor} />
                    <span className="mt-0.5 text-[10px] font-semibold leading-tight whitespace-nowrap">
                      {SHORT_TOP_LABELS[opt.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quần & Váy */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#6B5D50]">
                Quần · Váy
              </span>
              <div className="flex items-center gap-1">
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
                    <span className="mt-0.5 text-[10px] font-semibold leading-tight whitespace-nowrap">
                      {SHORT_BOTTOM_LABELS[opt.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mũ */}
          <div>
            <span className="mb-1 block text-[11px] font-bold text-[#6B5D50]">
              Mũ
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {HAT_OPTIONS.map((opt) => {
                const selected = outfit.hat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeOutfit({ ...outfit, hat: opt.id })}
                    className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
                      selected
                        ? 'border-[#469B6C] bg-[#E8F4EC] text-[#2D2620]'
                        : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                    }`}
                  >
                    <HatItemIcon id={opt.id} />
                    <span className="mt-0.5 text-[10px] font-semibold leading-tight whitespace-nowrap">
                      {SHORT_HAT_LABELS[opt.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Phụ kiện cầm tay / đeo lưng */}
          <div>
            <span className="mb-1 block text-[11px] font-bold text-[#6B5D50]">
              Phụ kiện
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {PROP_OPTIONS.map((opt) => {
                const selected = outfit.prop === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeOutfit({ ...outfit, prop: opt.id })}
                    className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
                      selected
                        ? 'border-[#469B6C] bg-[#E8F4EC] text-[#2D2620]'
                        : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                    }`}
                  >
                    <PropItemIcon id={opt.id} />
                    <span className="mt-0.5 text-[10px] font-semibold leading-tight whitespace-nowrap">
                      {SHORT_PROP_LABELS[opt.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Screen 3: Character Switcher & Fur Swatches */}
      {screen === 'character' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(['dog', 'rabbit'] as CharacterSpecies[]).map((sp) => {
              const info = CHARACTER_PRESETS[sp];
              const selected = species === sp;
              return (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onSelectSpecies(sp)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 transition-colors ${
                    selected
                      ? 'border-[#3E8E63] bg-[#E8F4EC] text-[#2D2620]'
                      : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#4B3F35] hover:bg-[#F3E9D8]'
                  }`}
                >
                  <SpeciesMiniAvatar
                    species={sp}
                    furColor={info.defaultOutfit.furColor}
                    secondaryColor={info.defaultOutfit.secondaryFurColor}
                  />
                  <span className="font-display text-xs font-bold">
                    {info.name}
                  </span>
                  <span className="text-[10px] text-[#6B5D50]">
                    {info.genderLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-bold text-[#6B5D50]">
              Màu lông
            </span>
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
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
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

      {/* Screen 4: Actions */}
      {screen === 'action' && (
        <div className="grid grid-cols-2 gap-1.5">
          {ACTION_OPTIONS.map((opt) => {
            const selected = action === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectAction(opt.id)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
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

      {/* Screen 5: Camera Presets */}
      {screen === 'camera' && (
        <div className="grid grid-cols-2 gap-1.5">
          {CAMERA_PRESETS.map((preset) => {
            const selected = cameraPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCameraPreset(preset.id)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                  selected
                    ? 'border-[#3989BA] bg-[#4FA4D8] text-white'
                    : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#3B3128] hover:bg-[#F2E7D5]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Phone Bottom Home Pill */}
      <div className="mt-2.5 flex justify-center">
        <div className="h-1 w-14 rounded-full bg-[#DED2BF]" />
      </div>
    </aside>
  );
};
