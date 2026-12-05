import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bug,
  Camera,
  Check,
  Egg,
  Feather,
  Fish,
  FlaskConical,
  Heart,
  Info,
  Lock,
  MapPin,
  Navigation,
  PawPrint,
  Pencil,
  RotateCcw,
  Shirt,
  Smartphone,
  Smile,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  Utensils,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  ACTION_OPTIONS,
  ActionType,
  BOTTOM_COLOR_SWATCHES,
  BOTTOM_OPTIONS,
  BottomOption,
  CAMERA_PRESETS,
  CameraPreset,
  CHARACTER_PRESETS,
  CharacterSpecies,
  HAT_OPTIONS,
  MOUNT_OPTIONS,
  MountOption,
  OutfitConfig,
  PROP_OPTIONS,
  PropOption,
  SET_OPTIONS,
  SHOES_OPTIONS,
  SetOption,
  ShoesOption,
  TOP_COLOR_SWATCHES,
  TOP_OPTIONS,
  TopOption,
} from '../types/character';
import { PET_CATALOG, PetCategory, TownPlayerState } from '../types/townSystem';
import {
  CREATURE_CARE_MAX_THRESHOLD,
  CREATURE_CATALOG,
  CREATURE_STAGE_THRESHOLDS,
  CreatureStageIndex,
  getCreatureDef,
  getCreatureVisualBarPct,
} from '../features/creatures/creatureCatalog';
import { CreaturePreview3D } from '../features/creatures/CreaturePreview3D';
import { PetPreview3D } from './PetPreview3D';
import {
  FISH_CATALOG,
  getFishLocationHint,
} from '../features/fishing/fishingCatalog';
import { BUG_CATALOG } from '../features/bugs/bugCatalog';
import { SEA_CATALOG } from '../features/sea/seaCatalog';
import { MUSHROOM_CATALOG } from '../features/mushrooms/mushroomCatalog';
import type { CropRecordEntry } from '../features/farming/farmingCatalog';
import { Item3DIcon } from './Item3DIcon';
import {
  BottomItemIcon,
  HatItemIcon,
  MountItemIcon,
  PetCatalogIcon,
  PropItemIcon,
  SetItemIcon,
  ShoesItemIcon,
  SpeciesMiniAvatar,
  TopItemIcon,
} from '../wardrobe/WardrobeItemIcon';

import {
  VILLAGER_CATALOG,
  VillagerFriendshipEntry,
  getDefaultVillagerFriendship,
  getVillagerHearts,
} from '../features/villagers/villagerCatalog';

type PhoneScreen =
  | 'home'
  | 'wardrobe'
  | 'character'
  | 'action'
  | 'pet'
  | 'mounts'
  | 'eggs'
  | 'encyclopedia'
  | 'neighbors'
  | 'camera';
type WardrobeTab = 'top' | 'bottom' | 'set' | 'shoes' | 'hat' | 'prop';
type EncyclopediaTab = 'fish' | 'bug' | 'sea' | 'mushroom';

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
  fishRecords?: Record<string, number>;
  bugRecords?: Record<string, number>;
  seaRecords?: Record<string, number>;
  mushroomRecords?: Record<string, number>;
  cropRecords?: Record<string, CropRecordEntry>;
  fishBasketCounts?: Record<string, number>;
  bugBasketCounts?: Record<string, number>;
  seaBasketCounts?: Record<string, number>;
  fishCatchCounts?: Record<string, number>;
  bugCatchCounts?: Record<string, number>;
  seaCatchCounts?: Record<string, number>;
  mushroomCounts?: Record<string, number>;
  unlockedTops?: TopOption[];
  unlockedBottoms?: BottomOption[];
  unlockedSets?: SetOption[];
  unlockedShoes?: ShoesOption[];
  unlockedHats?: string[];
  unlockedProps?: PropOption[];
  unlockedMounts?: MountOption[];
  onRedeemCode?: (code: string) => { ok: boolean; message: string };
  ownedEggs?: TownPlayerState['ownedEggs'];
  activeEggPet?: { id: string; stage: 0 | 1 | 2 } | null;
  mushroomSoupCount?: number;
  eggElixirCount?: number;
  onSelectEggState?: (eggId: string, stage: CreatureStageIndex) => void;
  onWhistleEggPet?: () => void;
  onFeedEgg?: (eggId: string) => void;
  onPlayEgg?: (eggId: string) => void;
  onUseEggElixir?: (eggId: string) => void;
  heldShowcaseCritter?: { kind: 'fish' | 'bug' | 'sea' | 'crop' | 'mushroom'; id: string } | null;
  onSelectHoldCritter?: (kind: 'fish' | 'bug' | 'sea' | 'crop' | 'mushroom', id: string) => void;
  requestedScreen?: { screen: PhoneScreen; seq: number } | null;
  villagerFriendships?: Record<string, VillagerFriendshipEntry>;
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

const SHORT_SET_LABELS: Record<SetOption, string> = {
  none: 'Đồ lẻ',
  'office-female': 'Công sở nữ',
  'office-male': 'Công sở nam',
};

const SHORT_SHOES_LABELS: Record<ShoesOption, string> = {
  none: 'Mặc định',
  'office-female': 'Giày nữ',
  'office-male': 'Giày nam',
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

const SHORT_MOUNT_LABELS: Record<MountOption, string> = {
  none: 'Đi bộ',
  'roller-skates': 'Giày Patin',
  'dragon-poke': 'Rồng Poke',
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
  fishRecords = {},
  bugRecords = {},
  seaRecords = {},
  mushroomRecords = {},
  cropRecords = {},
  fishBasketCounts = {},
  bugBasketCounts = {},
  seaBasketCounts = {},
  fishCatchCounts = {},
  bugCatchCounts = {},
  seaCatchCounts = {},
  mushroomCounts = {},
  unlockedTops = ['explorer-vest'],
  unlockedBottoms = ['adventure-shorts'],
  unlockedSets = ['none'],
  unlockedShoes = ['none'],
  unlockedHats = ['none'],
  unlockedProps = ['none'],
  unlockedMounts = ['none'],
  onRedeemCode,
  ownedEggs = {},
  activeEggPet = null,
  mushroomSoupCount = 0,
  eggElixirCount = 0,
  onSelectEggState,
  onWhistleEggPet,
  onFeedEgg,
  onPlayEgg,
  onUseEggElixir,
  heldShowcaseCritter = null,
  onSelectHoldCritter,
  villagerFriendships = {},
  requestedScreen = null,
  inlineTrigger = false,
}) => {
  const [screen, setScreen] = useState<PhoneScreen>('home');
  const [wardrobeTab, setWardrobeTab] = useState<WardrobeTab>('top');
  const [petCategory, setPetCategory] = useState<PetCategory>('ground');
  const [previewPetId, setPreviewPetId] = useState<string | null>(null);
  const [selectedEggId, setSelectedEggId] = useState<string | null>(null);
  const [eggStageView, setEggStageView] = useState<CreatureStageIndex>(0);
  const [encyclopediaTab, setEncyclopediaTab] = useState<EncyclopediaTab>('fish');
  const [infoCritter, setInfoCritter] = useState<{
    kind: 'fish' | 'bug' | 'sea' | 'mushroom';
    id: string;
    anchorTop: number;
  } | null>(null);
  const encycGridContainerRef = useRef<HTMLDivElement | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(characterName);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const presetInfo = CHARACTER_PRESETS[species];

  const openCritterInfo = (
    kind: 'fish' | 'bug' | 'sea' | 'mushroom',
    id: string,
    targetEl: HTMLElement | null,
  ) => {
    const cardEl =
      (targetEl?.closest('[data-critter-card="true"]') as HTMLElement | null) ??
      targetEl;
    const anchorTop = cardEl ? Math.max(0, cardEl.offsetTop - 4) : 0;
    setInfoCritter((prev) =>
      prev?.kind === kind && prev.id === id ? null : { kind, id, anchorTop },
    );
  };

  useEffect(() => {
    if (screen !== 'encyclopedia' || !infoCritter) return;
    const handleOutsidePointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('[data-critter-info-popover="true"]') ||
        target.closest('[data-critter-info-trigger="true"]')
      ) {
        return;
      }
      setInfoCritter(null);
    };
    document.addEventListener('pointerdown', handleOutsidePointer, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer, true);
    };
  }, [screen, infoCritter]);

  useEffect(() => {
    if (requestedScreen) {
      setScreen(requestedScreen.screen);
      setSelectedEggId(null);
      setPreviewPetId(null);
    }
  }, [requestedScreen]);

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
    mounts: 'Thú cưỡi',
    eggs: selectedEggId
      ? getCreatureDef(selectedEggId)?.eggName ?? 'Trứng sinh vật'
      : 'Trứng sinh vật',
    encyclopedia: 'Sổ sinh vật',
    neighbors: 'Cư dân đảo',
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
      className="fixed right-2.5 top-2.5 z-30 flex max-h-[calc(100dvh-96px)] w-[min(304px,calc(100vw-20px))] flex-col rounded-[24px] border-[3px] border-[#8AD1AA] bg-[#FFFDF7] p-2.5 shadow-xl sm:right-4 sm:top-4"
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
              onClick={() => {
                if (screen === 'eggs' && selectedEggId) {
                  setSelectedEggId(null);
                } else {
                  setScreen('home');
                }
              }}
              aria-label="Quay lại"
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

            {/* Balanced 9-Icon App Grid (3 rows of 3) */}
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => setScreen('wardrobe')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E07A42] text-white shadow-sm">
                  <Shirt className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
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
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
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
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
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
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
                  Pet
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('mounts')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0D9488] text-white shadow-sm">
                  <Navigation className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
                  Thú cưỡi
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedEggId(null);
                  setScreen('eggs');
                }}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EA580C] text-white shadow-sm">
                  <Egg className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
                  Trứng SV
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('encyclopedia')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2B82A6] text-white shadow-sm">
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
                  Sổ SV
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen('neighbors')}
                className="flex flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-[#F7EFE2] active:scale-95"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#8B5CF6] text-white shadow-sm">
                  <Users className="h-4 w-4" />
                </div>
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
                  Cư dân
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
                <span className="whitespace-nowrap text-[9px] font-bold text-[#3B3128]">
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

            {/* Bottom Giftcode Entry ("Nhập Code") */}
            <div className="border-t border-[#EFE6D6] pt-2">
              <button
                type="button"
                onClick={() => {
                  setCodeOpen((v) => !v);
                  setCodeMsg(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#F2C79B] bg-[#FFF5E8] py-1.5 text-[11px] font-extrabold text-[#B45309] transition-colors hover:bg-[#FDEBD6] active:scale-98"
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>Nhập Code</span>
              </button>

              {codeOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!onRedeemCode) return;
                    const res = onRedeemCode(codeDraft);
                    setCodeMsg({ ok: res.ok, text: res.message });
                    if (res.ok) setCodeDraft('');
                  }}
                  className="mt-1.5 space-y-1.5 rounded-xl border border-[#EADBC5] bg-[#FAF4E8] p-2"
                >
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={codeDraft}
                      onChange={(e) => setCodeDraft(e.target.value)}
                      placeholder="Nhập mã code..."
                      aria-label="Nhập mã giftcode"
                      className="min-w-0 flex-1 rounded-lg border border-[#D8C7AE] bg-white px-2 py-1 text-[11px] font-bold text-[#2D2620] outline-none focus:border-[#D97706]"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-lg bg-[#D97706] px-2.5 py-1 text-[10.5px] font-extrabold text-white active:scale-95"
                    >
                      Nhận
                    </button>
                  </div>
                  {codeMsg && (
                    <p
                      className={`text-[10px] font-bold leading-snug ${
                        codeMsg.ok ? 'text-[#2E7D52]' : 'text-[#DC2626]'
                      }`}
                    >
                      {codeMsg.text}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        )}

        {/* Screen 2: Tabbed Wardrobe ("Tủ đồ" - Áo, Quần, Set, Giày, Mũ, Đồ) */}
        {screen === 'wardrobe' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F3E9D8] p-1">
              {(
                [
                  ['top', 'Áo'],
                  ['bottom', 'Quần'],
                  ['set', 'Set'],
                  ['shoes', 'Giày'],
                  ['hat', 'Mũ'],
                  ['prop', 'Đồ'],
                ] as [WardrobeTab, string][]
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setWardrobeTab(tabId)}
                  className={`rounded-lg py-1 text-[10px] font-bold whitespace-nowrap transition-colors ${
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
                <div className="grid grid-cols-2 gap-1.5">
                  {TOP_OPTIONS.filter((opt) => unlockedTops.includes(opt.id)).map((opt) => {
                    const selected = (outfit.set ?? 'none') === 'none' && outfit.top === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeOutfit({ ...outfit, set: 'none', top: opt.id })}
                        className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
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
                          onChangeOutfit({ ...outfit, set: 'none', topColor: sw.color })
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
                  {BOTTOM_OPTIONS.filter((opt) => unlockedBottoms.includes(opt.id)).map(
                    (opt) => {
                      const selected = (outfit.set ?? 'none') === 'none' && outfit.bottom === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeOutfit({ ...outfit, set: 'none', bottom: opt.id })}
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
                    },
                  )}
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
                          onChangeOutfit({ ...outfit, set: 'none', bottomColor: sw.color })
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

            {wardrobeTab === 'set' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {SET_OPTIONS.filter(
                    (opt) => opt.id === 'none' || unlockedSets.includes(opt.id),
                  ).map((opt) => {
                    const selected = (outfit.set ?? 'none') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeOutfit({ ...outfit, set: opt.id })}
                        className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
                          selected
                            ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                        }`}
                      >
                        <SetItemIcon id={opt.id} />
                        <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-semibold leading-tight">
                          {SHORT_SET_LABELS[opt.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="rounded-xl bg-[#FAF4E8] px-2 py-1.5 text-center text-[9.5px] font-medium text-[#7A6A5B]">
                  Set áo liền quần giữ màu chuẩn, không hỗ trợ đổi màu.
                </p>
              </div>
            )}

            {wardrobeTab === 'shoes' && (
              <div className="grid grid-cols-3 gap-1.5">
                {SHOES_OPTIONS.filter(
                  (opt) => opt.id === 'none' || unlockedShoes.includes(opt.id),
                ).map((opt) => {
                  const selected = (outfit.shoes ?? 'none') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeOutfit({ ...outfit, shoes: opt.id })}
                      className={`flex flex-col items-center justify-center rounded-xl border p-1.5 transition-colors ${
                        selected
                          ? 'border-[#9E4770] bg-[#FCE7F3] text-[#2D2620]'
                          : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#5A4E43] hover:bg-[#F3E9D8]'
                      }`}
                    >
                      <ShoesItemIcon id={opt.id} />
                      <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-semibold leading-tight">
                        {SHORT_SHOES_LABELS[opt.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {wardrobeTab === 'hat' && (
              <div className="grid grid-cols-3 gap-1.5">
                {HAT_OPTIONS.filter(
                  (opt) => opt.id === 'none' || unlockedHats.includes(opt.id),
                ).map((opt) => {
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
                {PROP_OPTIONS.filter(
                  (opt) => opt.id === 'none' || unlockedProps.includes(opt.id),
                ).map((opt) => {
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
                onClick={() => {
                  setPetCategory('ground');
                  setPreviewPetId(null);
                }}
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
                onClick={() => {
                  setPetCategory('flying');
                  setPreviewPetId(null);
                }}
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

            {(() => {
              const ownedPets = PET_CATALOG.filter(
                (p) =>
                  p.category === (petCategory === 'ground' ? 'ground' : 'flying') &&
                  adoptedPets.includes(p.id),
              );
              const previewPet = ownedPets.find((p) => p.id === previewPetId) ?? null;

              if (previewPet) {
                const isActive = activePetId === previewPet.id;
                return (
                  <div className="space-y-2 rounded-2xl border border-[#DFD2BD] bg-[#FFFDF7] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPetId(null)}
                        className="flex items-center gap-1 rounded-lg bg-[#EFE6D5] px-2 py-1 text-[10px] font-extrabold text-[#4A3B2D] active:scale-95"
                      >
                        <ArrowLeft className="h-3 w-3" />
                        <span>Danh sách</span>
                      </button>
                      <span className="text-[10px] font-bold text-[#7A6A5B]">
                        {previewPet.speciesLabel}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs font-extrabold text-[#2D2620]">{previewPet.name}</p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#6B5D50]">
                        {previewPet.trait}
                      </p>
                    </div>

                    <PetPreview3D petId={previewPet.id} category={previewPet.category} heightClass="h-44" />

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectActivePet?.(isActive ? null : previewPet.id)}
                        className={`flex-1 rounded-xl py-1.5 text-[11px] font-extrabold active:scale-95 ${
                          isActive
                            ? 'bg-[#2D2620] text-white'
                            : 'bg-[#56B48F] text-white'
                        }`}
                      >
                        {isActive ? 'Cất thú cưng' : 'Gọi ra đồng hành'}
                      </button>
                      {isActive && onWhistlePet && (
                        <button
                          type="button"
                          onClick={() => {
                            onWhistlePet();
                            onToggleOpen();
                          }}
                          className="rounded-xl bg-[#0EA5E9] px-3 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                        >
                          Huýt sáo
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              if (ownedPets.length === 0) {
                return petCategory === 'ground' ? (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#DFD2BD] bg-[#FAF4E8] px-3 py-5 text-center">
                    <PawPrint className="mb-1.5 h-6 w-6 text-[#D98B48]" />
                    <p className="text-[11px] font-extrabold text-[#2D2620]">
                      Bạn chưa sở hữu thú cưng nào
                    </p>
                    <p className="mt-0.5 text-[10px] leading-snug text-[#7A6350]">
                      Hãy ghé tiệm thú cưng ở quảng trường để nhận nuôi nhé!
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#CBE2EC] bg-[#F2FAFD] px-3 py-5 text-center">
                    <Feather className="mb-1.5 h-6 w-6 text-[#38BDF8]" />
                    <p className="text-[11px] font-extrabold text-[#23546B]">
                      Chưa có Pet bay nào
                    </p>
                    <p className="mt-0.5 text-[10px] leading-snug text-[#5B7A8C]">
                      Ghé Tiệm Thú Cưng Ollie → Tab Pet bay để nhận nuôi Chim Sáo, Cú Nhỏ, Bướm Tinh Linh, Rồng Đom Đóm hoặc Ong Béo nhé!
                    </p>
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-3 gap-1.5">
                  {ownedPets.map((pet) => {
                    const active = activePetId === pet.id;
                    return (
                      <div
                        key={pet.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setPreviewPetId(pet.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPreviewPetId(pet.id);
                          }
                        }}
                        className={`relative flex cursor-pointer flex-col items-center justify-between rounded-xl border p-1.5 text-center ${
                          active
                            ? 'border-[#56B48F] bg-[#E8F6EE]'
                            : 'border-[#E6DAC6] bg-[#FAF4E8] hover:border-[#D4BE9E]'
                        }`}
                      >
                        {active && onWhistlePet && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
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
                          <PetCatalogIcon petId={pet.id} color={pet.color} className="h-7.5 w-7.5" />
                        </div>

                        <p className="mt-1 line-clamp-2 min-h-[22px] w-full text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                          {pet.name}
                        </p>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectActivePet?.(active ? null : pet.id);
                          }}
                          className={`mt-1 w-full rounded-lg py-0.5 text-[9.5px] font-extrabold active:scale-95 ${
                            active
                              ? 'bg-[#2D2620] text-white'
                              : 'bg-[#56B48F] text-white'
                          }`}
                        >
                          {active ? 'Cất' : 'Gọi ra'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* Screen 5B: Standalone Mounts ("Thú cưỡi" - chỉ cưỡi 1 thú cưỡi mỗi lần) */}
        {screen === 'mounts' && (
          <div className="space-y-2.5">
            {happiness <= 0 && (
              <div className="rounded-xl border border-[#F5C2C7] bg-[#FFF1F2] px-2.5 py-1.5 text-[10px] font-bold text-[#B91C1C]">
                Vui vẻ đang ở 0%! Hãy hồi phục Vui vẻ trước khi cưỡi thú cưỡi.
              </div>
            )}

            <div className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] px-2.5 py-1.5 text-[10px] font-semibold text-[#0F766E]">
              Chỉ dùng được 1 thú cưỡi cùng lúc. Cưỡi thú mới sẽ tự cất thú đang dùng.
            </div>

            <div className="grid grid-cols-2 gap-2">
              {MOUNT_OPTIONS.filter(
                (opt) => opt.id === 'none' || unlockedMounts.includes(opt.id),
              ).map((opt) => {
                const selected = (outfit.mount ?? 'none') === opt.id;
                const blockedByHappiness = happiness <= 0 && opt.id !== 'none';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={blockedByHappiness}
                    onClick={() => {
                      if (blockedByHappiness) return;
                      const nextMount = selected && opt.id !== 'none' ? 'none' : opt.id;
                      onChangeOutfit({ ...outfit, mount: nextMount });
                    }}
                    className={`relative flex flex-col items-center justify-between rounded-2xl border p-2 text-center transition-colors ${
                      blockedByHappiness
                        ? 'cursor-not-allowed border-[#E6DAC6] bg-[#F5EFE6] text-[#9A8B7A] opacity-60'
                        : selected
                          ? 'border-2 border-[#0D9488] bg-[#E6FFFA] text-[#115E59]'
                          : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#4B3F35] hover:bg-[#F3E9D8]'
                    }`}
                  >
                    {opt.tier && (
                      <span className="absolute right-1.5 top-1.5 rounded bg-[#18181B] px-1.5 py-[1px] text-[8.5px] font-black leading-tight text-white">
                        {opt.tier}
                      </span>
                    )}
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DAC7] bg-[#FFFDF7]">
                      <MountItemIcon id={opt.id} />
                    </div>
                    <span className="mt-1 line-clamp-1 text-[10.5px] font-extrabold">
                      {SHORT_MOUNT_LABELS[opt.id]}
                    </span>
                    <span
                      className={`mt-1 w-full rounded-lg py-0.5 text-[9.5px] font-extrabold text-white ${
                        selected
                          ? 'bg-[#0D9488]'
                          : blockedByHappiness
                            ? 'bg-[#9CA3AF]'
                            : 'bg-[#469B6C]'
                      }`}
                    >
                      {selected ? 'Đang dùng' : opt.id === 'none' ? 'Cất thú cưỡi' : 'Cưỡi'}
                    </span>
                  </button>
                );
              })}
            </div>

            {unlockedMounts.length <= 1 && (
              <div className="rounded-xl border border-dashed border-[#D8CBB6] bg-[#FAF4E8] px-3 py-2 text-[10px] font-semibold text-[#6B5D50]">
                Mua <b>Giày Patin</b> tại Tiệm Phụ Kiện (Lily) hoặc mua <b>Trứng Rồng Poke</b> ở Tiệm Sinh Vật (Nova) để mở khóa Rồng Bay Cấp 3!
              </div>
            )}
          </div>
        )}

        {/* Screen 5C: Creature Eggs ("Trứng sinh vật" - Mùa 1 Rồng Poke & 4 Trạng thái 3D) */}
        {screen === 'eggs' && (
          <div className="space-y-2.5">
            {!selectedEggId ? (
              <>
                <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-2.5 py-1.5 text-[10px] font-semibold text-[#9A3412]">
                  Bấm vào từng loại trứng theo mùa để xem đủ 4 trạng thái 3D (Trứng → Cấp 1 → Cấp 2 → Cấp 3 bay).
                </div>

                {CREATURE_CATALOG.map((egg) => {
                  const eggProgress = ownedEggs[egg.id];
                  const owned = Boolean(eggProgress);
                  const unlockedStage = eggProgress?.unlockedMaxStage ?? 0;
                  const activePetStage =
                    activeEggPet?.id === egg.id ? activeEggPet.stage : null;
                  const ridingLv3 = outfit.mount === egg.mountId;

                  return (
                    <button
                      key={egg.id}
                      type="button"
                      onClick={() => {
                        setSelectedEggId(egg.id);
                        setEggStageView(
                          ridingLv3
                            ? 3
                            : activePetStage !== null
                              ? activePetStage
                              : unlockedStage,
                        );
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors active:scale-98 ${
                        owned
                          ? 'border-[#FB923C] bg-[#FFF7ED] hover:bg-[#FFEDD5]'
                          : 'border-[#E6DAC6] bg-[#FAF4E8] hover:bg-[#F3E9D8]'
                      }`}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FDBA74] bg-white">
                        <MountItemIcon id={egg.mountId} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-[#EA580C] px-1.5 py-[1px] text-[8.5px] font-extrabold text-white">
                            {egg.seasonLabel}
                          </span>
                          <span className="truncate text-xs font-extrabold text-[#2D2620]">
                            {egg.eggName}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] font-semibold text-[#7A6350]">
                          {ridingLv3
                            ? 'Đang cưỡi Rồng Bay (Cấp 3)'
                            : activePetStage !== null
                              ? `Đang đi cùng: ${egg.stages[activePetStage].shortLabel}`
                              : owned
                                ? `Đã mở: ${egg.stages[unlockedStage].shortLabel} • No ${Math.round(eggProgress?.hunger ?? 0)}%`
                                : 'Chưa mua • Mua ở Tiệm Sinh Vật (Nova)'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-1 text-[9.5px] font-extrabold text-white ${
                          owned ? 'bg-[#EA580C]' : 'bg-[#8C7B6B]'
                        }`}
                      >
                        {owned ? 'Mở' : 'Xem'}
                      </span>
                    </button>
                  );
                })}
              </>
            ) : (
              (() => {
                const eggDef = getCreatureDef(selectedEggId) ?? CREATURE_CATALOG[0];
                const eggProgress = ownedEggs[eggDef.id];
                const owned = Boolean(eggProgress);
                const unlockedMax = eggProgress?.unlockedMaxStage ?? 0;
                const stageInfo = eggDef.stages[eggStageView] ?? eggDef.stages[0];
                const isViewingUnlocked = owned && eggStageView <= unlockedMax;
                const isActiveStage =
                  eggStageView === 3
                    ? outfit.mount === eggDef.mountId
                    : activeEggPet?.id === eggDef.id &&
                      activeEggPet?.stage === eggStageView;

                const hungerPct = Math.round(eggProgress?.hunger ?? 0);
                const happyPct = Math.round(eggProgress?.happiness ?? 0);
                const canFeedNow = hungerPct <= CREATURE_CARE_MAX_THRESHOLD;
                const canPlayNow = happyPct <= CREATURE_CARE_MAX_THRESHOLD;
                const growthXp = eggProgress?.growthXp ?? 0;
                const growthBarPct = getCreatureVisualBarPct(growthXp);
                const nextReqXp =
                  unlockedMax < 3
                    ? CREATURE_STAGE_THRESHOLDS[(unlockedMax + 1) as CreatureStageIndex]
                    : CREATURE_STAGE_THRESHOLDS[3];

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded-md bg-[#EA580C] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                        {eggDef.seasonLabel}
                      </span>
                      <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[9px] font-extrabold text-[#92400E]">
                        {owned
                          ? unlockedMax >= 3
                            ? 'Cấp 3 Tối đa'
                            : `Hiện tại: ${eggDef.stages[unlockedMax].shortLabel}`
                          : 'Xem trước 3D'}
                      </span>
                    </div>

                    {/* Interactive 3D Stage Showcase */}
                    <CreaturePreview3D
                      creatureId={eggDef.id}
                      stage={eggStageView}
                      species={species}
                      outfit={outfit}
                      mountId={eggDef.mountId}
                    />

                    {/* 4 Stage Tabs: Trứng > Cấp 1 > Cấp 2 > Cấp 3 */}
                    <div className="grid grid-cols-4 gap-1">
                      {eggDef.stages.map((st) => {
                        const viewing = eggStageView === st.stage;
                        const unlocked = owned && st.stage <= unlockedMax;
                        const currentlyUsing =
                          st.stage === 3
                            ? outfit.mount === eggDef.mountId
                            : activeEggPet?.id === eggDef.id &&
                              activeEggPet?.stage === st.stage;
                        return (
                          <button
                            key={st.stage}
                            type="button"
                            onClick={() => {
                              setEggStageView(st.stage);
                              if (unlocked && !currentlyUsing) {
                                onSelectEggState?.(eggDef.id, st.stage);
                              }
                            }}
                            className={`relative flex items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9.5px] font-extrabold transition-colors ${
                              currentlyUsing
                                ? 'bg-[#0D9488] text-white shadow-xs ring-2 ring-[#10B981]/60'
                                : viewing
                                  ? 'bg-[#2D2620] text-white shadow-xs'
                                  : unlocked
                                    ? 'border border-[#E5D7C3] bg-[#FAF4E8] text-[#4B3F35] hover:bg-[#EFE4D2]'
                                    : 'border border-dashed border-[#D6C7B2] bg-[#F5EFE6] text-[#8C7B6B] hover:bg-[#EDE4D5]'
                            }`}
                          >
                            {!unlocked && owned && (
                              <Lock className="h-2.5 w-2.5 shrink-0 opacity-75" />
                            )}
                            <span>{st.shortLabel}</span>
                            {currentlyUsing && (
                              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-white bg-[#10B981]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {owned && unlockedMax >= 1 && (
                      <p className="text-center text-[9px] font-bold text-[#7A6350]">
                        Chọn 1 trong các cấp đã mở để dùng ngay (chỉ dùng 1 cấp cùng lúc).
                      </p>
                    )}

                    {/* Primary Action right under stage tabs */}
                    {!owned ? (
                      <div className="rounded-xl border border-dashed border-[#F59E0B] bg-[#FFFBEB] px-2.5 py-2 text-center text-[10px] font-bold text-[#92400E]">
                        Ghé Tiệm Sinh Vật (Nova) mua Trứng bằng 5 nguyên liệu để nuôi lớn &amp; cưỡi Rồng bay!
                      </div>
                    ) : !isViewingUnlocked ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D6C7B2] bg-[#F5EFE6] px-2.5 py-2 text-[10px] font-bold text-[#7A6350]">
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Chưa mở khóa {stageInfo.shortLabel} — Chăm sóc hoặc dùng Dung dịch để đạt cấp!
                        </span>
                      </div>
                    ) : eggStageView === 3 ? (
                      <button
                        type="button"
                        disabled={!isActiveStage && happiness <= 0}
                        onClick={() => onSelectEggState?.(eggDef.id, 3)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold text-white transition active:scale-95 ${
                          isActiveStage
                            ? 'bg-[#2D2620]'
                            : happiness <= 0
                              ? 'cursor-not-allowed bg-[#9CA3AF]'
                              : 'bg-[#0D9488]'
                        }`}
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>
                          {isActiveStage
                            ? 'Xuống Rồng (Cất thú cưỡi)'
                            : happiness <= 0
                              ? 'Vui vẻ 0% (Cần hồi phục)'
                              : 'Cưỡi Rồng Bay (Cấp 3)'}
                        </span>
                      </button>
                    ) : (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectEggState?.(eggDef.id, eggStageView)}
                          className={`flex-1 rounded-xl py-2 text-[11px] font-extrabold text-white transition active:scale-95 ${
                            isActiveStage ? 'bg-[#2D2620]' : 'bg-[#EA580C]'
                          }`}
                        >
                          {isActiveStage
                            ? `Cất ${stageInfo.shortLabel} vào túi`
                            : `Chọn ${stageInfo.shortLabel} (Đi theo làm Pet)`}
                        </button>
                        {isActiveStage && onWhistleEggPet && (
                          <button
                            type="button"
                            onClick={() => {
                              onWhistleEggPet();
                              onToggleOpen();
                            }}
                            title="Huýt sáo gọi lại"
                            aria-label="Huýt sáo gọi sinh vật"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0EA5E9] text-white active:scale-90"
                          >
                            <Sparkles className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Progression Stats Panel: Hunger, Happiness & 3-Dashed-Tick Level Bar */}
                    {owned && eggProgress && (
                      <div className="space-y-2 rounded-xl border border-[#FDBA74] bg-[#FFF8F1] p-2">
                        {/* Độ No & Vui vẻ */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[9px] font-extrabold text-[#9A3412]">
                              <span>Độ No</span>
                              <span className="tabular-nums">
                                {hungerPct}% {canFeedNow ? '• Đói' : ''}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#FDE6CE]">
                              <div
                                className="h-full rounded-full bg-[#F97316] transition-all duration-300"
                                style={{ width: `${Math.min(100, hungerPct)}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[9px] font-extrabold text-[#9D174D]">
                              <span>Vui vẻ</span>
                              <span className="tabular-nums">
                                {happyPct}% {canPlayNow ? '• Chán' : ''}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#FCE7F3]">
                              <div
                                className="h-full rounded-full bg-[#EC4899] transition-all duration-300"
                                style={{ width: `${Math.min(100, happyPct)}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Thanh Cấp Sinh Vật chia 3 rạch đứt */}
                        <div>
                          <div className="mb-0.5 flex items-center justify-between text-[9px] font-extrabold text-[#5A4E43]">
                            <span>Thanh cấp tiến hóa</span>
                            <span className="tabular-nums text-[#0F766E]">
                              {unlockedMax >= 3
                                ? 'Đạt Cấp 3!'
                                : `${Math.round(growthXp)}/${nextReqXp} XP`}
                            </span>
                          </div>
                          <div className="relative h-3 w-full overflow-hidden rounded-full border border-[#E2D3BC] bg-[#EFE4D2]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FB923C] via-[#F59E0B] to-[#0D9488] transition-all duration-300"
                              style={{ width: `${growthBarPct}%` }}
                            />
                            {/* 3 rạch đứt đánh dấu Cấp 1, Cấp 2, Cấp 3 */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-[#6F4E37]/80"
                              style={{ left: '33.33%' }}
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-[#6F4E37]/80"
                              style={{ left: '66.66%' }}
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-[#0F766E]/85"
                              style={{ left: '97.5%' }}
                            />
                          </div>
                          <div className="mt-0.5 flex items-center justify-between text-[8px] font-bold text-[#7A6350]">
                            <span>Trứng</span>
                            <span>Cấp 1</span>
                            <span>Cấp 2</span>
                            <span>Cấp 3</span>
                          </div>
                        </div>

                        {/* Care & Potion Actions */}
                        <div className="grid grid-cols-3 gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onFeedEgg?.(eggDef.id)}
                            className={`flex flex-col items-center justify-center rounded-lg py-1 text-[9px] font-extrabold transition active:scale-95 ${
                              canFeedNow && mushroomSoupCount > 0
                                ? 'bg-[#F97316] text-white shadow-xs'
                                : 'border border-[#E5D7C3] bg-[#F5EFE6] text-[#8C7B6B]'
                            }`}
                          >
                            <span className="flex items-center gap-0.5">
                              <Utensils className="h-2.5 w-2.5" />
                              <span>Cho ăn Súp</span>
                            </span>
                            <span className="text-[8px] opacity-90">
                              {!canFeedNow
                                ? `No >${CREATURE_CARE_MAX_THRESHOLD}%`
                                : `Có x${mushroomSoupCount} súp`}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onPlayEgg?.(eggDef.id)}
                            className={`flex flex-col items-center justify-center rounded-lg py-1 text-[9px] font-extrabold transition active:scale-95 ${
                              canPlayNow
                                ? 'bg-[#EC4899] text-white shadow-xs'
                                : 'border border-[#F9A8D4] bg-[#FDF2F8] text-[#BE185D]'
                            }`}
                          >
                            <span className="flex items-center gap-0.5">
                              <Smile className="h-2.5 w-2.5" />
                              <span>Chơi đùa</span>
                            </span>
                            <span className="text-[8px] opacity-90">
                              {canPlayNow ? '+Tăng trưởng' : 'Nhảy vui'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onUseEggElixir?.(eggDef.id)}
                            className={`flex flex-col items-center justify-center rounded-lg py-1 text-[9px] font-extrabold transition active:scale-95 ${
                              eggElixirCount > 0 && unlockedMax < 3
                                ? 'bg-[#059669] text-white shadow-xs'
                                : 'border border-[#E5D7C3] bg-[#F5EFE6] text-[#8C7B6B]'
                            }`}
                          >
                            <span className="flex items-center gap-0.5">
                              <FlaskConical className="h-2.5 w-2.5" />
                              <span>Dung dịch</span>
                            </span>
                            <span className="text-[8px] opacity-90">
                              {unlockedMax >= 3 ? 'Đã Max' : `x${eggElixirCount} (+25%)`}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Stage Details */}
                    <div className="rounded-xl border border-[#E6DAC6] bg-[#FAF4E8] p-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold text-[#2D2620]">
                          {stageInfo.name}
                        </span>
                        <span
                          className="rounded px-1.5 py-[1px] text-[8.5px] font-extrabold text-white"
                          style={{ backgroundColor: stageInfo.accentColor }}
                        >
                          {stageInfo.roleLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] font-medium leading-snug text-[#5C4E41]">
                        {stageInfo.desc}
                      </p>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* Screen 6: Creature & Mushroom Encyclopedia ("Sổ sinh vật": Sổ Cá, Bọ, Biển & Nấm) */}
        {screen === 'encyclopedia' && (
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F3E9D8] p-1">
              <button
                type="button"
                onClick={() => {
                  setEncyclopediaTab('fish');
                  setInfoCritter(null);
                }}
                className={`flex items-center justify-center gap-0.5 rounded-lg py-1 text-[9.5px] font-bold transition-colors ${
                  encyclopediaTab === 'fish'
                    ? 'bg-[#FFFDF7] text-[#1D5E7A] shadow-sm'
                    : 'text-[#6B5D50] hover:text-[#2D2620]'
                }`}
              >
                <Fish className="h-3 w-3 shrink-0 text-[#2B82A6]" />
                <span>Cá ({FISH_CATALOG.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEncyclopediaTab('bug');
                  setInfoCritter(null);
                }}
                className={`flex items-center justify-center gap-0.5 rounded-lg py-1 text-[9.5px] font-bold transition-colors ${
                  encyclopediaTab === 'bug'
                    ? 'bg-[#FFFDF7] text-[#1E5E42] shadow-sm'
                    : 'text-[#6B5D50] hover:text-[#2D2620]'
                }`}
              >
                <Bug className="h-3 w-3 shrink-0 text-[#2B7A57]" />
                <span>Bọ ({BUG_CATALOG.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEncyclopediaTab('sea');
                  setInfoCritter(null);
                }}
                className={`flex items-center justify-center gap-0.5 rounded-lg py-1 text-[9.5px] font-bold transition-colors ${
                  encyclopediaTab === 'sea'
                    ? 'bg-[#FFFDF7] text-[#0E7490] shadow-sm'
                    : 'text-[#6B5D50] hover:text-[#2D2620]'
                }`}
              >
                <Waves className="h-3 w-3 shrink-0 text-[#0891B2]" />
                <span>Biển ({SEA_CATALOG.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEncyclopediaTab('mushroom');
                  setInfoCritter(null);
                }}
                className={`flex items-center justify-center gap-0.5 rounded-lg py-1 text-[9.5px] font-bold transition-colors ${
                  encyclopediaTab === 'mushroom'
                    ? 'bg-[#FFFDF7] text-[#8E3B46] shadow-sm'
                    : 'text-[#6B5D50] hover:text-[#2D2620]'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0 text-[#D95D5D]" />
                <span>Nấm ({MUSHROOM_CATALOG.length})</span>
              </button>
            </div>

            <div
              ref={encycGridContainerRef}
              className={`relative ${infoCritter && infoCritter.kind === encyclopediaTab ? 'pb-24' : ''}`}
            >
            {encyclopediaTab === 'fish' ? (
              <div className="grid grid-cols-2 gap-1.5">
                {FISH_CATALOG.map((fish) => {
                  const bestKg = fishRecords[fish.id] ?? 0;
                  const count = Math.max(
                    fishCatchCounts[fish.id] ?? 0,
                    fishBasketCounts[fish.id] ?? 0,
                  );
                  const discovered = count > 0 || bestKg > 0;
                  const isInfoOpen =
                    infoCritter?.kind === 'fish' && infoCritter.id === fish.id;
                  const isHeld =
                    heldShowcaseCritter?.kind === 'fish' &&
                    heldShowcaseCritter.id === fish.id;
                  return (
                    <div
                      key={fish.id}
                      data-critter-card="true"
                      onClick={(e) => {
                        if (!discovered && !isHeld) {
                          openCritterInfo('fish', fish.id, e.currentTarget);
                          return;
                        }
                        onSelectHoldCritter?.('fish', fish.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (discovered || isHeld) {
                            onSelectHoldCritter?.('fish', fish.id);
                          } else {
                            openCritterInfo('fish', fish.id, e.currentTarget);
                          }
                        }
                      }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-xl border p-1.5 text-center transition-colors ${
                        isHeld
                          ? 'border-2 border-[#3E8E63] bg-[#E8F6EE]'
                          : isInfoOpen
                            ? 'border-2 border-[#2B82A6] bg-[#E6F4FA]'
                            : discovered
                              ? 'border-[#BEE3F0] bg-[#F2FAFD] hover:bg-[#E7F4FA]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8] opacity-80'
                      }`}
                    >
                      <button
                        type="button"
                        data-critter-info-trigger="true"
                        aria-label={`Thông tin ${fish.name}`}
                        title="Xem thông tin & chỗ bắt"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCritterInfo('fish', fish.id, e.currentTarget);
                        }}
                        className={`absolute right-1 top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full border transition-transform active:scale-90 ${
                          isInfoOpen
                            ? 'border-[#1D5E7A] bg-[#2B82A6] text-white'
                            : 'border-[#9AD0E3] bg-[#FFFDF7] text-[#2B82A6] hover:bg-[#E6F4FA]'
                        }`}
                      >
                        <Info className="h-2.5 w-2.5" />
                      </button>

                      <div className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                        <Item3DIcon itemId={fish.id} className="h-9 w-9" />
                        {count > 0 && (
                          <span className="absolute -left-1 -top-1 rounded bg-[#2D2620] px-1 text-[8px] font-extrabold text-white">
                            x{count}
                          </span>
                        )}
                        <span
                          className={`absolute -bottom-1 -right-1 rounded px-1 py-0.2 text-[8px] font-extrabold text-white ${
                            fish.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#2B82A6]'
                          }`}
                        >
                          {fish.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 min-h-[22px] w-full text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                        {fish.name}
                      </p>

                      <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-extrabold tabular-nums text-[#92400E]">
                        <Trophy className="h-2.5 w-2.5 text-[#D97706]" />
                        {discovered ? `${bestKg.toFixed(2)} kg` : 'Chưa bắt'}
                      </span>

                      {(discovered || isHeld) && (
                        <span
                          className={`mt-1 w-full rounded-lg py-0.5 text-[9px] font-extrabold text-white ${
                            isHeld ? 'bg-[#2D2620]' : 'bg-[#469B6C]'
                          }`}
                        >
                          {isHeld ? 'Cất' : 'Cầm'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : encyclopediaTab === 'bug' ? (
              <div className="grid grid-cols-2 gap-1.5">
                {BUG_CATALOG.map((bug) => {
                  const bestKg = bugRecords[bug.id] ?? 0;
                  const count = Math.max(
                    bugCatchCounts[bug.id] ?? 0,
                    bugBasketCounts[bug.id] ?? 0,
                  );
                  const discovered = count > 0 || bestKg > 0;
                  const isInfoOpen =
                    infoCritter?.kind === 'bug' && infoCritter.id === bug.id;
                  const isHeld =
                    heldShowcaseCritter?.kind === 'bug' &&
                    heldShowcaseCritter.id === bug.id;
                  return (
                    <div
                      key={bug.id}
                      data-critter-card="true"
                      onClick={(e) => {
                        if (!discovered && !isHeld) {
                          openCritterInfo('bug', bug.id, e.currentTarget);
                          return;
                        }
                        onSelectHoldCritter?.('bug', bug.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (discovered || isHeld) {
                            onSelectHoldCritter?.('bug', bug.id);
                          } else {
                            openCritterInfo('bug', bug.id, e.currentTarget);
                          }
                        }
                      }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-xl border p-1.5 text-center transition-colors ${
                        isHeld
                          ? 'border-2 border-[#3E8E63] bg-[#E8F6EE]'
                          : isInfoOpen
                            ? 'border-2 border-[#2B7A57] bg-[#E5F6EC]'
                            : discovered
                              ? 'border-[#BCE4CE] bg-[#F2FBF6] hover:bg-[#E7F7EE]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8] opacity-80'
                      }`}
                    >
                      <button
                        type="button"
                        data-critter-info-trigger="true"
                        aria-label={`Thông tin ${bug.name}`}
                        title="Xem thông tin & chỗ bắt"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCritterInfo('bug', bug.id, e.currentTarget);
                        }}
                        className={`absolute right-1 top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full border transition-transform active:scale-90 ${
                          isInfoOpen
                            ? 'border-[#1E5E42] bg-[#2B7A57] text-white'
                            : 'border-[#9FD6B9] bg-[#FFFDF7] text-[#2B7A57] hover:bg-[#E5F6EC]'
                        }`}
                      >
                        <Info className="h-2.5 w-2.5" />
                      </button>

                      <div className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                        <Item3DIcon itemId={bug.id} className="h-9 w-9" />
                        {count > 0 && (
                          <span className="absolute -left-1 -top-1 rounded bg-[#2D2620] px-1 text-[8px] font-extrabold text-white">
                            x{count}
                          </span>
                        )}
                        <span
                          className={`absolute -bottom-1 -right-1 rounded px-1 py-0.2 text-[8px] font-extrabold text-white ${
                            bug.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#2B7A57]'
                          }`}
                        >
                          {bug.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 min-h-[22px] w-full text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                        {bug.name}
                      </p>

                      <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-extrabold tabular-nums text-[#92400E]">
                        <Trophy className="h-2.5 w-2.5 text-[#D97706]" />
                        {discovered ? `${bestKg.toFixed(2)} kg` : 'Chưa bắt'}
                      </span>

                      {(discovered || isHeld) && (
                        <span
                          className={`mt-1 w-full rounded-lg py-0.5 text-[9px] font-extrabold text-white ${
                            isHeld ? 'bg-[#2D2620]' : 'bg-[#469B6C]'
                          }`}
                        >
                          {isHeld ? 'Cất' : 'Cầm'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : encyclopediaTab === 'sea' ? (
              <div className="grid grid-cols-2 gap-1.5">
                {SEA_CATALOG.map((sea) => {
                  const bestKg = seaRecords[sea.id] ?? 0;
                  const count = Math.max(
                    seaCatchCounts[sea.id] ?? 0,
                    seaBasketCounts[sea.id] ?? 0,
                  );
                  const discovered = count > 0 || bestKg > 0;
                  const isInfoOpen =
                    infoCritter?.kind === 'sea' && infoCritter.id === sea.id;
                  const isHeld =
                    heldShowcaseCritter?.kind === 'sea' &&
                    heldShowcaseCritter.id === sea.id;
                  return (
                    <div
                      key={sea.id}
                      data-critter-card="true"
                      onClick={(e) => {
                        if (!discovered && !isHeld) {
                          openCritterInfo('sea', sea.id, e.currentTarget);
                          return;
                        }
                        onSelectHoldCritter?.('sea', sea.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (discovered || isHeld) {
                            onSelectHoldCritter?.('sea', sea.id);
                          } else {
                            openCritterInfo('sea', sea.id, e.currentTarget);
                          }
                        }
                      }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-xl border p-1.5 text-center transition-colors ${
                        isHeld
                          ? 'border-2 border-[#0E7490] bg-[#E0F2FE]'
                          : isInfoOpen
                            ? 'border-2 border-[#0891B2] bg-[#ECFEFF]'
                            : discovered
                              ? 'border-[#A5F3FC] bg-[#F0FDFA] hover:bg-[#E0F7FA]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8] opacity-80'
                      }`}
                    >
                      <button
                        type="button"
                        data-critter-info-trigger="true"
                        aria-label={`Thông tin ${sea.name}`}
                        title="Xem thông tin & chỗ câu"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCritterInfo('sea', sea.id, e.currentTarget);
                        }}
                        className={`absolute right-1 top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full border transition-transform active:scale-90 ${
                          isInfoOpen
                            ? 'border-[#155E75] bg-[#0E7490] text-white'
                            : 'border-[#67E8F9] bg-[#FFFDF7] text-[#0E7490] hover:bg-[#ECFEFF]'
                        }`}
                      >
                        <Info className="h-2.5 w-2.5" />
                      </button>

                      <div className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                        <Item3DIcon itemId={sea.id} className="h-9 w-9" />
                        {count > 0 && (
                          <span className="absolute -left-1 -top-1 rounded bg-[#2D2620] px-1 text-[8px] font-extrabold text-white">
                            x{count}
                          </span>
                        )}
                        <span
                          className={`absolute -bottom-1 -right-1 rounded px-1 py-0.2 text-[8px] font-extrabold text-white ${
                            sea.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#0E7490]'
                          }`}
                        >
                          {sea.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 min-h-[22px] w-full text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                        {sea.name}
                      </p>

                      <span
                        className={`mt-0.5 rounded px-1.5 py-[1px] text-[8.5px] font-extrabold ${
                          sea.catchMethod === 'tongs'
                            ? 'bg-[#CCFBF1] text-[#0F766E]'
                            : 'bg-[#E0F2FE] text-[#0369A1]'
                        }`}
                      >
                        {sea.catchMethod === 'tongs' ? 'Kẹp biển' : 'Cần câu'}
                      </span>

                      <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-extrabold tabular-nums text-[#92400E]">
                        <Trophy className="h-2.5 w-2.5 text-[#D97706]" />
                        {discovered ? `${bestKg.toFixed(2)} kg` : 'Chưa bắt'}
                      </span>

                      {(discovered || isHeld) && (
                        <span
                          className={`mt-1 w-full rounded-lg py-0.5 text-[9px] font-extrabold text-white ${
                            isHeld ? 'bg-[#2D2620]' : 'bg-[#0E7490]'
                          }`}
                        >
                          {isHeld ? 'Cất' : 'Cầm'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {MUSHROOM_CATALOG.map((mush) => {
                  const bestKg = mushroomRecords[mush.id] ?? 0;
                  const count = mushroomCounts[mush.id] ?? 0;
                  const discovered = count > 0 || bestKg > 0;
                  const isInfoOpen =
                    infoCritter?.kind === 'mushroom' && infoCritter.id === mush.id;
                  const isHeld =
                    heldShowcaseCritter?.kind === 'mushroom' &&
                    heldShowcaseCritter.id === mush.id;
                  return (
                    <div
                      key={mush.id}
                      data-critter-card="true"
                      onClick={(e) => {
                        if (!discovered && !isHeld) {
                          openCritterInfo('mushroom', mush.id, e.currentTarget);
                          return;
                        }
                        onSelectHoldCritter?.('mushroom', mush.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (discovered || isHeld) {
                            onSelectHoldCritter?.('mushroom', mush.id);
                          } else {
                            openCritterInfo('mushroom', mush.id, e.currentTarget);
                          }
                        }
                      }}
                      className={`relative flex cursor-pointer flex-col items-center rounded-xl border p-1.5 text-center transition-colors ${
                        isHeld
                          ? 'border-2 border-[#3E8E63] bg-[#E8F6EE]'
                          : isInfoOpen
                            ? 'border-2 border-[#B84A4A] bg-[#FDF2F2]'
                            : discovered
                              ? 'border-[#E6C7C7] bg-[#FDF6F6] hover:bg-[#FAEBEB]'
                              : 'border-[#E6DAC6] bg-[#FAF4E8] opacity-80'
                      }`}
                    >
                      <button
                        type="button"
                        data-critter-info-trigger="true"
                        aria-label={`Thông tin ${mush.name}`}
                        title="Xem thông tin & chỗ hái"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCritterInfo('mushroom', mush.id, e.currentTarget);
                        }}
                        className={`absolute right-1 top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full border transition-transform active:scale-90 ${
                          isInfoOpen
                            ? 'border-[#8E3B46] bg-[#B84A4A] text-white'
                            : 'border-[#E2B4B4] bg-[#FFFDF7] text-[#B84A4A] hover:bg-[#FDF2F2]'
                        }`}
                      >
                        <Info className="h-2.5 w-2.5" />
                      </button>

                      <div className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5DAC7] bg-[#FFFDF7]">
                        <Item3DIcon itemId={mush.id} className="h-9 w-9" />
                        {count > 0 && (
                          <span className="absolute -left-1 -top-1 rounded bg-[#2D2620] px-1 text-[8px] font-extrabold text-white">
                            x{count}
                          </span>
                        )}
                        <span
                          className={`absolute -bottom-1 -right-1 rounded px-1 py-0.2 text-[8px] font-extrabold text-white ${
                            mush.rarity === 'rare' ? 'bg-[#D97706]' : 'bg-[#B84A4A]'
                          }`}
                        >
                          {mush.rarity === 'rare' ? 'Hiếm' : 'Thường'}
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-2 min-h-[22px] w-full text-[9.5px] font-extrabold leading-tight text-[#2D2620]">
                        {mush.name}
                      </p>

                      <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-extrabold tabular-nums text-[#92400E]">
                        <Trophy className="h-2.5 w-2.5 text-[#D97706]" />
                        {discovered ? `${bestKg.toFixed(2)} kg` : 'Chưa hái'}
                      </span>

                      {(discovered || isHeld) && (
                        <span
                          className={`mt-1 w-full rounded-lg py-0.5 text-[9px] font-extrabold text-white ${
                            isHeld ? 'bg-[#2D2620]' : 'bg-[#469B6C]'
                          }`}
                        >
                          {isHeld ? 'Cất' : 'Cầm'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {infoCritter &&
              infoCritter.kind === encyclopediaTab &&
              (() => {
                const isFish = infoCritter.kind === 'fish';
                const isSea = infoCritter.kind === 'sea';
                const isMushroom = infoCritter.kind === 'mushroom';
                const fishItem = isFish
                  ? FISH_CATALOG.find((f) => f.id === infoCritter.id)
                  : undefined;
                const seaItem = isSea
                  ? SEA_CATALOG.find((s) => s.id === infoCritter.id)
                  : undefined;
                const mushItem = isMushroom
                  ? MUSHROOM_CATALOG.find((m) => m.id === infoCritter.id)
                  : undefined;
                const bugItem =
                  !isFish && !isSea && !isMushroom
                    ? BUG_CATALOG.find((b) => b.id === infoCritter.id)
                    : undefined;
                const itemDef = fishItem ?? seaItem ?? mushItem ?? bugItem;
                if (!itemDef) return null;

                const locationLabel = fishItem
                  ? getFishLocationHint(fishItem)
                  : seaItem
                    ? seaItem.habitatHint
                    : mushItem
                      ? mushItem.locationHint
                      : bugItem?.locationHint ??
                        (bugItem?.habitat === 'cave'
                          ? 'Trong Hang Động'
                          : 'Trên Đảo Mây');
                const descLabel = seaItem
                  ? seaItem.description
                  : (fishItem ?? mushItem ?? bugItem)?.desc ?? '';
                const isHeld =
                  heldShowcaseCritter?.kind === infoCritter.kind &&
                  heldShowcaseCritter?.id === infoCritter.id;
                const count = fishItem
                  ? Math.max(
                      fishCatchCounts[fishItem.id] ?? 0,
                      fishBasketCounts[fishItem.id] ?? 0,
                    )
                  : seaItem
                    ? Math.max(
                        seaCatchCounts[seaItem.id] ?? 0,
                        seaBasketCounts[seaItem.id] ?? 0,
                      )
                    : mushItem
                      ? mushroomCounts[mushItem.id] ?? 0
                      : Math.max(
                          bugCatchCounts[itemDef.id] ?? 0,
                          bugBasketCounts[itemDef.id] ?? 0,
                        );
                const bestKg = fishItem
                  ? fishRecords[fishItem.id] ?? 0
                  : seaItem
                    ? seaRecords[seaItem.id] ?? 0
                    : mushItem
                      ? mushroomRecords[mushItem.id] ?? 0
                      : bugRecords[itemDef.id] ?? 0;
                const discovered = count > 0 || bestKg > 0;
                return (
                  <div
                    data-critter-info-popover="true"
                    style={{ top: infoCritter.anchorTop }}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute inset-x-0 z-20 rounded-xl border-2 border-[#3E8E63] bg-[#F2FBF6] p-2.5 shadow-xl"
                  >
                    <button
                      type="button"
                      onClick={() => setInfoCritter(null)}
                      aria-label="Đóng thông tin"
                      className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#E3EFE8] text-[#4E5E55] hover:bg-[#D2E6DB]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <div className="flex items-start gap-2 pr-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#BCE4CE] bg-[#FFFDF7]">
                        <Item3DIcon itemId={itemDef.id} className="h-9 w-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-extrabold text-[#2D2620]">
                          {itemDef.name}
                        </p>
                        <p className="text-[9.5px] font-bold text-[#5C4E41]">
                          Số lượng: x{count} •{' '}
                          {discovered
                            ? `${bestKg.toFixed(2)} kg`
                            : isMushroom
                              ? 'Chưa hái'
                              : 'Chưa bắt'}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#E1F3EC] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1D5E46]">
                            <MapPin className="h-2.5 w-2.5 shrink-0 text-[#2B8A68]" />
                            <span>{locationLabel}</span>
                          </span>
                          {seaItem && (
                            <span
                              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-extrabold ${
                                seaItem.catchMethod === 'tongs'
                                  ? 'bg-[#CCFBF1] text-[#0F766E]'
                                  : 'bg-[#E0F2FE] text-[#0369A1]'
                              }`}
                            >
                              {seaItem.catchMethod === 'tongs' ? 'Dùng: Kẹp biển' : 'Dùng: Cần câu'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[9.5px] leading-snug text-[#4E433A]">
                      {descLabel}
                    </p>
                    <button
                      type="button"
                      disabled={!discovered && !isHeld}
                      onClick={() => {
                        if (!discovered && !isHeld) return;
                        onSelectHoldCritter?.(infoCritter.kind, itemDef.id);
                      }}
                      className={`mt-2 flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[10.5px] font-extrabold text-white transition-transform active:scale-95 ${
                        !discovered && !isHeld
                          ? 'cursor-not-allowed bg-[#C6BFB5] text-[#6E645A]'
                          : isHeld
                            ? 'bg-[#2D2620] hover:bg-[#1F1A15]'
                            : 'bg-[#469B6C] hover:bg-[#3A845B]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {!discovered && !isHeld
                          ? isMushroom
                            ? 'Chưa hái được nấm này'
                            : 'Chưa bắt được loài này'
                          : isHeld
                            ? 'Cất'
                            : 'Cầm trên tay'}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Screen 6.5: Cloud Island Neighbors Directory */}
        {screen === 'neighbors' && (
          <div className="space-y-2">
            <div className="rounded-xl border border-[#DDD0BC] bg-[#FAF4E8] px-2.5 py-1.5 text-[10px] font-semibold text-[#5E4F41]">
              10 cư dân thú sinh sống trong các ngôi nhà nhỏ quanh Đảo Mây. Hãy ghé thăm, trò chuyện & tặng quà mỗi ngày nhé!
            </div>
            {VILLAGER_CATALOG.map((v) => {
              const entry = villagerFriendships[v.id] ?? getDefaultVillagerFriendship();
              const hearts = getVillagerHearts(entry.points);
              return (
                <div
                  key={v.id}
                  className="rounded-xl border border-[#E6DAC6] bg-[#FFFDF8] p-2 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: v.accentColor }}
                      />
                      <span className="truncate font-display text-[11px] font-extrabold text-[#2D2620]">
                        {v.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <Heart
                          key={idx}
                          className={`h-2.5 w-2.5 ${
                            idx < hearts
                              ? 'fill-[#EC4899] text-[#EC4899]'
                              : 'text-[#D8CBB8]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-0.5 text-[9.5px] font-bold text-[#6F5C49]">
                    {v.speciesLabel} • {v.personality}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[9.5px] font-semibold text-[#3E8E63]">
                    <MapPin className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{v.areaLabel}</span>
                  </p>
                  <p className="mt-0.5 text-[9px] text-[#7D6C5C]">
                    {v.favoriteHint}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Screen 7: Camera Presets (3 clean views, Animal Crossing auto-follow default) */}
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
