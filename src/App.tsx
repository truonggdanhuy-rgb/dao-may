import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Apple,
  Armchair,
  ArrowDown,
  ArrowUp,
  Axe,
  Backpack,
  Bug,
  Check,
  Cherry,
  Cloud,
  Cog,
  Coins,
  DoorOpen,
  Droplets,
  Egg,
  Eraser,
  Fish,
  Flower2,
  Footprints,
  Gift,
  Home,
  LayoutGrid,
  Lightbulb,
  LightbulbOff,
  MessageCircle,
  Milk,
  Moon,
  Move,
  Navigation,
  PackageCheck,
  PackageMinus,
  Paintbrush,
  Pickaxe,
  RotateCw,
  Scissors,
  ScrollText,
  Smile,
  Sparkles,
  Sprout,
  Store,
  UtensilsCrossed,
  Waves,
  Wheat,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ActionType,
  CameraPreset,
  CHARACTER_PRESETS,
  CharacterSpecies,
  OutfitConfig,
} from './types/character';
import {
  CharacterViewport,
  FarmActionSignal,
  FishingPhase,
} from './components/CharacterViewport';
import { BackpackModal, BackpackTab } from './components/BackpackModal';
import { FurnitureDisplayModal } from './components/FurnitureDisplayModal';
import { FurnitureModal } from './components/FurnitureModal';
import { Item3DIcon } from './components/Item3DIcon';
import { PhoneHUD } from './components/PhoneHUD';
import { ShopNpcModal } from './components/ShopNpcModal';
import { MonkiOrderModal } from './components/MonkiOrderModal';
import { TouchJoystick } from './components/TouchJoystick';
import {
  ValleyAnimalKind,
  ValleyAnimalModal,
} from './components/ValleyAnimalModal';
import { ValleyArtisanModal } from './components/ValleyArtisanModal';
import { ValleyFarmerModal } from './components/ValleyFarmerModal';
import { ValleyFeedMillModal } from './components/ValleyFeedMillModal';
import { ValleyKitchenModal } from './components/ValleyKitchenModal';
import { FishingCatchBanner } from './features/fishing/FishingCatchBanner';
import {
  FURNITURE_BY_ID,
  computeStackedY,
  isPointOnFurnitureSurface,
} from './data/furnitureCatalog';
import { clampDropIntoHouse } from './three/housePlacement';
import type {
  FurnitureCategory,
  FurnitureDisplayItem,
  PlacedFurniture,
} from './types/furniture';
import {
  FERRIS_SEAT_ID,
  ONSEN_SEAT_IDS,
  SPRING_HORSE_SEAT_IDS,
  SWING_SEAT_ID,
  type FruitTreeInfo,
  type HarvestNodeInfo,
  type PicnicSeatInfo,
} from './worlds/skyIslandStage';
import {
  CaughtBugEntry,
  CaughtFishEntry,
  CaughtSeaEntry,
  MAX_WILD_FRUIT_STACK,
  PET_CATALOG,
  PET_FOOD_PACK,
  RestaurantMealDef,
  TOOL_REPAIR_COST,
  ToolId,
  TownBuildingId,
  TownNpcSpec,
  TownPlayerState,
  getItemDisplayName,
  getRestaurantMealById,
  getToolDef,
  isAxeTool,
  isHoeTool,
  isPickaxeTool,
  isRepairableTool,
  loadTownPlayerState,
  saveTownPlayerState,
} from './types/townSystem';
import {
  playBalloonWhooshSound,
  playCookSizzleSound,
  playCraftSound,
  playLivestockCollectSound,
  playToolBreakSound,
  soundFX,
} from './utils/soundEffects';
import { getFishDef } from './features/fishing/fishingCatalog';
import { getBugDef } from './features/bugs/bugCatalog';
import { getSeaDef } from './features/sea/seaCatalog';
import { getMushroomDef } from './features/mushrooms/mushroomCatalog';
import {
  MUSHROOM_SOUP_CATALOG,
  getMushroomSoupDef,
} from './features/mushrooms/mushroomSoupCatalog';
import { SoupPotModal } from './features/mushrooms/SoupPotModal';
import {
  CREATURE_CATALOG,
  CreatureStageIndex,
  EGG_ELIXIR_ITEM,
  OwnedEggProgress,
  applyCreatureElixir,
  applyCreatureFeed,
  applyCreaturePlay,
  getCreatureDef,
  getCreatureStageDef,
  syncCreatureProgress,
} from './features/creatures/creatureCatalog';
import {
  ANIMAL_SICK_CHANCE,
  AnimalGroupKey,
  ArtisanRecipeDef,
  COW_MILK_COOLDOWN_MS,
  COOP_EGG_COOLDOWN_MS,
  COOP_MAX_EGGS,
  CROP_CATALOG,
  CropDef,
  CropMutationVariant,
  FEED_MILL_RECIPES,
  FERTILIZER_SPEED_MULTIPLIER,
  FLOWER_ITEM_IDS,
  FarmPlotState,
  FeedMillRecipeDef,
  HIVE_FORAGE_SECONDS,
  HIVE_MAX_HONEY,
  HIVE_NECTAR_PER_JAR,
  KitchenRecipeDef,
  MAX_ARTISAN_SLOTS,
  MAX_FEED_MILL_SLOTS,
  MAX_SIMULTANEOUS_COOK_SLOTS,
  NECTAR_BUSH_MAX_DROPS,
  NectarBushEntry,
  SHEEP_WOOL_COOLDOWN_MS,
  VALLEY_SUPPLY_CATALOG,
  ValleySupplyDef,
  computeMutatedCropXuValue,
  getArtisanRecipe,
  getCropById,
  getCropBySeedId,
  getFeedMillRecipe,
  getKitchenRecipe,
  rollCropHarvestOutcome,
  rollCropMutationVariant,
} from './features/farming/farmingCatalog';
import {
  DAILY_QUEST_ALL_BONUS_XU,
  DailyQuestKind,
  applyDailyQuestProgress,
  ensureDailyQuestState,
} from './features/quests/dailyQuests';
import {
  MONKI_MAX_DAILY_ORDERS,
  MONKI_MILESTONES,
  MONKI_TEAR_COOLDOWN_MS,
  ensureMonkiDailyState,
  generateMonkiOrder,
  previewMonkiOrderDelivery,
} from './features/orders/monkiOrders';
import {
  BRIDGE_STYLE_SPECS,
  BridgeStyleId,
  TERRAFORM_PATH_SPECS,
  TerraformBrushTool,
  encodeTerraformKey,
  getBridgeStyleSpec,
} from './features/terraforming/terraformingCatalog';
import {
  VILLAGER_CATALOG,
  VillagerSpec,
  evaluateVillagerGift,
  getDefaultVillagerFriendship,
  getVillagerById,
  pickVillagerDialogue,
} from './features/villagers/villagerCatalog';
import { VillagerModal } from './components/VillagerModal';
import { getLocalDateKey } from './features/quests/dailyQuests';

function getOrInitArrivalDate(): string {
  const key = 'daomay_arrival_date';
  try {
    const saved = window.localStorage.getItem(key);
    if (saved) return saved;
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const formatted = `${dd}/${mm}/${yyyy}`;
    window.localStorage.setItem(key, formatted);
    return formatted;
  } catch {
    return '29/11/2026';
  }
}

function loadCustomNames(): Record<CharacterSpecies, string> {
  const defaults: Record<CharacterSpecies, string> = {
    dog: CHARACTER_PRESETS.dog.name,
    rabbit: CHARACTER_PRESETS.rabbit.name,
  };
  try {
    const raw = window.localStorage.getItem('daomay_custom_names');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<CharacterSpecies, string>>;
    return {
      dog: parsed.dog?.trim() || defaults.dog,
      rabbit: parsed.rabbit?.trim() || defaults.rabbit,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [species, setSpecies] = useState<CharacterSpecies>('dog');
  const [customNames, setCustomNames] = useState<Record<CharacterSpecies, string>>(
    () => loadCustomNames(),
  );
  const [outfitsBySpecies, setOutfitsBySpecies] = useState<
    Record<CharacterSpecies, OutfitConfig>
  >({
    dog: { ...CHARACTER_PRESETS.dog.defaultOutfit },
    rabbit: { ...CHARACTER_PRESETS.rabbit.defaultOutfit },
  });
  const [action, setAction] = useState<ActionType>('idle');
  const [cameraPreset, setCameraPreset] =
    useState<CameraPreset>('animal-crossing');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [resetPoseSignal, setResetPoseSignal] = useState(0);
  const [jumpSignal, setJumpSignal] = useState(0);
  const [nearBalloon, setNearBalloon] = useState(false);
  const [nearCloudBoat, setNearCloudBoat] = useState(false);
  const [inCave, setInCave] = useState(false);
  const [worldMap, setWorldMap] = useState<'island' | 'valley' | 'coral'>('island');
  const worldMapRef = useRef<'island' | 'valley' | 'coral'>(worldMap);
  worldMapRef.current = worldMap;
  const [travelMsg, setTravelMsg] = useState<string | null>(null);
  const [valleyModalOpen, setValleyModalOpen] = useState(false);
  const [cloudBoatModalOpen, setCloudBoatModalOpen] = useState(false);
  const [selectedCloudBoatDest, setSelectedCloudBoatDest] = useState<
    'coral' | 'temple' | 'snow' | null
  >(null);
  const [homeSleepOpen, setHomeSleepOpen] = useState(false);
  const [sleepingCurtain, setSleepingCurtain] = useState(false);
  const [kitchenModalOpen, setKitchenModalOpen] = useState(false);
  const [artisanModalOpen, setArtisanModalOpen] = useState(false);
  const [feedMillModalOpen, setFeedMillModalOpen] = useState(false);
  const [farmerModalOpen, setFarmerModalOpen] = useState(false);
  const [activeAnimalModal, setActiveAnimalModal] =
    useState<ValleyAnimalKind | null>(null);
  const [placingNectarBush, setPlacingNectarBush] = useState(false);
  const [holdingWateringCan, setHoldingWateringCan] = useState(false);
  const [nearWellCan, setNearWellCan] = useState(false);
  const [terraformMode, setTerraformMode] = useState(false);
  const [terraformBrush, setTerraformBrush] = useState<TerraformBrushTool>('cobble');
  const [stampTerraformSignal, setStampTerraformSignal] = useState(0);
  const [bridgePickerOpen, setBridgePickerOpen] = useState(false);
  const [nearestVillager, setNearestVillager] = useState<VillagerSpec | null>(null);
  const [activeVillagerId, setActiveVillagerId] = useState<string | null>(null);
  const [villagerWaveSignal, setVillagerWaveSignal] = useState<{
    id: string;
    seq: number;
  } | null>(null);
  const [farmTrayMode, setFarmTrayMode] = useState<null | 'seed' | 'harvest'>(
    null,
  );
  const [sweepDragItem, setSweepDragItem] = useState<{
    kind: 'seed' | 'fertilizer' | 'harvest';
    seedId?: string;
    label: string;
    x: number;
    y: number;
  } | null>(null);
  const [farmTileFxSignal, setFarmTileFxSignal] = useState<{
    plotId: string;
    kind: 'hoe' | 'water' | 'plant' | 'harvest' | 'fertilize';
    seq: number;
  } | null>(null);
  const [valleyProx, setValleyProx] = useState({
    nearHome: false,
    nearKitchen: false,
    nearFarmer: false,
    nearCow: false,
    nearCoop: false,
    nearSheep: false,
    nearHive: false,
    nearArtisan: false,
    nearFeedMill: false,
  });
  const [nearbyFarmPlot, setNearbyFarmPlot] = useState<FarmPlotState | null>(null);
  const [selectedSeedId, setSelectedSeedId] = useState<string>('seed_strawberry');
  const [farmActionSignal, setFarmActionSignal] = useState<FarmActionSignal | null>(null);
  const [valleyTimeNow, setValleyTimeNow] = useState(() => Date.now());
  const [nearJacob, setNearJacob] = useState(false);
  const [jacobOpen, setJacobOpen] = useState(false);
  const [jacobWaveSignal, setJacobWaveSignal] = useState(0);
  const [jacobMessage, setJacobMessage] = useState(
    'Chào bạn nhỏ! Chú là Jacob. Chú thu mua cá, côn trùng và sinh vật biển theo độ hiếm, cân nặng nhé!',
  );
  const [jacobCritterTab, setJacobCritterTab] = useState<'all' | 'fish' | 'bug' | 'sea'>('all');
  const [nearQuestBoard, setNearQuestBoard] = useState(false);
  const [questBoardOpen, setQuestBoardOpen] = useState(false);
  const [nearMonki, setNearMonki] = useState(false);
  const [monkiOpen, setMonkiOpen] = useState(false);
  const [monkiWaveSignal, setMonkiWaveSignal] = useState(0);
  const [monkiNowMs, setMonkiNowMs] = useState(() => Date.now());
  const [nearCaveSign, setNearCaveSign] = useState(false);
  const [caveGuideOpen, setCaveGuideOpen] = useState(false);
  const [nearSoupPot, setNearSoupPot] = useState(false);
  const [soupPotOpen, setSoupPotOpen] = useState(false);
  const [westParkProx, setWestParkProx] = useState<{
    nearFossilCenter: boolean;
    nearCloudGallery: boolean;
    nearFerrisWheel: boolean;
    nearElevator: 'bottom' | 'top' | null;
    ridingElevator: boolean;
  }>({
    nearFossilCenter: false,
    nearCloudGallery: false,
    nearFerrisWheel: false,
    nearElevator: null,
    ridingElevator: false,
  });
  const [fossilCenterModalOpen, setFossilCenterModalOpen] = useState(false);
  const [cloudGalleryModalOpen, setCloudGalleryModalOpen] = useState(false);
  const [elevatorRideSignal, setElevatorRideSignal] = useState(0);
  const [soupCooldownRemaining, setSoupCooldownRemaining] = useState(0);
  const soupCooldownUntilRef = useRef(0);
  const [nearPicnic, setNearPicnic] = useState(false);
  const [picnicSeats, setPicnicSeats] = useState<PicnicSeatInfo[]>([]);
  const [selectedPicnicSeat, setSelectedPicnicSeat] = useState<number | null>(
    null,
  );
  const [activePicnicSeat, setActivePicnicSeat] = useState<number | null>(null);
  const [picnicSeatSignal, setPicnicSeatSignal] = useState(0);
  const [townState, setTownState] = useState<TownPlayerState>(() =>
    loadTownPlayerState(),
  );
  const [energy, setEnergy] = useState(() => townState.energy);
  const [happiness, setHappiness] = useState(() => townState.happiness);
  const emoteJoyCooldownUntilRef = useRef(0);
  const petCareCooldownUntilRef = useRef(0);
  const [nearestTownNpc, setNearestTownNpc] = useState<TownNpcSpec | null>(null);
  const [activeTownNpcId, setActiveTownNpcId] = useState<TownBuildingId | null>(null);
  const [townNpcWaveSignal, setTownNpcWaveSignal] = useState<{
    id: TownBuildingId;
    seq: number;
  } | null>(null);
  const [backpackOpen, setBackpackOpen] = useState(false);
  const [backpackTab, setBackpackTab] = useState<BackpackTab>('bag');
  const [nearbyHarvestNode, setNearbyHarvestNode] =
    useState<HarvestNodeInfo | null>(null);
  const [harvestSignal, setHarvestSignal] = useState(0);
  const [nearbyFruitTree, setNearbyFruitTree] = useState<FruitTreeInfo | null>(
    null,
  );
  const [pickFruitSignal, setPickFruitSignal] = useState(0);
  const [canFish, setCanFish] = useState(false);
  const [fishingPhase, setFishingPhase] = useState<FishingPhase>('idle');
  const [caughtFish, setCaughtFish] = useState<CaughtFishEntry | null>(null);
  const [caughtBug, setCaughtBug] = useState<CaughtBugEntry | null>(null);
  const [caughtSea, setCaughtSea] = useState<CaughtSeaEntry | null>(null);
  const [caughtIsNewRecord, setCaughtIsNewRecord] = useState(false);
  const [fishingActionSignal, setFishingActionSignal] = useState(0);
  const [fishingDismissSignal, setFishingDismissSignal] = useState(0);
  const [netCatchSignal, setNetCatchSignal] = useState(0);
  const [tongsCatchSignal, setTongsCatchSignal] = useState(0);
  const [bugDismissSignal, setBugDismissSignal] = useState(0);
  const [seaDismissSignal, setSeaDismissSignal] = useState(0);
  const [netCooldownRemaining, setNetCooldownRemaining] = useState(0);
  const netCooldownUntilRef = useRef(0);
  const [tongsCooldownRemaining, setTongsCooldownRemaining] = useState(0);
  const tongsCooldownUntilRef = useRef(0);
  const [nearbyDockGuide, setNearbyDockGuide] = useState(false);
  const [repairPromptToolId, setRepairPromptToolId] = useState<ToolId | null>(null);
  const [heldShowcaseCritter, setHeldShowcaseCritter] = useState<{
    kind: 'fish' | 'bug' | 'sea' | 'dish' | 'crop' | 'mushroom' | 'fossil';
    id: string;
    carryMode: 'hand' | 'hug';
    mutation?: CropMutationVariant;
  } | null>(null);
  const [requestedPhoneScreen, setRequestedPhoneScreen] = useState<{
    screen: 'encyclopedia' | 'wardrobe' | 'eggs' | 'mounts';
    seq: number;
  } | null>(null);
  const [inHouse, setInHouse] = useState(false);
  const [editFurnitureMode, setEditFurnitureMode] = useState(false);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [furnitureModalOpen, setFurnitureModalOpen] = useState(false);
  const [furnitureModalTab, setFurnitureModalTab] = useState<'all' | FurnitureCategory>('all');
  const [activeDisplayFurnitureId, setActiveDisplayFurnitureId] = useState<string | null>(null);
  const [houseToolsOpen, setHouseToolsOpen] = useState(false);
  const [nearbyHouseLamp, setNearbyHouseLamp] = useState<{
    id: string;
    label: string;
    isOn: boolean;
  } | null>(null);
  const [houseLampToggleSignal, setHouseLampToggleSignal] = useState(0);
  const [housePose, setHousePose] = useState<'sit' | 'sleep' | 'bath' | null>(null);
  const [houseStandSignal, setHouseStandSignal] = useState(0);
  const homeSpotRef = useRef({ x: -1.8, z: 4.8 });
  const returnToFurnitureModalRef = useRef(false);
  const [petMenuTarget, setPetMenuTarget] = useState<'pet' | 'egg' | null>(null);
  const [petJoySignal, setPetJoySignal] = useState(0);
  const [petWhistleSignal, setPetWhistleSignal] = useState(0);
  const [eggPetJoySignal, setEggPetJoySignal] = useState(0);
  const [eggPetWhistleSignal, setEggPetWhistleSignal] = useState(0);
  const flyVerticalRef = useRef<-1 | 0 | 1>(0);
  const diveVerticalRef = useRef<-1 | 0 | 1>(0);
  const [divingState, setDivingState] = useState({ inWater: false, isDiving: false });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cheerTimerRef = useRef<number | null>(null);

  const arrivalDateLabel = useMemo(() => getOrInitArrivalDate(), []);
  const moveInputRef = useRef({ x: 0, y: 0 });
  const balloonLabelRef = useRef<HTMLDivElement | null>(null);
  const cloudBoatLabelRef = useRef<HTMLDivElement | null>(null);
  const jacobLabelRef = useRef<HTMLDivElement | null>(null);
  const monkiLabelRef = useRef<HTMLDivElement | null>(null);
  const questBoardLabelRef = useRef<HTMLDivElement | null>(null);
  const caveSignLabelRef = useRef<HTMLDivElement | null>(null);
  const soupPotLabelRef = useRef<HTMLDivElement | null>(null);
  const fossilCenterLabelRef = useRef<HTMLDivElement | null>(null);
  const cloudGalleryLabelRef = useRef<HTMLDivElement | null>(null);
  const ferrisWheelLabelRef = useRef<HTMLDivElement | null>(null);
  const elevatorLabelRef = useRef<HTMLDivElement | null>(null);
  const townNpcLabelRef = useRef<HTMLDivElement | null>(null);
  const villagerLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyHomeLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyKitchenLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyFarmerLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyCowLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyCoopLabelRef = useRef<HTMLDivElement | null>(null);
  const valleySheepLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyHiveLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyArtisanLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyFeedMillLabelRef = useRef<HTMLDivElement | null>(null);
  const valleyWellCanLabelRef = useRef<HTMLDivElement | null>(null);
  const petMenuAnchorRef = useRef<HTMLDivElement | null>(null);
  const seatButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isFarmSweepActiveRef = useRef(false);
  const activeHighlightedPlotIdRef = useRef<string | null>(null);
  const sweepArmedRef = useRef(false);
  const pickFarmPlotAtClientPosRef = useRef<
    ((clientX: number, clientY: number) => string | null) | null
  >(null);
  const sweptPlotsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setPetMenuTarget((cur) => {
      if (cur === 'pet' && !townState.activePetId) return null;
      if (cur === 'egg' && !townState.activeEggPet) return null;
      return cur;
    });
  }, [townState.activePetId, townState.activeEggPet]);

  useEffect(() => {
    setTownState((prev) =>
      prev.energy === energy && prev.happiness === happiness
        ? prev
        : { ...prev, energy, happiness },
    );
  }, [energy, happiness]);

  useEffect(() => {
    saveTownPlayerState(townState);
  }, [townState]);

  const hasPlantedCrops = useMemo(
    () => Object.values(townState.farmPlots).some((p) => p.stage === 'planted'),
    [townState.farmPlots],
  );
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const needsLivestockTick =
    worldMap === 'valley' ||
    farmerModalOpen ||
    kitchenModalOpen ||
    artisanModalOpen ||
    feedMillModalOpen ||
    Boolean(activeAnimalModal) ||
    townState.coopEggCount < COOP_MAX_EGGS ||
    townState.cowMilkReadyAt > valleyTimeNow ||
    townState.sheepWoolReadyAt > valleyTimeNow ||
    (townState.nectarBushes.some((b) => b.nectarLeft > 0) &&
      townState.hiveStoredHoney < HIVE_MAX_HONEY) ||
    townState.kitchenSlots.length > 0 ||
    townState.artisanSlots.length > 0 ||
    townState.feedMillSlots.length > 0;

  useEffect(() => {
    if (!hasPlantedCrops && !needsLivestockTick) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setValleyTimeNow(now);
      let sickBanner: string | null = null;
      let depletedBushBanner = false;
      setTownState((prev) => {
        let changed = false;
        let nextPlots = prev.farmPlots;

        for (const [plotId, plot] of Object.entries(prev.farmPlots)) {
          if (plot.stage !== 'planted' || !plot.cropId) continue;
          const def = getCropById(plot.cropId);
          if (!def) continue;
          const waterMult = plot.watered ? def.waterSpeedMultiplier : 1;
          const fertMult = plot.fertilized ? FERTILIZER_SPEED_MULTIPLIER : 1;
          const step = waterMult * fertMult;
          const nextElapsed = plot.elapsedSec + step;
          if (!changed) {
            nextPlots = { ...prev.farmPlots };
            changed = true;
          }
          if (nextElapsed >= def.growSeconds) {
            const finalizedPlot: FarmPlotState = {
              ...plot,
              stage: 'ready',
              elapsedSec: def.growSeconds,
              mutation:
                plot.mutation && plot.mutation !== 'normal'
                  ? plot.mutation
                  : rollCropMutationVariant(def, Boolean(plot.fertilized)),
            };
            nextPlots[plotId] = finalizedPlot;
          } else {
            nextPlots[plotId] = {
              ...plot,
              elapsedSec: nextElapsed,
            };
          }
        }

        const prevCare = prev.animalCare ?? {
          cow: { fed: true, sick: false },
          coop: { fed: true, sick: false },
          sheep: { fed: true, sick: false },
        };
        let nextCare = prevCare;

        let nextCowReadyAt = prev.cowMilkReadyAt;
        if (prev.cowMilkReadyAt > now) {
          if (prevCare.cow.sick) {
            nextCowReadyAt = prev.cowMilkReadyAt + 1000;
            changed = true;
          } else if (!prevCare.cow.fed) {
            nextCowReadyAt = prev.cowMilkReadyAt + 600;
            changed = true;
          }
        }

        let nextSheepReadyAt = prev.sheepWoolReadyAt;
        if (prev.sheepWoolReadyAt > now) {
          if (prevCare.sheep.sick) {
            nextSheepReadyAt = prev.sheepWoolReadyAt + 1000;
            changed = true;
          } else if (!prevCare.sheep.fed) {
            nextSheepReadyAt = prev.sheepWoolReadyAt + 600;
            changed = true;
          }
        }

        let nextEggCount = prev.coopEggCount;
        let nextEggReadyAt = prev.coopEggReadyAt;
        if (prev.coopEggCount < COOP_MAX_EGGS) {
          if (prevCare.coop.sick) {
            nextEggReadyAt = Math.max(now + 1000, prev.coopEggReadyAt + 1000);
            changed = true;
          } else if (!prevCare.coop.fed && now < prev.coopEggReadyAt) {
            nextEggReadyAt = prev.coopEggReadyAt + 600;
            changed = true;
          } else if (now >= prev.coopEggReadyAt) {
            nextEggCount = Math.min(COOP_MAX_EGGS, prev.coopEggCount + 1);
            nextEggReadyAt =
              nextEggCount < COOP_MAX_EGGS ? now + COOP_EGG_COOLDOWN_MS : now;
            const coopSickProb = prevCare.coop.fed
              ? ANIMAL_SICK_CHANCE * 0.5
              : ANIMAL_SICK_CHANCE * 1.5;
            const becameSick = Math.random() < coopSickProb;
            nextCare = {
              ...prevCare,
              coop: {
                fed: false,
                sick: prevCare.coop.sick || becameSick,
              },
            };
            if (becameSick && !sickBanner) {
              sickBanner = 'Đàn gà vừa bị ốm! Ghé Bác Tom mua Thuốc thú y chữa nhé.';
            }
            changed = true;
          }
        }

        let nextBushes = prev.nectarBushes;
        let nextStoredHoney = prev.hiveStoredHoney;
        let nextNectarBuffer = prev.hiveNectarBuffer;
        let nextCycleSec = prev.hiveCycleElapsedSec;
        if (
          nextStoredHoney < HIVE_MAX_HONEY &&
          prev.nectarBushes.some((b) => b.nectarLeft > 0)
        ) {
          const nextSec = prev.hiveCycleElapsedSec + 1;
          if (nextSec >= HIVE_FORAGE_SECONDS) {
            const idx = prev.nectarBushes.findIndex((b) => b.nectarLeft > 0);
            if (idx >= 0) {
              const decremented = prev.nectarBushes.map((b, i) =>
                i === idx ? { ...b, nectarLeft: Math.max(0, b.nectarLeft - 1) } : b,
              );
              nextBushes = decremented.filter((b) => b.nectarLeft > 0);
              if (nextBushes.length < decremented.length) {
                depletedBushBanner = true;
              }
              nextNectarBuffer = prev.hiveNectarBuffer + 1;
              if (nextNectarBuffer >= HIVE_NECTAR_PER_JAR) {
                nextNectarBuffer -= HIVE_NECTAR_PER_JAR;
                nextStoredHoney = Math.min(HIVE_MAX_HONEY, prev.hiveStoredHoney + 1);
              }
              nextCycleSec =
                nextStoredHoney >= HIVE_MAX_HONEY ||
                !nextBushes.some((b) => b.nectarLeft > 0)
                  ? 0
                  : nextSec - HIVE_FORAGE_SECONDS;
              changed = true;
            }
          } else {
            nextCycleSec = nextSec;
            changed = true;
          }
        } else if (prev.hiveCycleElapsedSec !== 0) {
          nextCycleSec = 0;
          changed = true;
        }

        if (!changed) return prev;
        return {
          ...prev,
          farmPlots: nextPlots,
          farmTickAt: now,
          cowMilkReadyAt: nextCowReadyAt,
          sheepWoolReadyAt: nextSheepReadyAt,
          coopEggCount: nextEggCount,
          coopEggReadyAt: nextEggReadyAt,
          animalCare: nextCare,
          nectarBushes: nextBushes,
          hiveStoredHoney: nextStoredHoney,
          hiveNectarBuffer: nextNectarBuffer,
          hiveCycleElapsedSec: nextCycleSec,
        };
      });
      if (depletedBushBanner) {
        window.setTimeout(
          () => showToast('Một bụi hoa mật đã hút hết mật và biến mất!'),
          0,
        );
      } else if (sickBanner) {
        window.setTimeout(() => showToast(sickBanner!), 0);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasPlantedCrops, needsLivestockTick, showToast]);

  const townStateRef = useRef<TownPlayerState>(townState);
  townStateRef.current = townState;
  const fishingPhaseRef = useRef<FishingPhase>(fishingPhase);
  fishingPhaseRef.current = fishingPhase;
  const equippedToolIdRef = useRef<ToolId | null>(null);
  equippedToolIdRef.current = townState.equippedToolId;
  const caughtFishRef = useRef<CaughtFishEntry | null>(null);
  caughtFishRef.current = caughtFish;
  const caughtBugRef = useRef<CaughtBugEntry | null>(null);
  caughtBugRef.current = caughtBug;
  const caughtSeaRef = useRef<CaughtSeaEntry | null>(null);
  caughtSeaRef.current = caughtSea;
  const fishRecordsRef = useRef<Record<string, number>>(townState.fishRecords);
  fishRecordsRef.current = townState.fishRecords;
  const bugRecordsRef = useRef<Record<string, number>>(townState.bugRecords);
  bugRecordsRef.current = townState.bugRecords;
  const seaRecordsRef = useRef<Record<string, number>>(townState.seaRecords);
  seaRecordsRef.current = townState.seaRecords;
  const nearbyFruitTreeRef = useRef<FruitTreeInfo | null>(null);
  nearbyFruitTreeRef.current = nearbyFruitTree;
  const nearbyHarvestNodeRef = useRef<HarvestNodeInfo | null>(null);
  nearbyHarvestNodeRef.current = nearbyHarvestNode;
  const energyRef = useRef(energy);
  energyRef.current = energy;
  const happinessRef = useRef(happiness);
  happinessRef.current = happiness;

  const recordQuest = useCallback((kind: DailyQuestKind, amount = 1) => {
    setTownState((prev) => applyDailyQuestProgress(prev, kind, amount));
  }, []);

  const hasMonkiCooldown = useMemo(
    () => (townState.monkiOrders ?? []).some((s) => s.order === null && s.cooldownUntil !== null),
    [townState.monkiOrders],
  );

  useEffect(() => {
    if (!monkiOpen && !hasMonkiCooldown) return;
    setMonkiNowMs(Date.now());
    const timer = window.setInterval(() => {
      const now = Date.now();
      setMonkiNowMs(now);
      setTownState((prev) => ensureMonkiDailyState(prev, now));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasMonkiCooldown, monkiOpen]);

  const handleDeliverMonkiOrder = useCallback(
    (slotIndex: number) => {
      const now = Date.now();
      const baseSnap = ensureMonkiDailyState(townStateRef.current, now);
      if (baseSnap.monkiDailyCount >= MONKI_MAX_DAILY_ORDERS) {
        showToast(`Bạn đã giao tối đa ${MONKI_MAX_DAILY_ORDERS} đơn hôm nay rồi!`);
        return;
      }
      const slot = baseSnap.monkiOrders[slotIndex];
      if (!slot || !slot.order) return;
      const preview = previewMonkiOrderDelivery(baseSnap, slot.order);
      if (!preview.canDeliver) {
        showToast('Chưa đủ nông sản hoặc món ăn để giao đơn này!');
        return;
      }
      const orderReward = slot.order.rewardXu + preview.mutatedExtraXu;
      const orderTitle = slot.order.title;
      setTownState((prev) => {
        const synced = ensureMonkiDailyState(prev, now);
        if (synced.monkiDailyCount >= MONKI_MAX_DAILY_ORDERS) return synced;
        const curSlot = synced.monkiOrders[slotIndex];
        if (!curSlot || !curSlot.order) return synced;
        const p = previewMonkiOrderDelivery(synced, curSlot.order);
        if (!p.canDeliver) return synced;

        const payoutXu = curSlot.order.rewardXu + p.mutatedExtraXu;
        const nextInv = { ...synced.inventory };
        for (const [itemId, qty] of Object.entries(p.normalUsed)) {
          nextInv[itemId] = Math.max(0, (nextInv[itemId] ?? 0) - qty);
        }
        const nextDish = { ...synced.dishInventory };
        for (const [dishId, qty] of Object.entries(p.dishUsed)) {
          nextDish[dishId] = Math.max(0, (nextDish[dishId] ?? 0) - qty);
        }
        const consumedUids = new Set(p.mutatedConsumed.map((m) => m.uid));
        const nextMutated =
          consumedUids.size > 0
            ? synced.mutatedCropBasket.filter((m) => !consumedUids.has(m.uid))
            : synced.mutatedCropBasket;

        const nextOrders = synced.monkiOrders.map((s, idx) =>
          idx === slotIndex
            ? { slotIndex, order: generateMonkiOrder(), cooldownUntil: null }
            : s,
        );

        let nextState: TownPlayerState = {
          ...synced,
          xuMay: synced.xuMay + payoutXu,
          inventory: nextInv,
          dishInventory: nextDish,
          mutatedCropBasket: nextMutated,
          monkiOrders: nextOrders,
          monkiDailyCount: synced.monkiDailyCount + 1,
        };
        nextState = applyDailyQuestProgress(nextState, 'monki_order', 1, now);
        nextState = applyDailyQuestProgress(nextState, 'earn_xu', payoutXu, now);
        return nextState;
      });
      setMonkiWaveSignal((n) => n + 1);
      soundFX.sparkle();
      showToast(
        preview.mutatedExtraXu > 0
          ? `Đã giao "${orderTitle}" (gồm nông sản đột biến) cho Monki (+${orderReward} Xu Mây)!`
          : `Đã giao "${orderTitle}" cho Monki (+${orderReward} Xu Mây)!`,
      );
    },
    [showToast],
  );

  const handleTearMonkiOrder = useCallback(
    (slotIndex: number) => {
      const now = Date.now();
      setTownState((prev) => {
        const synced = ensureMonkiDailyState(prev, now);
        const curSlot = synced.monkiOrders[slotIndex];
        if (!curSlot || !curSlot.order) return synced;
        return {
          ...synced,
          monkiOrders: synced.monkiOrders.map((s, idx) =>
            idx === slotIndex
              ? {
                  slotIndex,
                  order: null,
                  cooldownUntil: now + MONKI_TEAR_COOLDOWN_MS,
                }
              : s,
          ),
        };
      });
      soundFX.tap();
      showToast('Đã xé đơn! Monki sẽ chuẩn bị đơn mới sau 10 phút.');
    },
    [showToast],
  );

  const handleClaimMonkiMilestone = useCallback(
    (milestoneCount: number) => {
      const def = MONKI_MILESTONES.find((m) => m.count === milestoneCount);
      if (!def) return;
      const now = Date.now();
      const snap = ensureMonkiDailyState(townStateRef.current, now);
      if (
        snap.monkiDailyCount < def.count ||
        snap.monkiClaimedMilestones.includes(def.count)
      ) {
        return;
      }
      setTownState((prev) => {
        const synced = ensureMonkiDailyState(prev, now);
        if (
          synced.monkiDailyCount < def.count ||
          synced.monkiClaimedMilestones.includes(def.count)
        ) {
          return synced;
        }
        const next: TownPlayerState = {
          ...synced,
          xuMay: synced.xuMay + def.bonusXu,
          monkiClaimedMilestones: [...synced.monkiClaimedMilestones, def.count],
        };
        return applyDailyQuestProgress(next, 'earn_xu', def.bonusXu, now);
      });
      setMonkiWaveSignal((n) => n + 1);
      soundFX.sparkle();
      showToast(`Nhận thưởng mốc ${def.count} đơn Monki (+${def.bonusXu} Xu Mây)!`);
    },
    [showToast],
  );

  const handleClaimDailyQuest = useCallback(
    (questId: string) => {
      const now = Date.now();
      const snap = ensureDailyQuestState(townStateRef.current, now);
      const q = snap.dailyQuests.find((entry) => entry.id === questId);
      if (!q || q.claimed || q.progress < q.target) return;
      setTownState((prev) => {
        const synced = ensureDailyQuestState(prev, now);
        const target = synced.dailyQuests.find((entry) => entry.id === questId);
        if (!target || target.claimed || target.progress < target.target) return synced;
        return {
          ...synced,
          xuMay: synced.xuMay + target.rewardXu,
          dailyQuests: synced.dailyQuests.map((entry) =>
            entry.id === questId ? { ...entry, claimed: true } : entry,
          ),
        };
      });
      soundFX.sparkle();
      showToast(`Hoàn thành nhiệm vụ ngày (+${q.rewardXu} Xu Mây)!`);
    },
    [showToast],
  );

  const handleClaimDailyQuestBonus = useCallback(() => {
    const now = Date.now();
    const snap = ensureDailyQuestState(townStateRef.current, now);
    const allDone =
      snap.dailyQuests.length > 0 &&
      snap.dailyQuests.every((q) => q.progress >= q.target);
    if (!allDone || snap.dailyQuestBonusClaimed) return;
    setTownState((prev) => {
      const synced = ensureDailyQuestState(prev, now);
      const done =
        synced.dailyQuests.length > 0 &&
        synced.dailyQuests.every((q) => q.progress >= q.target);
      if (!done || synced.dailyQuestBonusClaimed) return synced;
      return {
        ...synced,
        xuMay: synced.xuMay + DAILY_QUEST_ALL_BONUS_XU,
        dailyQuestBonusClaimed: true,
      };
    });
    soundFX.sparkle();
    showToast(`Tuyệt vời! Nhận thưởng hoàn thành tất cả nhiệm vụ ngày (+${DAILY_QUEST_ALL_BONUS_XU} Xu)!`);
  }, [showToast]);

  const triggerNetCatchAction = useCallback(() => {
    if (energyRef.current <= 0) {
      showToast(
        'Bạn đã kiệt sức (0% Thể lực)! Hãy ăn món ngon, ăn trái cây hoặc ngủ trên giường để hồi sức.',
      );
      return;
    }
    const netStack = townStateRef.current.toolStacks.tool_net_wood;
    if (!netStack || netStack.count <= 0 || netStack.currentDurability <= 0) {
      setRepairPromptToolId('tool_net_wood');
      return;
    }
    const now = Date.now();
    if (now < netCooldownUntilRef.current) return;
    setHeldShowcaseCritter(null);
    netCooldownUntilRef.current = now + 3000;
    setNetCooldownRemaining(3);
    setNetCatchSignal((n) => n + 1);
  }, [showToast]);

  const triggerTongsCatchAction = useCallback(() => {
    if (energyRef.current <= 0) {
      showToast(
        'Bạn đã kiệt sức (0% Thể lực)! Hãy ăn món ngon, ăn trái cây hoặc ngủ trên giường để hồi sức.',
      );
      return;
    }
    const tongsStack = townStateRef.current.toolStacks.tool_tongs_wood;
    if (!tongsStack || tongsStack.count <= 0 || tongsStack.currentDurability <= 0) {
      setRepairPromptToolId('tool_tongs_wood');
      return;
    }
    const now = Date.now();
    if (now < tongsCooldownUntilRef.current) return;
    setHeldShowcaseCritter(null);
    tongsCooldownUntilRef.current = now + 1600;
    setTongsCooldownRemaining(2);
    setTongsCatchSignal((n) => n + 1);
  }, [showToast]);

  const triggerFishingAction = useCallback(() => {
    if (fishingPhaseRef.current === 'idle') {
      if (energyRef.current <= 0) {
        showToast(
          'Bạn đã kiệt sức (0% Thể lực)! Hãy ăn món ngon, ăn trái cây hoặc ngủ trên giường để hồi sức.',
        );
        return;
      }
      const rodStack = townStateRef.current.toolStacks.tool_rod_wood;
      if (!rodStack || rodStack.count <= 0 || rodStack.currentDurability <= 0) {
        setRepairPromptToolId('tool_rod_wood');
        return;
      }
    }
    setHeldShowcaseCritter(null);
    setFishingActionSignal((n) => n + 1);
  }, [showToast]);

  const tryTriggerHarvestNode = useCallback(() => {
    const node = nearbyHarvestNodeRef.current;
    const activeTool = equippedToolIdRef.current;
    const isMiningRock =
      node?.kind === 'rock' || (!node && isPickaxeTool(activeTool));
    if (energyRef.current <= 0 && isMiningRock) {
      showToast(
        'Bạn đã kiệt sức (0% Thể lực)! Hãy ăn món ngon, ăn trái cây hoặc ngủ trên giường để hồi sức.',
      );
      return;
    }
    setHarvestSignal((n) => n + 1);
  }, [showToast]);

  const tryTriggerPickFruit = useCallback(() => {
    const tree = nearbyFruitTreeRef.current;
    if (tree) {
      const fruitItemId =
        tree.fruitKind === 'coconut'
          ? 'ing_coconut'
          : tree.fruitKind === 'berry'
            ? 'ing_berry'
            : 'ing_apple';
      if (
        (townStateRef.current.inventory[fruitItemId] ?? 0) >=
        MAX_WILD_FRUIT_STACK
      ) {
        showToast(
          `${getItemDisplayName(fruitItemId)} đã đầy tối đa x${MAX_WILD_FRUIT_STACK}! Mở Túi đồ → Thu thập để ăn bớt nhé.`,
        );
        return;
      }
    }
    setPickFruitSignal((n) => n + 1);
  }, [showToast]);

  useEffect(() => {
    if (netCooldownRemaining <= 0) return;
    const id = window.setInterval(() => {
      const rem = Math.max(
        0,
        Math.ceil((netCooldownUntilRef.current - Date.now()) / 1000),
      );
      setNetCooldownRemaining(rem);
    }, 200);
    return () => window.clearInterval(id);
  }, [netCooldownRemaining]);

  useEffect(() => {
    if (tongsCooldownRemaining <= 0) return;
    const id = window.setInterval(() => {
      const rem = Math.max(
        0,
        Math.ceil((tongsCooldownUntilRef.current - Date.now()) / 1000),
      );
      setTongsCooldownRemaining(rem);
    }, 200);
    return () => window.clearInterval(id);
  }, [tongsCooldownRemaining]);

  const handleRepairTool = useCallback(
    (toolId: ToolId) => {
      if (!isRepairableTool(toolId)) return;
      const def = getToolDef(toolId);
      const wood = townStateRef.current.inventory.mat_wood ?? 0;
      const stone = townStateRef.current.inventory.mat_stone ?? 0;
      if (wood < TOOL_REPAIR_COST.wood || stone < TOOL_REPAIR_COST.stone) {
        showToast(
          `Cần ${TOOL_REPAIR_COST.wood} Gỗ + ${TOOL_REPAIR_COST.stone} Đá để sửa dụng cụ!`,
        );
        return;
      }

      setTownState((prev) => {
        const pWood = prev.inventory.mat_wood ?? 0;
        const pStone = prev.inventory.mat_stone ?? 0;
        if (pWood < TOOL_REPAIR_COST.wood || pStone < TOOL_REPAIR_COST.stone) {
          return prev;
        }
        const curStack = prev.toolStacks[toolId];
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            mat_wood: pWood - TOOL_REPAIR_COST.wood,
            mat_stone: pStone - TOOL_REPAIR_COST.stone,
          },
          toolStacks: {
            ...prev.toolStacks,
            [toolId]: {
              count: Math.max(1, curStack?.count ?? 1),
              currentDurability: def.maxDurability,
            },
          },
        };
      });

      setRepairPromptToolId((cur) => (cur === toolId ? null : cur));
      playCraftSound();
      showToast(
        `Đã sửa xong ${def.name} (-${TOOL_REPAIR_COST.wood} Gỗ, -${TOOL_REPAIR_COST.stone} Đá)!`,
      );
    },
    [showToast],
  );

  const consumeActiveToolDurability = useCallback(
    (targetToolId: ToolId, amount = 1) => {
      const snap = townStateRef.current;
      const activeId = snap.equippedToolId;
      if (activeId !== targetToolId) return;
      const curStack = snap.toolStacks[activeId];
      if (!curStack || curStack.count <= 0) return;
      const def = getToolDef(activeId);

      const willBreak = curStack.currentDurability <= amount;
      const willExhaustSingle = willBreak && curStack.count === 1;
      const repairable = isRepairableTool(activeId);

      setTownState((prev) => {
        const pActive = prev.equippedToolId;
        if (pActive !== targetToolId) return prev;
        const pStack = prev.toolStacks[pActive];
        if (!pStack || pStack.count <= 0) return prev;
        const pDef = getToolDef(pActive);

        if (pStack.currentDurability > amount) {
          return {
            ...prev,
            toolStacks: {
              ...prev.toolStacks,
              [pActive]: {
                count: pStack.count,
                currentDurability: pStack.currentDurability - amount,
              },
            },
          };
        }

        if (pStack.count > 1) {
          return {
            ...prev,
            toolStacks: {
              ...prev.toolStacks,
              [pActive]: {
                count: pStack.count - 1,
                currentDurability: pDef.maxDurability,
              },
            },
          };
        }

        if (isRepairableTool(pActive)) {
          return {
            ...prev,
            toolStacks: {
              ...prev.toolStacks,
              [pActive]: {
                count: pStack.count,
                currentDurability: 0,
              },
            },
          };
        }

        const nextStacks = { ...prev.toolStacks };
        delete nextStacks[pActive];
        return {
          ...prev,
          toolStacks: nextStacks,
          equippedToolId: null,
        };
      });

      if (willBreak) {
        playToolBreakSound();
        if (curStack.count > 1) {
          showToast(
            `${def.name} đã hỏng — tự động cầm cây mới (còn x${curStack.count - 1})`,
          );
        } else if (willExhaustSingle && repairable) {
          setRepairPromptToolId(activeId);
          showToast(
            `${def.name} đã hỏng! Bấm sửa ngay trên màn hình với ${TOOL_REPAIR_COST.wood} Gỗ + ${TOOL_REPAIR_COST.stone} Đá.`,
          );
        } else {
          showToast(`${def.name} đã gãy! Ghé Xưởng Rèn Bruno để rèn thêm nhé.`);
        }
      }
    },
    [showToast],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setPetMenuTarget(null);
        setBackpackOpen(false);
        setValleyModalOpen(false);
        setPhoneOpen((prev) => !prev);
      } else if (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I') {
        setPetMenuTarget(null);
        setPhoneOpen(false);
        setValleyModalOpen(false);
        setBackpackOpen((prev) => !prev);
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F') {
        if (caughtFishRef.current) {
          setCaughtFish(null);
          setCaughtIsNewRecord(false);
          setFishingDismissSignal((n) => n + 1);
          consumeActiveToolDurability('tool_rod_wood');
        } else if (caughtBugRef.current) {
          setCaughtBug(null);
          setCaughtIsNewRecord(false);
          setBugDismissSignal((n) => n + 1);
          consumeActiveToolDurability('tool_net_wood');
        } else if (caughtSeaRef.current) {
          const caughtMethod = getSeaDef(caughtSeaRef.current.seaId).catchMethod;
          setCaughtSea(null);
          setCaughtIsNewRecord(false);
          setSeaDismissSignal((n) => n + 1);
          consumeActiveToolDurability(
            caughtMethod === 'tongs' ? 'tool_tongs_wood' : 'tool_rod_wood',
          );
        } else if (equippedToolIdRef.current === 'tool_rod_wood') {
          triggerFishingAction();
        } else if (equippedToolIdRef.current === 'tool_tongs_wood') {
          triggerTongsCatchAction();
        } else if (equippedToolIdRef.current === 'tool_net_wood') {
          triggerNetCatchAction();
        } else if (nearbyHarvestNodeRef.current) {
          tryTriggerHarvestNode();
        } else if (nearbyFruitTreeRef.current) {
          tryTriggerPickFruit();
        } else {
          tryTriggerHarvestNode();
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        setJumpSignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    consumeActiveToolDurability,
    triggerFishingAction,
    triggerNetCatchAction,
    triggerTongsCatchAction,
    tryTriggerHarvestNode,
    tryTriggerPickFruit,
  ]);

  const currentOutfit = outfitsBySpecies[species];
  const fishBasketCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of townState.fishBasket) {
      counts[item.fishId] = (counts[item.fishId] ?? 0) + 1;
    }
    return counts;
  }, [townState.fishBasket]);

  const bugBasketCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of townState.bugBasket) {
      counts[item.bugId] = (counts[item.bugId] ?? 0) + 1;
    }
    return counts;
  }, [townState.bugBasket]);

  const seaBasketCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of townState.seaBasket) {
      counts[item.seaId] = (counts[item.seaId] ?? 0) + 1;
    }
    return counts;
  }, [townState.seaBasket]);

  const activePetLabel = useMemo(() => {
    if (!townState.activePetId) return null;
    const found = PET_CATALOG.find((p) => p.id === townState.activePetId);
    return found ? `${found.name} (${found.speciesLabel})` : null;
  }, [townState.activePetId]);

  const clearCheerTimer = useCallback(() => {
    if (cheerTimerRef.current !== null) {
      window.clearTimeout(cheerTimerRef.current);
      cheerTimerRef.current = null;
    }
  }, []);

  const startTimedCheer = useCallback(() => {
    clearCheerTimer();
    setAction('cheer');
    cheerTimerRef.current = window.setTimeout(() => {
      cheerTimerRef.current = null;
      setAction((cur) => (cur === 'cheer' ? 'idle' : cur));
    }, 3000);
  }, [clearCheerTimer]);

  useEffect(() => () => clearCheerTimer(), [clearCheerTimer]);

  const handleChangeOutfit = (nextOutfit: OutfitConfig) => {
    const prevMount = outfitsBySpecies[species].mount ?? 'none';
    const nextMount = nextOutfit.mount ?? 'none';
    if (
      nextMount !== 'none' &&
      nextMount !== prevMount &&
      happinessRef.current <= 0
    ) {
      showToast('Vui vẻ đang ở 0%! Hãy hồi phục Vui vẻ trước khi cưỡi thú cưỡi.');
      return;
    }
    const creatureForMount = CREATURE_CATALOG.find((c) => c.mountId === nextMount);
    if (creatureForMount) {
      setTownState((prev) =>
        prev.activeEggPet?.id === creatureForMount.id
          ? { ...prev, activeEggPet: null }
          : prev,
      );
    } else {
      flyVerticalRef.current = 0;
    }
    setOutfitsBySpecies((prev) => ({
      ...prev,
      [species]: nextOutfit,
    }));
    setHappiness((h) => Math.min(100, h + 1));
  };

  const handleSelectSpecies = useCallback((nextSpecies: CharacterSpecies) => {
    const activeEgg = townStateRef.current.activeEggPet;
    if (activeEgg) {
      const def = getCreatureDef(activeEgg.id);
      if (def) {
        setOutfitsBySpecies((prev) =>
          prev[nextSpecies]?.mount === def.mountId
            ? {
                ...prev,
                [nextSpecies]: { ...prev[nextSpecies], mount: 'none' },
              }
            : prev,
        );
      }
    }
    setSpecies(nextSpecies);
  }, []);

  const handleRedeemCode = (rawCode: string): { ok: boolean; message: string } => {
    const code = rawCode.trim().toLowerCase();
    if (!code) {
      return { ok: false, message: 'Vui lòng nhập mã code trước khi xác nhận!' };
    }
    if (code !== 'huyhuy03') {
      return { ok: false, message: `Mã "${rawCode.trim()}" không hợp lệ!` };
    }
    const alreadyRedeemed = (townStateRef.current.redeemedCodes ?? []).includes('huyhuy03');
    if (alreadyRedeemed) {
      return { ok: false, message: 'Mã huyhuy03 đã được sử dụng trước đó!' };
    }
    const rewardMaterialIds = [
      'mat_wood',
      'mat_stone',
      'ore_iron',
      'ore_gold',
      'mat_diamond',
      'mat_fossil_shell',
      'mat_fossil_clam',
    ] as const;
    setTownState((prev) => {
      if ((prev.redeemedCodes ?? []).includes('huyhuy03')) return prev;
      const nextInventory = { ...prev.inventory };
      for (const id of rewardMaterialIds) {
        nextInventory[id] = (nextInventory[id] ?? 0) + 100;
      }
      return {
        ...prev,
        xuMay: prev.xuMay + 90000,
        inventory: nextInventory,
        redeemedCodes: [...(prev.redeemedCodes ?? []), 'huyhuy03'],
      };
    });
    soundFX.sparkle();
    showToast('Nhận mã huyhuy03: +90.000 Xu & +100 mỗi nguyên liệu chặt/cuốc!');
    return {
      ok: true,
      message: 'Nhận thành công +90.000 Xu & +100 mỗi nguyên liệu chặt/cuốc!',
    };
  };

  useEffect(() => {
    const syncOwnedEggs = () => {
      const eggs = townStateRef.current.ownedEggs;
      if (!eggs || Object.keys(eggs).length === 0) return;
      const now = Date.now();
      setTownState((prev) => {
        if (!prev.ownedEggs || Object.keys(prev.ownedEggs).length === 0) return prev;
        const nextEggs: Record<string, OwnedEggProgress> = {};
        let changed = false;
        for (const [id, entry] of Object.entries(prev.ownedEggs)) {
          const synced = syncCreatureProgress(entry, now);
          nextEggs[id] = synced;
          if (
            Math.abs(synced.hunger - entry.hunger) > 0.05 ||
            Math.abs(synced.happiness - entry.happiness) > 0.05 ||
            synced.unlockedMaxStage !== entry.unlockedMaxStage
          ) {
            changed = true;
          }
        }
        return changed ? { ...prev, ownedEggs: nextEggs } : prev;
      });
    };
    if (phoneOpen) syncOwnedEggs();
    const timer = window.setInterval(syncOwnedEggs, 5000);
    return () => window.clearInterval(timer);
  }, [phoneOpen]);

  const handleFeedEggCreature = useCallback(
    (eggId: string) => {
      const def = getCreatureDef(eggId);
      const entry = townStateRef.current.ownedEggs?.[eggId];
      if (!def || !entry) return;
      const ownedSoup = MUSHROOM_SOUP_CATALOG.find(
        (s) => (townStateRef.current.dishInventory[s.id] ?? 0) > 0,
      );
      if (!ownedSoup) {
        showToast(
          'Bé Trứng/Rồng chỉ ăn Súp Nấm! Hãy hái nấm và nấu tại Nồi Súp Lửa Trại.',
        );
        return;
      }
      const now = Date.now();
      const check = applyCreatureFeed(entry, ownedSoup.petHappinessGain, now);
      if (!check.ok) {
        setTownState((prev) => {
          const cur = prev.ownedEggs?.[eggId];
          if (!cur) return prev;
          return {
            ...prev,
            ownedEggs: {
              ...prev.ownedEggs,
              [eggId]: syncCreatureProgress(cur, now),
            },
          };
        });
        showToast(check.reason ?? 'Bé vẫn đang no!');
        return;
      }

      let evolvedStage: CreatureStageIndex | null = null;
      let xpAdded = 0;
      let applied = false;
      const wasFollowingEgg = townStateRef.current.activeEggPet?.id === eggId;
      setTownState((prev) => {
        const curSoup = prev.dishInventory[ownedSoup.id] ?? 0;
        const curEntry = prev.ownedEggs?.[eggId];
        if (curSoup <= 0 || !curEntry) return prev;
        const res = applyCreatureFeed(curEntry, ownedSoup.petHappinessGain, now);
        if (!res.ok) return prev;
        applied = true;
        evolvedStage = res.evolvedToStage;
        xpAdded = res.xpAdded;
        const nextMounts =
          res.nextEntry.unlockedMaxStage >= 3 &&
          !(prev.unlockedMounts ?? ['none']).includes(def.mountId)
            ? Array.from(new Set([...(prev.unlockedMounts ?? ['none']), def.mountId]))
            : prev.unlockedMounts;
        const nextActiveEggPet =
          res.evolvedToStage !== null && prev.activeEggPet?.id === eggId
            ? res.evolvedToStage <= 2
              ? { id: eggId, stage: res.evolvedToStage as 0 | 1 | 2 }
              : happinessRef.current > 0
                ? null
                : prev.activeEggPet
            : prev.activeEggPet;
        const next: TownPlayerState = {
          ...prev,
          dishInventory: {
            ...prev.dishInventory,
            [ownedSoup.id]: curSoup - 1,
          },
          ownedEggs: {
            ...prev.ownedEggs,
            [eggId]: res.nextEntry,
          },
          unlockedMounts: nextMounts,
          activeEggPet: nextActiveEggPet,
        };
        return applyDailyQuestProgress(next, 'pet_care', 1);
      });

      if (!applied) return;
      if (evolvedStage === 3 && wasFollowingEgg && happinessRef.current > 0) {
        setOutfitsBySpecies((prev) => ({
          ...prev,
          [species]: { ...prev[species], mount: def.mountId },
        }));
      }
      setEggPetJoySignal((n) => n + 1);
      setHappiness((h) => Math.min(100, h + ownedSoup.petHappinessGain));
      if (evolvedStage !== null) {
        soundFX.sparkle();
        const stDef = getCreatureStageDef(eggId, evolvedStage);
        showToast(
          evolvedStage === 3
            ? `Chúc mừng! ${def.creatureName} đã tiến hóa lên Cấp 3 (${stDef.name}) — Mở khóa Thú cưỡi bay!`
            : `Tuyệt vời! ${def.creatureName} đã tiến hóa lên ${stDef.shortLabel} (${stDef.name})!`,
        );
      } else {
        playCraftSound();
        showToast(
          xpAdded > 0
            ? `Bé xì xụp ${ownedSoup.name}! (+${xpAdded} Tăng trưởng)`
            : `Bé xì xụp ${ownedSoup.name}!`,
        );
      }
    },
    [showToast, species],
  );

  const handlePlayEggCreature = useCallback(
    (eggId: string) => {
      const def = getCreatureDef(eggId);
      const entry = townStateRef.current.ownedEggs?.[eggId];
      if (!def || !entry) return;
      const now = Date.now();
      const check = applyCreaturePlay(entry, now);
      if (!check.ok) {
        setTownState((prev) => {
          const cur = prev.ownedEggs?.[eggId];
          if (!cur) return prev;
          return {
            ...prev,
            ownedEggs: {
              ...prev.ownedEggs,
              [eggId]: syncCreatureProgress(cur, now),
            },
          };
        });
        // Giống như Pet thường: dù độ vui > 75% hoặc đã max cấp, bấm vui đùa vẫn phải nhảy mừng & ăn mừng cùng nhân vật!
        startTimedCheer();
        setEggPetJoySignal((n) => n + 1);
        setHappiness((h) => Math.min(100, h + 3));
        playCraftSound();
        showToast(
          entry.unlockedMaxStage >= 3
            ? 'Bé thích thú nhảy nhót đùa giỡn cùng bạn!'
            : 'Bé thích thú nhảy nhót cùng bạn! (Độ vui > 75% nên chưa cộng thêm XP)',
        );
        return;
      }

      let evolvedStage: CreatureStageIndex | null = null;
      let xpAdded = 0;
      let applied = false;
      const wasFollowingEgg = townStateRef.current.activeEggPet?.id === eggId;
      setTownState((prev) => {
        const curEntry = prev.ownedEggs?.[eggId];
        if (!curEntry) return prev;
        const res = applyCreaturePlay(curEntry, now);
        if (!res.ok) return prev;
        applied = true;
        evolvedStage = res.evolvedToStage;
        xpAdded = res.xpAdded;
        const nextMounts =
          res.nextEntry.unlockedMaxStage >= 3 &&
          !(prev.unlockedMounts ?? ['none']).includes(def.mountId)
            ? Array.from(new Set([...(prev.unlockedMounts ?? ['none']), def.mountId]))
            : prev.unlockedMounts;
        const nextActiveEggPet =
          res.evolvedToStage !== null && prev.activeEggPet?.id === eggId
            ? res.evolvedToStage <= 2
              ? { id: eggId, stage: res.evolvedToStage as 0 | 1 | 2 }
              : happinessRef.current > 0
                ? null
                : prev.activeEggPet
            : prev.activeEggPet;
        const next: TownPlayerState = {
          ...prev,
          ownedEggs: {
            ...prev.ownedEggs,
            [eggId]: res.nextEntry,
          },
          unlockedMounts: nextMounts,
          activeEggPet: nextActiveEggPet,
        };
        return applyDailyQuestProgress(next, 'pet_care', 1);
      });

      if (!applied) return;
      if (evolvedStage === 3 && wasFollowingEgg && happinessRef.current > 0) {
        setOutfitsBySpecies((prev) => ({
          ...prev,
          [species]: { ...prev[species], mount: def.mountId },
        }));
      }
      startTimedCheer();
      setEggPetJoySignal((n) => n + 1);
      setHappiness((h) => Math.min(100, h + 3));
      if (evolvedStage !== null) {
        soundFX.sparkle();
        const stDef = getCreatureStageDef(eggId, evolvedStage);
        showToast(
          evolvedStage === 3
            ? `Chúc mừng! ${def.creatureName} đã đạt Cấp 3 (${stDef.name}) — Mở khóa Thú cưỡi bay!`
            : `Tuyệt vời! ${def.creatureName} đã tiến hóa lên ${stDef.shortLabel} (${stDef.name})!`,
        );
      } else {
        playCraftSound();
        showToast(
          xpAdded > 0
            ? `Bé thích thú đùa giỡn cùng bạn! (+${xpAdded} Tăng trưởng)`
            : 'Bé thích thú đùa giỡn cùng bạn!',
        );
      }
    },
    [showToast, species, startTimedCheer],
  );

  const handleUseEggElixir = useCallback(
    (eggId: string) => {
      const def = getCreatureDef(eggId);
      const entry = townStateRef.current.ownedEggs?.[eggId];
      if (!def || !entry) return;
      const qty = townStateRef.current.inventory[EGG_ELIXIR_ITEM.id] ?? 0;
      if (qty <= 0) {
        showToast(
          `Chưa có ${EGG_ELIXIR_ITEM.name}! Ghé Tiệm Tạp Hóa Pip → Thuốc đảo mây (${EGG_ELIXIR_ITEM.priceXu} Xu) để mua.`,
        );
        return;
      }
      const now = Date.now();
      const check = applyCreatureElixir(entry, now);
      if (!check.ok) {
        showToast(check.reason ?? 'Sinh vật đã đạt cấp tối đa!');
        return;
      }

      let evolvedStage: CreatureStageIndex | null = null;
      let xpAdded = 0;
      let applied = false;
      const wasFollowingEgg = townStateRef.current.activeEggPet?.id === eggId;
      setTownState((prev) => {
        const curQty = prev.inventory[EGG_ELIXIR_ITEM.id] ?? 0;
        const curEntry = prev.ownedEggs?.[eggId];
        if (curQty <= 0 || !curEntry) return prev;
        const res = applyCreatureElixir(curEntry, now);
        if (!res.ok) return prev;
        applied = true;
        evolvedStage = res.evolvedToStage;
        xpAdded = res.xpAdded;
        const nextMounts =
          res.nextEntry.unlockedMaxStage >= 3 &&
          !(prev.unlockedMounts ?? ['none']).includes(def.mountId)
            ? Array.from(new Set([...(prev.unlockedMounts ?? ['none']), def.mountId]))
            : prev.unlockedMounts;
        const nextActiveEggPet =
          res.evolvedToStage !== null && prev.activeEggPet?.id === eggId
            ? res.evolvedToStage <= 2
              ? { id: eggId, stage: res.evolvedToStage as 0 | 1 | 2 }
              : happinessRef.current > 0
                ? null
                : prev.activeEggPet
            : prev.activeEggPet;
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            [EGG_ELIXIR_ITEM.id]: curQty - 1,
          },
          ownedEggs: {
            ...prev.ownedEggs,
            [eggId]: res.nextEntry,
          },
          unlockedMounts: nextMounts,
          activeEggPet: nextActiveEggPet,
        };
      });

      if (!applied) return;
      if (evolvedStage === 3 && wasFollowingEgg && happinessRef.current > 0) {
        setOutfitsBySpecies((prev) => ({
          ...prev,
          [species]: { ...prev[species], mount: def.mountId },
        }));
      }
      setEggPetJoySignal((n) => n + 1);
      soundFX.sparkle();
      if (evolvedStage !== null) {
        const stDef = getCreatureStageDef(eggId, evolvedStage);
        showToast(
          evolvedStage === 3
            ? `Bùng nổ tăng trưởng! ${def.creatureName} lên thẳng Cấp 3 (${stDef.name}) — Mở khóa Thú cưỡi bay!`
            : `${EGG_ELIXIR_ITEM.name} phát huy tác dụng! ${def.creatureName} tiến hóa lên ${stDef.shortLabel}!`,
        );
      } else {
        showToast(
          `Đã dùng ${EGG_ELIXIR_ITEM.name}! (+${EGG_ELIXIR_ITEM.growthBoostPct}% cấp hiện tại • +${xpAdded} XP)`,
        );
      }
    },
    [showToast, species],
  );

  const handleSelectEggState = useCallback(
    (eggId: string, stage: CreatureStageIndex) => {
      const def = getCreatureDef(eggId);
      const rawEntry = townStateRef.current.ownedEggs?.[eggId];
      if (!def || !rawEntry) return;
      const synced = syncCreatureProgress(rawEntry, Date.now());
      if (stage > synced.unlockedMaxStage) {
        showToast(
          `Chưa mở khóa ${getCreatureStageDef(eggId, stage).shortLabel}! Hãy cho ăn Súp Nấm, chơi đùa hoặc dùng Dung dịch để nâng cấp.`,
        );
        return;
      }

      if (stage === 3) {
        const curOutfit = outfitsBySpecies[species];
        const riding = curOutfit.mount === def.mountId;
        if (riding) {
          flyVerticalRef.current = 0;
          setOutfitsBySpecies((prev) => ({
            ...prev,
            [species]: { ...prev[species], mount: 'none' },
          }));
          showToast(`Đã cất ${def.creatureName} Cấp 3.`);
          return;
        }
        if (happinessRef.current <= 0) {
          showToast('Vui vẻ đang ở 0%! Hãy hồi phục Vui vẻ trước khi cưỡi thú cưỡi.');
          return;
        }
        // Chọn Cấp 3 -> cất hoàn toàn pet cấp 0/1/2 (không xuất hiện cùng lúc) và mặc định cưỡi thú Cấp 3
        setTownState((prev) =>
          prev.activeEggPet?.id === eggId ? { ...prev, activeEggPet: null } : prev,
        );
        setOutfitsBySpecies((prev) => ({
          ...prev,
          [species]: { ...prev[species], mount: def.mountId },
        }));
        playCraftSound();
        showToast(
          `Đang cưỡi ${def.stages[3].name}! Dùng nút Bay lên / Hạ xuống + Joystick để bay lượn!`,
        );
        return;
      }

      const stageDef = getCreatureStageDef(eggId, stage);
      const isSameActive =
        townStateRef.current.activeEggPet?.id === eggId &&
        townStateRef.current.activeEggPet?.stage === stage;

      if (isSameActive) {
        setTownState((prev) => ({ ...prev, activeEggPet: null }));
        showToast(`Đã cất ${stageDef.name} vào túi.`);
        return;
      }

      // Chọn cấp 0/1/2 -> cất hoàn toàn thú cưỡi Cấp 3 (cả 2 loài) để không bao giờ dùng cùng lúc 2 cấp
      flyVerticalRef.current = 0;
      setOutfitsBySpecies((prev) => {
        let changed = false;
        const next = { ...prev };
        (['dog', 'rabbit'] as const).forEach((sp) => {
          if (next[sp]?.mount === def.mountId) {
            next[sp] = { ...next[sp], mount: 'none' };
            changed = true;
          }
        });
        return changed ? next : prev;
      });
      setTownState((prev) => ({
        ...prev,
        activeEggPet: { id: eggId, stage },
      }));
      playCraftSound();
      showToast(`${stageDef.name} đang đi song song cùng bạn!`);
    },
    [outfitsBySpecies, species, showToast],
  );

  useEffect(() => {
    if (happiness > 0) return;
    setOutfitsBySpecies((prev) => {
      const cur = prev[species];
      if (!cur.mount || cur.mount === 'none') return prev;
      window.setTimeout(
        () => showToast('Vui vẻ về 0% — không thể cưỡi thú cưỡi!'),
        0,
      );
      return {
        ...prev,
        [species]: { ...cur, mount: 'none' },
      };
    });
  }, [happiness, species, showToast]);

  const energyWorkAccumRef = useRef(0);
  const consumeEnergyWork = useCallback((points: number) => {
    if (points <= 0) return;
    energyWorkAccumRef.current += points;
    const whole = Math.floor(energyWorkAccumRef.current);
    if (whole > 0) {
      energyWorkAccumRef.current -= whole;
      setEnergy((e) => Math.max(0, e - whole));
    }
  }, []);

  useEffect(() => {
    const isOnsenSoak =
      activePicnicSeat !== null &&
      (ONSEN_SEAT_IDS as readonly number[]).includes(activePicnicSeat);
    if (isOnsenSoak) {
      const timer = window.setInterval(() => {
        setEnergy((e) => Math.min(100, e + 2));
        setHappiness((h) => Math.min(100, h + 2));
      }, 2500);
      return () => window.clearInterval(timer);
    }
    if (activePicnicSeat !== SWING_SEAT_ID && activePicnicSeat !== FERRIS_SEAT_ID) {
      return;
    }
    const timer = window.setInterval(() => {
      setHappiness((h) => Math.min(100, h + 1));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [activePicnicSeat]);

  useEffect(() => {
    const isOnsenSoak =
      activePicnicSeat !== null &&
      (ONSEN_SEAT_IDS as readonly number[]).includes(activePicnicSeat);
    if (
      sleepingCurtain ||
      isOnsenSoak ||
      activePicnicSeat === SWING_SEAT_ID ||
      activePicnicSeat === FERRIS_SEAT_ID
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHappiness((h) => Math.max(0, h - 1));
    }, 25000);
    return () => window.clearInterval(timer);
  }, [sleepingCurtain, activePicnicSeat]);

  const handleSelectAction = (nextAction: ActionType) => {
    const now = Date.now();
    const canGainEmoteJoy = now >= emoteJoyCooldownUntilRef.current;
    if (nextAction === 'cheer') {
      startTimedCheer();
      if (townStateRef.current.activePetId) {
        setPetJoySignal((n) => n + 1);
      }
      if (townStateRef.current.activeEggPet) {
        setEggPetJoySignal((n) => n + 1);
      }
      if (canGainEmoteJoy) {
        emoteJoyCooldownUntilRef.current = now + 45_000;
        setHappiness((h) => Math.min(100, h + 2));
      }
      return;
    }
    clearCheerTimer();
    setAction(nextAction);
    if (nextAction === 'wave' && canGainEmoteJoy) {
      emoteJoyCooldownUntilRef.current = now + 45_000;
      setHappiness((h) => Math.min(100, h + 2));
    }
  };

  const handleAdjustStats = (deltaEnergy: number, deltaHappiness: number) => {
    if (deltaEnergy !== 0) {
      setEnergy((e) => Math.max(0, Math.min(100, e + deltaEnergy)));
    }
    if (deltaHappiness !== 0) {
      setHappiness((h) => Math.max(0, Math.min(100, h + deltaHappiness)));
    }
  };

  const handleEquipTool = (toolId: ToolId | null) => {
    if (toolId !== null) {
      setHeldShowcaseCritter(null);
      setHoldingWateringCan(false);
    }
    if (toolId !== 'tool_rod_wood' && caughtFish) {
      setCaughtFish(null);
      setCaughtIsNewRecord(false);
      setFishingDismissSignal((n) => n + 1);
    }
    if (toolId !== 'tool_net_wood' && caughtBug) {
      setCaughtBug(null);
      setCaughtIsNewRecord(false);
      setBugDismissSignal((n) => n + 1);
    }
    if (
      toolId !== 'tool_rod_wood' &&
      toolId !== 'tool_tongs_wood' &&
      caughtSea
    ) {
      setCaughtSea(null);
      setCaughtIsNewRecord(false);
      setSeaDismissSignal((n) => n + 1);
    }
    setTownState((prev) => ({
      ...prev,
      equippedToolId: toolId,
    }));
    if (toolId === 'tool_rod_wood') {
      const curDur = townStateRef.current.toolStacks.tool_rod_wood?.currentDurability ?? 0;
      if (curDur <= 0) {
        setRepairPromptToolId('tool_rod_wood');
      } else {
        showToast('Lại vùng nước thoáng rồi bấm Câu cá nhé!');
      }
    } else if (toolId === 'tool_tongs_wood') {
      const curDur = townStateRef.current.toolStacks.tool_tongs_wood?.currentDurability ?? 0;
      if (curDur <= 0) {
        setRepairPromptToolId('tool_tongs_wood');
      } else {
        showToast('Cầm Kẹp biển trên bãi cát hoặc lặn xuống đáy biển để bắt cua, ghẹ, sò, san hô!');
      }
    } else if (toolId === 'tool_net_wood') {
      const curDur = townStateRef.current.toolStacks.tool_net_wood?.currentDurability ?? 0;
      if (curDur <= 0) {
        setRepairPromptToolId('tool_net_wood');
      } else if (worldMapRef.current === 'coral') {
        showToast('Ở Đảo San Hô hãy dùng Kẹp biển để bắt sinh vật bò & san hô, hoặc Cần câu để câu cá biển nhé!');
      } else {
        showToast('Đi chậm rón rén tiếp cận chính diện bọ/ếch rồi bấm Bắt (3s)!');
      }
    } else if (toolId && isHoeTool(toolId)) {
      showToast('Đứng trên vườn để Cuốc từng ô, Cuốc mọi ô, hoặc chạm ô cỏ!');
    } else if (toolId && isAxeTool(toolId)) {
      showToast('Dùng Rìu để chặt cây lấy gỗ hoặc hái nấm quanh đảo!');
    } else if (toolId && isPickaxeTool(toolId)) {
      showToast('Dùng Cuốc Chim để đập đá trên đảo hoặc đào quặng trong hang động!');
    }
  };

  const handleFishingStateChange = useCallback(
    (phase: FishingPhase, caught: CaughtFishEntry | null) => {
      setFishingPhase(phase);
      if (phase !== 'idle') {
        setHeldShowcaseCritter(null);
      }
      if (phase === 'caught' && caught) {
        consumeEnergyWork(1.5);
        if (caught.rarity === 'rare') {
          setHappiness((h) => Math.min(100, h + 2));
        }
        const prevBest = fishRecordsRef.current[caught.fishId] ?? 0;
        setCaughtIsNewRecord(caught.weightKg > prevBest);
        setCaughtBug(null);
        setCaughtFish(caught);
        setTownState((prev) => {
          const next: TownPlayerState = {
            ...prev,
            fishBasket: [...prev.fishBasket, caught],
            fishRecords: {
              ...prev.fishRecords,
              [caught.fishId]: Math.max(
                prev.fishRecords[caught.fishId] ?? 0,
                caught.weightKg,
              ),
            },
            fishCatchCounts: {
              ...prev.fishCatchCounts,
              [caught.fishId]: (prev.fishCatchCounts[caught.fishId] ?? 0) + 1,
            },
          };
          return applyDailyQuestProgress(next, 'catch_fish', 1);
        });
      } else if (phase === 'idle') {
        setCaughtFish(null);
      }
    },
    [consumeEnergyWork],
  );

  const handleBugCaught = useCallback((caught: CaughtBugEntry) => {
    consumeEnergyWork(1.25);
    if (caught.rarity === 'rare') {
      setHappiness((h) => Math.min(100, h + 2));
    }
    setHeldShowcaseCritter(null);
    const prevBest = bugRecordsRef.current[caught.bugId] ?? 0;
    setCaughtIsNewRecord(caught.weightKg > prevBest);
    setCaughtFish(null);
    setCaughtSea(null);
    setCaughtBug(caught);
    setTownState((prev) => {
      const next: TownPlayerState = {
        ...prev,
        bugBasket: [...prev.bugBasket, caught],
        bugRecords: {
          ...prev.bugRecords,
          [caught.bugId]: Math.max(
            prev.bugRecords[caught.bugId] ?? 0,
            caught.weightKg,
          ),
        },
        bugCatchCounts: {
          ...prev.bugCatchCounts,
          [caught.bugId]: (prev.bugCatchCounts[caught.bugId] ?? 0) + 1,
        },
      };
      return applyDailyQuestProgress(next, 'catch_bug', 1);
    });
  }, [consumeEnergyWork]);

  const handleSeaCaught = useCallback((caught: CaughtSeaEntry) => {
    consumeEnergyWork(1.25);
    if (caught.rarity === 'rare') {
      setHappiness((h) => Math.min(100, h + 2));
    }
    setHeldShowcaseCritter(null);
    const prevBest = seaRecordsRef.current[caught.seaId] ?? 0;
    setCaughtIsNewRecord(caught.weightKg > prevBest);
    setCaughtFish(null);
    setCaughtBug(null);
    setCaughtSea(caught);
    setTownState((prev) => ({
      ...prev,
      seaBasket: [...prev.seaBasket, caught],
      seaRecords: {
        ...prev.seaRecords,
        [caught.seaId]: Math.max(
          prev.seaRecords[caught.seaId] ?? 0,
          caught.weightKg,
        ),
      },
      seaCatchCounts: {
        ...prev.seaCatchCounts,
        [caught.seaId]: (prev.seaCatchCounts[caught.seaId] ?? 0) + 1,
      },
    }));
  }, [consumeEnergyWork]);

  const handleSelectHoldCritter = useCallback(
    (kind: 'fish' | 'bug' | 'sea' | 'crop' | 'mushroom', id: string) => {
      if (
        heldShowcaseCritter &&
        heldShowcaseCritter.kind === kind &&
        heldShowcaseCritter.id === id
      ) {
        setHeldShowcaseCritter(null);
        showToast('Đã cất.');
        return;
      }
      if (kind === 'crop') {
        const crop = getCropById(id);
        if (!crop) return;
        const rec = townStateRef.current.cropRecords[id];
        const mutation: CropMutationVariant = rec?.hasRainbow
          ? 'rainbow'
          : rec?.hasGold
            ? 'gold'
            : rec?.hasGiant
              ? 'giant'
              : 'normal';
        const carryMode =
          rec?.hasGiant || (rec?.maxKg ?? 0) >= 8.0 ? 'hug' : 'hand';
        setHeldShowcaseCritter({ kind: 'crop', id, carryMode, mutation });
        setPhoneOpen(false);
        showToast(`Đang cầm ${crop.harvestName}!`);
        return;
      }
      if (kind === 'mushroom') {
        const mDef = getMushroomDef(id);
        setHeldShowcaseCritter({ kind: 'mushroom', id, carryMode: 'hand' });
        showToast(`Đang cầm ${mDef.name} trên tay!`);
        return;
      }
      if (kind === 'sea') {
        const sDef = getSeaDef(id);
        setHeldShowcaseCritter({ kind: 'sea', id, carryMode: sDef.carryMode });
        showToast(`Đang cầm ${sDef.name} trên tay!`);
        return;
      }
      const carryMode = kind === 'fish' ? getFishDef(id).carryMode : 'hand';
      const label = kind === 'fish' ? getFishDef(id).name : getBugDef(id).name;
      setHeldShowcaseCritter({ kind, id, carryMode });
      showToast(`Đang cầm ${label} trên tay!`);
    },
    [heldShowcaseCritter, showToast],
  );

  const handleDismissCaughtFish = useCallback(() => {
    setCaughtFish(null);
    setCaughtIsNewRecord(false);
    setFishingDismissSignal((n) => n + 1);
    consumeActiveToolDurability('tool_rod_wood');
  }, [consumeActiveToolDurability]);

  const handleDismissCaughtBug = useCallback(() => {
    setCaughtBug(null);
    setCaughtIsNewRecord(false);
    setBugDismissSignal((n) => n + 1);
    consumeActiveToolDurability('tool_net_wood');
  }, [consumeActiveToolDurability]);

  const handleDismissCaughtSea = useCallback(() => {
    const caught = caughtSeaRef.current;
    const method = caught ? getSeaDef(caught.seaId).catchMethod : 'rod';
    setCaughtSea(null);
    setCaughtIsNewRecord(false);
    setSeaDismissSignal((n) => n + 1);
    consumeActiveToolDurability(
      method === 'tongs' ? 'tool_tongs_wood' : 'tool_rod_wood',
    );
  }, [consumeActiveToolDurability]);

  const handleHarvestImpact = useCallback(
    (node: HarvestNodeInfo, yieldedItemId: string | null, bonusItems?: string[]) => {
      setHeldShowcaseCritter(null);
      if (!yieldedItemId) {
        showToast(
          node.kind === 'bamboo_shoot'
            ? 'Măng tươi vừa được hái, chờ một lát sẽ mọc mầm lại nhé!'
            : node.kind === 'mushroom'
              ? 'Cây nấm vừa được hái, chờ một lát sẽ mọc lại nhé!'
              : node.kind === 'bamboo'
                ? 'Khóm tre vừa thu hoạch xong, chờ chút hoặc qua khóm khác nhé!'
                : node.kind === 'tree'
                  ? 'Cây vừa rụng hết gỗ, chờ chút hoặc qua cây khác nhé!'
                  : 'Tảng đá vừa khai thác xong, thử tảng đá bên cạnh nhé!',
        );
        return;
      }

      let breakNotice: string | null = null;
      let didBreak = false;
      const wear =
        node.kind === 'bamboo_shoot' ? 0 : node.kind === 'mushroom' ? 0.5 : 1;

      const isMushroomYield = yieldedItemId.startsWith('mushroom_');
      const mushroomDef = isMushroomYield ? getMushroomDef(yieldedItemId) : null;
      const rolledMushroomKg = mushroomDef
        ? Number(
            (
              (mushroomDef.rarity === 'rare' ? 0.25 : 0.12) +
              Math.random() * (mushroomDef.rarity === 'rare' ? 0.45 : 0.28)
            ).toFixed(2),
          )
        : 0;

      setTownState((prev) => {
        let nextPrev = prev;
        if (isMushroomYield) {
          nextPrev = {
            ...prev,
            inventory: {
              ...prev.inventory,
              [yieldedItemId]: (prev.inventory[yieldedItemId] ?? 0) + 1,
            },
            mushroomCounts: {
              ...prev.mushroomCounts,
              [yieldedItemId]: (prev.mushroomCounts[yieldedItemId] ?? 0) + 1,
            },
            mushroomRecords: {
              ...prev.mushroomRecords,
              [yieldedItemId]: Math.max(
                prev.mushroomRecords[yieldedItemId] ?? 0,
                rolledMushroomKg,
              ),
            },
          };
          nextPrev = applyDailyQuestProgress(nextPrev, 'forage_mushroom', 1);
        } else if (yieldedItemId === 'mat_stone') {
          nextPrev = applyDailyQuestProgress(nextPrev, 'mine_stone', 1);
        } else if (
          yieldedItemId === 'mat_fossil_shell' ||
          yieldedItemId === 'mat_fossil_clam'
        ) {
          nextPrev = applyDailyQuestProgress(nextPrev, 'collect_fossil', 1);
        } else if (yieldedItemId === 'mat_wood' || yieldedItemId === 'mat_bamboo') {
          nextPrev = applyDailyQuestProgress(nextPrev, 'chop_wood', 1);
        }

        if (bonusItems && bonusItems.length > 0) {
          const fossilCount = bonusItems.filter(
            (id) => id === 'mat_fossil_shell' || id === 'mat_fossil_clam',
          ).length;
          if (fossilCount > 0) {
            nextPrev = applyDailyQuestProgress(nextPrev, 'collect_fossil', fossilCount);
          }
        }

        if (wear <= 0) return nextPrev;
        const activeId = nextPrev.equippedToolId;
        if (!activeId) return nextPrev;
        const curStack = nextPrev.toolStacks[activeId];
        if (!curStack || curStack.count <= 0) return nextPrev;

        const def = getToolDef(activeId);
        const remainingDur = Number((curStack.currentDurability - wear).toFixed(1));
        if (remainingDur > 0) {
          return {
            ...nextPrev,
            toolStacks: {
              ...nextPrev.toolStacks,
              [activeId]: {
                count: curStack.count,
                currentDurability: remainingDur,
              },
            },
          };
        }

        didBreak = true;
        if (curStack.count > 1) {
          const nextCount = curStack.count - 1;
          breakNotice = `${def.name} đã hỏng — tự động cầm cây mới (còn x${nextCount})`;
          return {
            ...nextPrev,
            toolStacks: {
              ...nextPrev.toolStacks,
              [activeId]: {
                count: nextCount,
                currentDurability: def.maxDurability,
              },
            },
          };
        }

        const nextStacks = { ...nextPrev.toolStacks };
        delete nextStacks[activeId];
        breakNotice = `${def.name} đã gãy! Ghé Xưởng Rèn Bruno để rèn thêm nhé.`;
        return {
          ...nextPrev,
          toolStacks: nextStacks,
          equippedToolId: null,
        };
      });

      if (didBreak) {
        playToolBreakSound();
      }
      if (breakNotice) {
        showToast(breakNotice);
      } else if (yieldedItemId === 'mat_bamboo_shoot') {
        showToast('+1 Măng Tươi (chế tạo nội thất Nhật tại Tiệm Bản Vẽ Milo!)');
      } else if (yieldedItemId === 'mat_bamboo') {
        showToast('+1 Tre Xanh (chế tạo nội thất Nhật tại Tiệm Bản Vẽ Milo!)');
      } else if (mushroomDef) {
        showToast(
          mushroomDef.rarity === 'rare'
            ? `Hái được ${mushroomDef.name} quý hiếm! (${rolledMushroomKg.toFixed(2)} kg)`
            : `+1 ${mushroomDef.name} (có thể nấu súp ở Lửa trại!)`,
        );
      } else if (bonusItems && bonusItems.length > 0) {
        if (bonusItems.includes('mat_diamond')) {
          showToast('Tuyệt vời! Bạn vừa đào trúng Kim Cương lấp lánh!');
        } else if (bonusItems.includes('ore_gold')) {
          showToast('May mắn quá! Đào ra Quặng Vàng quý hiếm!');
        } else if (yieldedItemId === 'mat_fossil_clam') {
          showToast('Đào được Vỏ Sò Hóa Thạch cổ xưa trong hang!');
        } else if (yieldedItemId === 'mat_fossil_shell' || bonusItems.includes('mat_fossil_shell')) {
          showToast('Đào được Vỏ Ốc Hóa Thạch cổ xưa trong hang!');
        }
      } else if (yieldedItemId === 'mat_fossil_clam') {
        showToast('Đào được Vỏ Sò Hóa Thạch cổ xưa trong hang!');
      } else if (yieldedItemId === 'mat_fossil_shell') {
        showToast('Đào được Vỏ Ốc Hóa Thạch cổ xưa trong hang!');
      }
      consumeEnergyWork(
        node.kind === 'bamboo_shoot' ? 0.4 : node.kind === 'mushroom' ? 0.5 : 1.2,
      );
    },
    [consumeEnergyWork, showToast],
  );

  const handleCollectDropItem = useCallback(
    (itemId: string) => {
      const isWildFruit =
        itemId === 'ing_apple' ||
        itemId === 'ing_berry' ||
        itemId === 'ing_coconut';
      if (isWildFruit) {
        const curQty = townStateRef.current.inventory[itemId] ?? 0;
        if (curQty >= MAX_WILD_FRUIT_STACK) {
          showToast(
            `${getItemDisplayName(itemId)} đã đầy tối đa x${MAX_WILD_FRUIT_STACK}! Mở Túi đồ → Thu thập để ăn bớt nhé.`,
          );
          return;
        }
        consumeEnergyWork(0.5);
      }
      setTownState((prev) => {
        const cur = prev.inventory[itemId] ?? 0;
        if (isWildFruit && cur >= MAX_WILD_FRUIT_STACK) return prev;
        const nextQty = isWildFruit
          ? Math.min(MAX_WILD_FRUIT_STACK, cur + 1)
          : cur + 1;
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            [itemId]: nextQty,
          },
        };
      });
      showToast(`+1 ${getItemDisplayName(itemId)}`);
    },
    [consumeEnergyWork, showToast],
  );

  const handleTravelToMap = useCallback(
    (dest: 'island' | 'valley' | 'coral') => {
      const originMap = worldMapRef.current;
      setInCave(false);
      setInHouse(false);
      setEditFurnitureMode(false);
      setSelectedFurnitureId(null);
      setFurnitureModalOpen(false);
      setActiveDisplayFurnitureId(null);
      setHouseToolsOpen(false);
      setNearbyHouseLamp(null);
      setHousePose(null);
      returnToFurnitureModalRef.current = false;
      setValleyModalOpen(false);
      setHomeSleepOpen(false);
      setPhoneOpen(false);
      setBackpackOpen(false);
      setKitchenModalOpen(false);
      setFarmerModalOpen(false);
      setActiveAnimalModal(null);
      setArtisanModalOpen(false);
      setFeedMillModalOpen(false);
      setHoldingWateringCan(false);
      setNearWellCan(false);
      setFarmTrayMode(null);
      setPlacingNectarBush(false);
      setTerraformMode(false);
      setBridgePickerOpen(false);
      setActiveVillagerId(null);
      setNearestVillager(null);
      setSweepDragItem(null);
      setActiveTownNpcId(null);
      setJacobOpen(false);
      setQuestBoardOpen(false);
      setNearCaveSign(false);
      setCaveGuideOpen(false);
      setNearSoupPot(false);
      setSoupPotOpen(false);
      setFossilCenterModalOpen(false);
      setCloudGalleryModalOpen(false);
      setPetMenuTarget(null);
      setNearBalloon(false);
      setNearCloudBoat(false);
      setNearbyDockGuide(false);
      setCloudBoatModalOpen(false);
      setSelectedCloudBoatDest(null);
      setNearbyHarvestNode(null);
      setNearbyFruitTree(null);
      setCanFish(false);
      setCaughtFish(null);
      setCaughtBug(null);
      setCaughtSea(null);
      setCaughtIsNewRecord(false);
      setNearbyFarmPlot(null);
      diveVerticalRef.current = 0;
      setDivingState({ inWater: false, isDiving: false });
      playBalloonWhooshSound();
      setTravelMsg(
        dest === 'coral'
          ? 'Đang căng buồm Thuyền Mây đến Đảo San Hô...'
          : dest === 'valley'
            ? 'Đang bay khinh khí cầu sang Thung Lũng Nông Trại...'
            : originMap === 'coral'
              ? 'Đang dong buồm Thuyền Mây trở về Đảo Mây...'
              : 'Đang bay khinh khí cầu trở về Đảo Mây...',
      );
      window.setTimeout(() => {
        setWorldMap(dest);
      }, 420);
      window.setTimeout(() => {
        setTravelMsg(null);
        showToast(
          dest === 'coral'
            ? 'Chào mừng đến Đảo San Hô! Dùng Cần câu câu cá biển & Kẹp biển bắt cua, ghẹ, sò, san hô nhé!'
            : dest === 'valley'
              ? 'Chào mừng đến Thung Lũng Nông Trại!'
              : 'Đã trở về Đảo Mây!',
        );
      }, 1050);
    },
    [showToast],
  );

  const ownedSeedList = useMemo(
    () => CROP_CATALOG.filter((c) => (townState.inventory[c.seedId] ?? 0) > 0),
    [townState.inventory],
  );

  const hasGrassPlot = useMemo(
    () => Object.values(townState.farmPlots).some((p) => p.stage === 'grass'),
    [townState.farmPlots],
  );

  const cowMilkReady = valleyTimeNow >= townState.cowMilkReadyAt;
  const milkCooldownSec = Math.max(
    0,
    Math.ceil((townState.cowMilkReadyAt - valleyTimeNow) / 1000),
  );
  const eggCooldownSec = Math.max(
    0,
    Math.ceil((townState.coopEggReadyAt - valleyTimeNow) / 1000),
  );
  const sheepWoolReady = valleyTimeNow >= townState.sheepWoolReadyAt;
  const woolCooldownSec = Math.max(
    0,
    Math.ceil((townState.sheepWoolReadyAt - valleyTimeNow) / 1000),
  );
  const hiveHoneyReady = townState.hiveStoredHoney > 0;
  const honeyCooldownSec = useMemo(() => {
    const hasNectar = townState.nectarBushes.some((b) => b.nectarLeft > 0);
    if (!hasNectar || townState.hiveStoredHoney >= HIVE_MAX_HONEY) return 0;
    const dropsNeeded = Math.max(1, HIVE_NECTAR_PER_JAR - townState.hiveNectarBuffer);
    return Math.max(
      0,
      dropsNeeded * HIVE_FORAGE_SECONDS - townState.hiveCycleElapsedSec,
    );
  }, [
    townState.nectarBushes,
    townState.hiveStoredHoney,
    townState.hiveNectarBuffer,
    townState.hiveCycleElapsedSec,
  ]);
  const artisanActive = townState.artisanSlots.length > 0;
  const feedMillActive = townState.feedMillSlots.length > 0;

  const holdingWateringCanRef = useRef(holdingWateringCan);
  holdingWateringCanRef.current = holdingWateringCan;

  const getActiveHoeId = useCallback((): ToolId | null => {
    const snap = townStateRef.current;
    const eq = snap.equippedToolId;
    if (eq && isHoeTool(eq)) {
      const st = snap.toolStacks[eq];
      if (st && st.count > 0 && st.currentDurability > 0) return eq;
    }
    return null;
  }, []);

  const fireFarmTileFx = useCallback(
    (
      plotId: string,
      kind: 'hoe' | 'water' | 'plant' | 'harvest' | 'fertilize',
    ) => {
      setFarmTileFxSignal((prev) => ({
        plotId,
        kind,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [],
  );

  const handleToggleWellWateringCan = useCallback(() => {
    setHeldShowcaseCritter(null);
    setHoldingWateringCan((prev) => {
      const next = !prev;
      if (next) {
        setTownState((st) =>
          st.equippedToolId !== null ? { ...st, equippedToolId: null } : st,
        );
        showToast('Đã cầm Bình tưới từ giếng! Chạm ô đất hoặc bấm Tưới nước.');
      } else {
        showToast('Đã đặt Bình tưới lại cạnh giếng.');
      }
      return next;
    });
  }, [showToast]);

  const triggerFarmAction = useCallback(
    (
      kind: 'hoe' | 'hoe_all' | 'water' | 'plant' | 'harvest' | 'fertilize',
      seedId?: string,
    ) => {
      if (kind === 'hoe' || kind === 'hoe_all') {
        if (!getActiveHoeId()) {
          showToast('Hãy chọn Cuốc Làm Vườn trong Túi đồ hoặc rèn tại Xưởng Rèn Bruno!');
          return;
        }
      }
      if (kind === 'water') {
        if (!holdingWateringCanRef.current) {
          showToast('Lại giếng nước để cầm Bình tưới trước nhé!');
          return;
        }
      }
      if (kind === 'fertilize') {
        if ((townStateRef.current.inventory.item_fertilizer ?? 0) <= 0) {
          showToast('Hết Phân bón rồi! Ghé Bác Tom để mua thêm.');
          return;
        }
      }
      setHeldShowcaseCritter(null);
      setFarmActionSignal((prev) => ({
        kind,
        seedId,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [getActiveHoeId, showToast],
  );

  const handleFarmPlotAction = useCallback(
    (
      plotId: string,
      kind: 'hoe' | 'hoe_all' | 'water' | 'plant' | 'harvest' | 'fertilize',
      seedId?: string,
    ) => {
      if (kind === 'hoe') {
        const hoeId = getActiveHoeId();
        if (!hoeId) return;
        const target = townStateRef.current.farmPlots[plotId];
        if (!target || target.stage !== 'grass') return;
        setTownState((prev) => {
          const cur = prev.farmPlots[plotId];
          if (!cur || cur.stage !== 'grass') return prev;
          return {
            ...prev,
            farmPlots: {
              ...prev.farmPlots,
              [plotId]: {
                ...cur,
                stage: 'tilled',
                cropId: null,
                watered: false,
                elapsedSec: 0,
              },
            },
          };
        });
        consumeActiveToolDurability(hoeId, 1);
        consumeEnergyWork(1);
        return;
      }

      if (kind === 'hoe_all') {
        const hoeId = getActiveHoeId();
        if (!hoeId) return;
        const hoeDur = townStateRef.current.toolStacks[hoeId]?.currentDurability ?? 0;
        if (hoeDur <= 0) return;
        const grassIds = Object.values(townStateRef.current.farmPlots)
          .filter((p) => p.stage === 'grass')
          .map((p) => p.id);
        if (grassIds.length === 0) {
          showToast('Tất cả 48 ô đất đều đã được cuốc sẵn rồi!');
          return;
        }
        const batchIds = grassIds.slice(0, hoeDur);
        setTownState((prev) => {
          const nextPlots = { ...prev.farmPlots };
          for (const id of batchIds) {
            const p = nextPlots[id];
            if (p && p.stage === 'grass') {
              nextPlots[id] = {
                ...p,
                stage: 'tilled',
                cropId: null,
                watered: false,
                elapsedSec: 0,
              };
            }
          }
          return {
            ...prev,
            farmPlots: nextPlots,
          };
        });
        consumeActiveToolDurability(hoeId, batchIds.length);
        consumeEnergyWork(Math.min(8, Math.max(2, Math.ceil(batchIds.length * 0.4))));
        showToast(`Đã cuốc xong ${batchIds.length} ô đất!`);
        return;
      }

      if (kind === 'water') {
        if (!holdingWateringCanRef.current) return;
        const target = townStateRef.current.farmPlots[plotId];
        if (!target || target.stage === 'grass' || target.watered) return;
        setTownState((prev) => {
          const cur = prev.farmPlots[plotId];
          if (!cur || cur.stage === 'grass' || cur.watered) return prev;
          const next: TownPlayerState = {
            ...prev,
            farmPlots: {
              ...prev.farmPlots,
              [plotId]: { ...cur, watered: true },
            },
          };
          return applyDailyQuestProgress(next, 'water_plot', 1);
        });
        consumeEnergyWork(0.5);
        showToast('Đã tưới nước!');
        return;
      }

      if (kind === 'plant') {
        const snap = townStateRef.current;
        const target = snap.farmPlots[plotId];
        if (!target || target.stage !== 'tilled') return;
        const chosenSeedId =
          seedId && (snap.inventory[seedId] ?? 0) > 0
            ? seedId
            : CROP_CATALOG.find((c) => (snap.inventory[c.seedId] ?? 0) > 0)?.seedId;
        if (!chosenSeedId) {
          showToast('Hết hạt giống rồi! Ghé quầy Bác Tom để mua thêm.');
          return;
        }
        const def = getCropBySeedId(chosenSeedId);
        if (!def) return;
        setTownState((prev) => {
          const cur = prev.farmPlots[plotId];
          const count = prev.inventory[chosenSeedId] ?? 0;
          if (!cur || cur.stage !== 'tilled' || count <= 0) return prev;
          const next: TownPlayerState = {
            ...prev,
            inventory: {
              ...prev.inventory,
              [chosenSeedId]: count - 1,
            },
            farmPlots: {
              ...prev.farmPlots,
              [plotId]: {
                ...cur,
                stage: 'planted',
                cropId: def.id,
                elapsedSec: 0,
                mutation: 'normal',
              },
            },
          };
          return applyDailyQuestProgress(next, 'plant_crop', 1);
        });
        consumeEnergyWork(0.5);
        showToast(`Đã gieo ${def.seedName}!`);
        return;
      }

      if (kind === 'fertilize') {
        const target = townStateRef.current.farmPlots[plotId];
        if (!target || (target.stage !== 'tilled' && target.stage !== 'planted') || target.fertilized) {
          return;
        }
        if ((townStateRef.current.inventory.item_fertilizer ?? 0) <= 0) {
          showToast('Hết Phân bón rồi!');
          return;
        }
        setTownState((prev) => {
          const cur = prev.farmPlots[plotId];
          const qty = prev.inventory.item_fertilizer ?? 0;
          if (!cur || (cur.stage !== 'tilled' && cur.stage !== 'planted') || cur.fertilized || qty <= 0) {
            return prev;
          }
          return {
            ...prev,
            inventory: {
              ...prev.inventory,
              item_fertilizer: qty - 1,
            },
            farmPlots: {
              ...prev.farmPlots,
              [plotId]: {
                ...cur,
                fertilized: true,
              },
            },
          };
        });
        consumeEnergyWork(0.5);
        showToast('Đã bón phân! Cây lớn nhanh & dễ ra đột biến!');
        return;
      }

      if (kind === 'harvest') {
        const target = townStateRef.current.farmPlots[plotId];
        if (!target || target.stage !== 'ready' || !target.cropId) return;
        const def = getCropById(target.cropId);
        if (!def) return;
        const outcome = rollCropHarvestOutcome(def, target.mutation);
        const mutatedVariant =
          outcome.variant !== 'normal' ? outcome.variant : null;
        const xuValue = mutatedVariant
          ? computeMutatedCropXuValue(def, mutatedVariant, outcome.weightKg)
          : 0;
        setTownState((prev) => {
          const cur = prev.farmPlots[plotId];
          if (!cur || cur.stage !== 'ready' || !cur.cropId) return prev;
          const prevRec = prev.cropRecords[def.id] ?? {
            maxKg: def.minWeightKg,
            count: 0,
            hasGiant: false,
            hasGold: false,
            hasRainbow: false,
          };
          const normalQty = mutatedVariant
            ? Math.max(0, def.harvestQty - 1)
            : def.harvestQty;
          const nextInventory: Record<string, number> = {
            ...prev.inventory,
          };
          if (normalQty > 0) {
            nextInventory[def.harvestItemId] =
              (nextInventory[def.harvestItemId] ?? 0) + normalQty;
          }
          if (def.isFlower) {
            nextInventory[def.seedId] = (nextInventory[def.seedId] ?? 0) + 1;
          }
          const nextMutatedBasket = mutatedVariant
            ? [
                ...prev.mutatedCropBasket,
                {
                  uid: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  cropId: def.id,
                  name: def.harvestName,
                  variant: mutatedVariant,
                  weightKg: outcome.weightKg,
                  xuValue,
                  harvestedAt: Date.now(),
                },
              ]
            : prev.mutatedCropBasket;
          const next: TownPlayerState = {
            ...prev,
            inventory: nextInventory,
            mutatedCropBasket: nextMutatedBasket,
            cropRecords: {
              ...prev.cropRecords,
              [def.id]: {
                maxKg: Math.max(prevRec.maxKg, outcome.weightKg),
                count: prevRec.count + 1,
                hasGiant: prevRec.hasGiant || outcome.variant === 'giant',
                hasGold: prevRec.hasGold || outcome.variant === 'gold',
                hasRainbow: prevRec.hasRainbow || outcome.variant === 'rainbow',
              },
            },
            farmPlots: {
              ...prev.farmPlots,
              [plotId]: {
                ...cur,
                stage: 'tilled',
                cropId: null,
                watered: false,
                fertilized: false,
                elapsedSec: 0,
                mutation: 'normal',
              },
            },
          };
          return applyDailyQuestProgress(next, 'harvest_crop', 1);
        });
        consumeEnergyWork(0.75);
        if (mutatedVariant) {
          setHappiness((h) => Math.min(100, h + 6));
        }
        if (outcome.isGiantHug) {
          setHeldShowcaseCritter({
            kind: 'crop',
            id: def.id,
            carryMode: 'hug',
            mutation: outcome.variant,
          });
        }
        const tag =
          outcome.variant === 'rainbow'
            ? ' • Đột biến Cầu Vồng!'
            : outcome.variant === 'gold'
              ? ' • Đột biến Vàng Hiếm!'
              : outcome.variant === 'giant'
                ? ' • Đột biến Khổng Lồ!'
                : '';
        showToast(
          mutatedVariant
            ? `Thu 1 ${def.harvestName} (${outcome.weightKg} kg${tag} +6% Vui vẻ — Bán cho Bác Tom +${xuValue} Xu)${
                def.isFlower ? ' +1 hạt' : ''
              }`
            : `+${def.harvestQty} ${def.harvestName} (${outcome.weightKg} kg)${
                def.isFlower ? ' +1 hạt' : ''
              }`,
        );
      }
    },
    [consumeActiveToolDurability, consumeEnergyWork, getActiveHoeId, showToast],
  );

  const handleTapFarmPlot = useCallback(
    (plotId: string) => {
      const plot = townStateRef.current.farmPlots[plotId];
      if (!plot) return;
      if (plot.stage === 'grass') {
        if (getActiveHoeId()) {
          handleFarmPlotAction(plotId, 'hoe');
          fireFarmTileFx(plotId, 'hoe');
        } else {
          showToast('Cầm Cuốc Làm Vườn trong Túi đồ để cuốc đất!');
        }
        return;
      }
      if (holdingWateringCanRef.current && !plot.watered) {
        handleFarmPlotAction(plotId, 'water');
        fireFarmTileFx(plotId, 'water');
        return;
      }
      if (plot.stage === 'tilled') {
        setFarmTrayMode('seed');
        return;
      }
      if (plot.stage === 'planted' || plot.stage === 'ready') {
        setFarmTrayMode('harvest');
      }
    },
    [fireFarmTileFx, getActiveHoeId, handleFarmPlotAction, showToast],
  );

  const sweepDragItemRef = useRef(sweepDragItem);
  sweepDragItemRef.current = sweepDragItem;

  const applySweepToPlot = useCallback(
    (
      plotId: string,
      drag: {
        kind: 'seed' | 'fertilizer' | 'harvest';
        seedId?: string;
      },
    ) => {
      if (sweptPlotsRef.current.has(plotId)) return;
      const snap = townStateRef.current;
      const plot = snap.farmPlots[plotId];
      if (!plot) return;
      if (drag.kind === 'seed' && drag.seedId) {
        if (plot.stage === 'tilled' && (snap.inventory[drag.seedId] ?? 0) > 0) {
          sweptPlotsRef.current.add(plotId);
          handleFarmPlotAction(plotId, 'plant', drag.seedId);
          fireFarmTileFx(plotId, 'plant');
        }
      } else if (drag.kind === 'fertilizer') {
        if (
          (plot.stage === 'tilled' || plot.stage === 'planted') &&
          !plot.fertilized &&
          (snap.inventory.item_fertilizer ?? 0) > 0
        ) {
          sweptPlotsRef.current.add(plotId);
          handleFarmPlotAction(plotId, 'fertilize');
          fireFarmTileFx(plotId, 'fertilize');
        }
      } else if (drag.kind === 'harvest') {
        if (plot.stage === 'ready') {
          sweptPlotsRef.current.add(plotId);
          handleFarmPlotAction(plotId, 'harvest');
          fireFarmTileFx(plotId, 'harvest');
        }
      }
    },
    [fireFarmTileFx, handleFarmPlotAction],
  );

  useEffect(() => {
    isFarmSweepActiveRef.current = Boolean(sweepDragItem);
    if (!sweepDragItem) return;

    const handleMove = (e: PointerEvent) => {
      setSweepDragItem((prev) =>
        prev ? { ...prev, x: e.clientX, y: e.clientY } : null,
      );
      const pid = pickFarmPlotAtClientPosRef.current?.(e.clientX, e.clientY);
      const cur = sweepDragItemRef.current;
      if (pid && cur) {
        if (!sweepArmedRef.current) {
          if (pid === activeHighlightedPlotIdRef.current) {
            sweepArmedRef.current = true;
            applySweepToPlot(pid, cur);
          }
        } else {
          applySweepToPlot(pid, cur);
        }
      }
    };

    const handleEnd = () => {
      sweptPlotsRef.current.clear();
      sweepArmedRef.current = false;
      isFarmSweepActiveRef.current = false;
      setSweepDragItem(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [Boolean(sweepDragItem), applySweepToPlot]);

  const handleStartCookSlot = useCallback(
    (recipe: KitchenRecipeDef, confirmedMutatedUids: string[] = []) => {
      const snap = townStateRef.current;
      if (snap.kitchenSlots.length >= MAX_SIMULTANEOUS_COOK_SLOTS) {
        showToast(`Bếp đã đầy (${MAX_SIMULTANEOUS_COOK_SLOTS} món)!`);
        return;
      }

      const resolveFromState = (state: TownPlayerState) => {
        const nextInv = { ...state.inventory };
        const usedMutatedUids = new Set<string>();
        const confirmedSet = new Set(confirmedMutatedUids);

        for (const ing of recipe.ingredients) {
          const normalHave = nextInv[ing.itemId] ?? 0;
          const useNormal = Math.min(normalHave, ing.qty);
          nextInv[ing.itemId] = Math.max(0, normalHave - useNormal);
          const needMutated = ing.qty - useNormal;
          if (needMutated > 0) {
            const matching = state.mutatedCropBasket.filter(
              (m) =>
                !usedMutatedUids.has(m.uid) &&
                confirmedSet.has(m.uid) &&
                getCropById(m.cropId)?.harvestItemId === ing.itemId,
            );
            if (matching.length < needMutated) {
              return null;
            }
            for (const picked of matching.slice(0, needMutated)) {
              usedMutatedUids.add(picked.uid);
            }
          }
        }
        return { nextInv, usedMutatedUids };
      };

      const preview = resolveFromState(snap);
      if (!preview) {
        showToast('Chưa đủ nguyên liệu hoặc chưa xác nhận nông sản đột biến!');
        return;
      }

      const now = Date.now();
      setTownState((prev) => {
        if (prev.kitchenSlots.length >= MAX_SIMULTANEOUS_COOK_SLOTS) return prev;
        const resolved = resolveFromState(prev);
        if (!resolved) return prev;
        return {
          ...prev,
          inventory: resolved.nextInv,
          mutatedCropBasket: prev.mutatedCropBasket.filter(
            (m) => !resolved.usedMutatedUids.has(m.uid),
          ),
          kitchenSlots: [
            ...prev.kitchenSlots,
            {
              slotIndex: prev.kitchenSlots.length,
              recipeId: recipe.id,
              startedAt: now,
              finishAt: now + recipe.cookSeconds * 1000,
            },
          ],
        };
      });
      setValleyTimeNow(now);
      playCookSizzleSound();
      if (preview.usedMutatedUids.size > 0) {
        showToast(
          `Đang nấu ${recipe.name} (đã dùng ${preview.usedMutatedUids.size} nông sản đột biến)!`,
        );
      } else {
        showToast(`Đang nấu ${recipe.name} (${recipe.cookSeconds}s)...`);
      }
    },
    [showToast],
  );

  const handleCollectCookSlot = useCallback(
    (slotIndex: number) => {
      const slot = townStateRef.current.kitchenSlots[slotIndex];
      if (!slot || Date.now() < slot.finishAt) return;
      const recipe = getKitchenRecipe(slot.recipeId);
      setTownState((prev) => {
        const target = prev.kitchenSlots[slotIndex];
        if (!target || Date.now() < target.finishAt) return prev;
        const next: TownPlayerState = {
          ...prev,
          kitchenSlots: prev.kitchenSlots.filter((_, idx) => idx !== slotIndex),
          dishInventory: {
            ...prev.dishInventory,
            [target.recipeId]: (prev.dishInventory[target.recipeId] ?? 0) + 1,
          },
        };
        return applyDailyQuestProgress(next, 'cook_dish', 1);
      });
      playCraftSound();
      showToast(`Thu xong ${recipe?.name ?? getItemDisplayName(slot.recipeId)}!`);
    },
    [showToast],
  );

  const handleHoldDish = useCallback(
    (dishId: string) => {
      const recipe = getKitchenRecipe(dishId) ?? getMushroomSoupDef(dishId);
      setKitchenModalOpen(false);
      setBackpackOpen(false);
      setPhoneOpen(false);
      setHeldShowcaseCritter({ kind: 'dish', id: dishId, carryMode: 'hand' });
      showToast(
        `Đang cầm ${recipe?.name ?? getItemDisplayName(dishId)} trên tay!`,
      );
    },
    [showToast],
  );

  const handleHoldFossil = useCallback(
    (fossilId: 'mat_fossil_shell' | 'mat_fossil_clam') => {
      if (
        heldShowcaseCritter?.kind === 'fossil' &&
        heldShowcaseCritter.id === fossilId
      ) {
        setHeldShowcaseCritter(null);
        showToast('Đã cất hóa thạch.');
        return;
      }
      setBackpackOpen(false);
      setPhoneOpen(false);
      setHeldShowcaseCritter({ kind: 'fossil', id: fossilId, carryMode: 'hand' });
      showToast(`Đang cầm ${getItemDisplayName(fossilId)} 3D trên tay!`);
    },
    [heldShowcaseCritter, showToast],
  );

  const handleEatDish = useCallback(
    (dishId: string) => {
      const cocoMeal = getRestaurantMealById(dishId);
      if (cocoMeal) {
        if (
          heldShowcaseCritter?.kind === 'dish' &&
          heldShowcaseCritter.id === dishId
        ) {
          setHeldShowcaseCritter(null);
        }
        setEnergy((e) => Math.min(100, e + cocoMeal.energyGain));
        setHappiness((h) => Math.min(100, h + cocoMeal.happinessGain));
        recordQuest('eat_food', 1);
        playCraftSound();
        showToast(
          `Thưởng thức ${cocoMeal.name} (+${cocoMeal.energyGain}% Thể lực)!`,
        );
        return;
      }

      const count = townStateRef.current.dishInventory[dishId] ?? 0;
      if (count <= 0) return;
      const recipe = getKitchenRecipe(dishId) ?? getMushroomSoupDef(dishId);
      const eGain = recipe?.energyGain ?? 18;
      const hGain = recipe?.happinessGain ?? 12;
      setTownState((prev) => {
        const cur = prev.dishInventory[dishId] ?? 0;
        if (cur <= 0) return prev;
        const next: TownPlayerState = {
          ...prev,
          dishInventory: {
            ...prev.dishInventory,
            [dishId]: cur - 1,
          },
        };
        return applyDailyQuestProgress(next, 'eat_food', 1);
      });
      if (
        heldShowcaseCritter?.kind === 'dish' &&
        heldShowcaseCritter.id === dishId &&
        count <= 1
      ) {
        setHeldShowcaseCritter(null);
      }
      setEnergy((e) => Math.min(100, e + eGain));
      setHappiness((h) => Math.min(100, h + hGain));
      playCraftSound();
      showToast(
        `Thưởng thức ${recipe?.name ?? getItemDisplayName(dishId)} thật ngon! (+${eGain}% Thể lực)`,
      );
    },
    [heldShowcaseCritter, recordQuest, showToast],
  );

  const handleCookMushroomSoup = useCallback(
    (soupId: string) => {
      const soup = getMushroomSoupDef(soupId);
      if (!soup) return;
      const have = townStateRef.current.inventory[soup.mushroomId] ?? 0;
      if (have < soup.mushroomQty) {
        showToast(`Chưa đủ nấm để nấu ${soup.name}!`);
        return;
      }
      setTownState((prev) => {
        const cur = prev.inventory[soup.mushroomId] ?? 0;
        if (cur < soup.mushroomQty) return prev;
        const next: TownPlayerState = {
          ...prev,
          inventory: {
            ...prev.inventory,
            [soup.mushroomId]: cur - soup.mushroomQty,
          },
          dishInventory: {
            ...prev.dishInventory,
            [soup.id]: (prev.dishInventory[soup.id] ?? 0) + 1,
          },
        };
        return applyDailyQuestProgress(next, 'cook_dish', 1);
      });
      playCookSizzleSound();
      showToast(`Đã nấu xong 1 ${soup.name}! (Cất trong Túi đồ → Thành phẩm)`);
    },
    [showToast],
  );

  useEffect(() => {
    if (soupCooldownRemaining <= 0) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((soupCooldownUntilRef.current - Date.now()) / 1000));
      setSoupCooldownRemaining(left);
    }, 250);
    return () => window.clearInterval(timer);
  }, [soupCooldownRemaining]);

  const handleDrinkCampfireSoup = useCallback(() => {
    const now = Date.now();
    if (now < soupCooldownUntilRef.current) {
      const left = Math.max(1, Math.ceil((soupCooldownUntilRef.current - now) / 1000));
      showToast(`Nồi súp đang sôi lại thêm chút, chờ ${left}s nhé!`);
      return;
    }
    soupCooldownUntilRef.current = now + 90000;
    setSoupCooldownRemaining(90);
    setEnergy((e) => Math.min(100, e + 15));
    setHappiness((h) => Math.min(100, h + 5));
    recordQuest('eat_food', 1);
    playCraftSound();
    setSoupPotOpen(false);
    showToast('Húp chén súp nấm nóng hổi thật sảng khoái! (+15% Thể lực, +5% Vui vẻ)');
  }, [recordQuest, showToast]);

  const handleBuyRestaurantMeal = useCallback(
    (meal: RestaurantMealDef) => {
      setTownState((prev) => ({
        ...prev,
        equippedToolId: null,
      }));
      setHoldingWateringCan(false);
      setHeldShowcaseCritter({
        kind: 'dish',
        id: meal.id,
        carryMode: 'hand',
      });
      showToast(
        `Đang cầm ${meal.name} trên tay — bấm Ăn ngay để hồi ${meal.energyGain}% Thể lực!`,
      );
    },
    [showToast],
  );

  const handleSleepInBed = useCallback(() => {
    if (energy > 0) {
      showToast('Chỉ có thể ngủ trên giường khi Năng lượng đã về 0%!');
      return;
    }
    setHomeSleepOpen(false);
    setSleepingCurtain(true);
    window.setTimeout(() => {
      setEnergy(100);
      setHappiness((h) => Math.min(100, h + 8));
      playCraftSound();
      setSleepingCurtain(false);
      showToast('Ngủ ngon trên giường! Năng lượng đã hồi đầy 100%!');
    }, 1000);
  }, [energy, showToast]);

  const handleBuySeedPack = useCallback(
    (crop: CropDef) => {
      const barter = crop.seedBarter;
      if (barter) {
        if ((townStateRef.current.inventory[barter.itemId] ?? 0) < barter.qty) {
          showToast(`Cần ${barter.qty} ${getItemDisplayName(barter.itemId)}!`);
          return;
        }
        setTownState((prev) => {
          const have = prev.inventory[barter.itemId] ?? 0;
          if (have < barter.qty) return prev;
          return {
            ...prev,
            inventory: {
              ...prev.inventory,
              [barter.itemId]: have - barter.qty,
              [crop.seedId]: (prev.inventory[crop.seedId] ?? 0) + 3,
            },
          };
        });
        setSelectedSeedId(crop.seedId);
        playCraftSound();
        showToast(`+3 ${crop.seedName} (-${barter.qty} ${getItemDisplayName(barter.itemId)})!`);
        return;
      }

      const cost = crop.seedCostXu ?? 1;
      if (townStateRef.current.xuMay < cost) {
        showToast('Không đủ Xu Mây!');
        return;
      }
      setTownState((prev) => {
        if (prev.xuMay < cost) return prev;
        return {
          ...prev,
          xuMay: prev.xuMay - cost,
          inventory: {
            ...prev.inventory,
            [crop.seedId]: (prev.inventory[crop.seedId] ?? 0) + 3,
          },
        };
      });
      setSelectedSeedId(crop.seedId);
      playCraftSound();
      showToast(`+3 ${crop.seedName} (-${cost} Xu Mây)!`);
    },
    [showToast],
  );

  const handleBuyValleySupply = useCallback(
    (supply: ValleySupplyDef) => {
      if (townStateRef.current.xuMay < supply.costXu) {
        showToast('Không đủ Xu Mây!');
        return;
      }
      setTownState((prev) => {
        if (prev.xuMay < supply.costXu) return prev;
        return {
          ...prev,
          xuMay: prev.xuMay - supply.costXu,
          inventory: {
            ...prev.inventory,
            [supply.id]: (prev.inventory[supply.id] ?? 0) + supply.packQty,
          },
        };
      });
      playCraftSound();
      showToast(`+${supply.packQty} ${supply.name} (-${supply.costXu} Xu Mây)!`);
    },
    [showToast],
  );

  const handleSellMutatedCrop = useCallback(
    (uid: string) => {
      const target = townStateRef.current.mutatedCropBasket.find(
        (m) => m.uid === uid,
      );
      if (!target) return;
      setTownState((prev) => {
        const entry = prev.mutatedCropBasket.find((m) => m.uid === uid);
        if (!entry) return prev;
        const next: TownPlayerState = {
          ...prev,
          xuMay: prev.xuMay + entry.xuValue,
          mutatedCropBasket: prev.mutatedCropBasket.filter((m) => m.uid !== uid),
        };
        return applyDailyQuestProgress(next, 'earn_xu', entry.xuValue);
      });
      playCraftSound();
      showToast(
        `Đã bán ${target.name} đột biến (+${target.xuValue} Xu Mây)!`,
      );
    },
    [showToast],
  );

  const handleSellAllMutatedCrops = useCallback(() => {
    const list = townStateRef.current.mutatedCropBasket;
    if (list.length === 0) return;
    const totalXu = list.reduce((sum, entry) => sum + entry.xuValue, 0);
    setTownState((prev) => {
      if (prev.mutatedCropBasket.length === 0) return prev;
      const sumXu = prev.mutatedCropBasket.reduce((sum, e) => sum + e.xuValue, 0);
      const next: TownPlayerState = {
        ...prev,
        xuMay: prev.xuMay + sumXu,
        mutatedCropBasket: [],
      };
      return applyDailyQuestProgress(next, 'earn_xu', sumXu);
    });
    playCraftSound();
    showToast(`Đã bán ${list.length} nông sản đột biến (+${totalXu} Xu Mây)!`);
  }, [showToast]);

  const handleStartFeedMillSlot = useCallback(
    (recipe: FeedMillRecipeDef) => {
      const snap = townStateRef.current;
      if (snap.feedMillSlots.length >= MAX_FEED_MILL_SLOTS) {
        showToast(`Máy thức ăn đã đầy (${MAX_FEED_MILL_SLOTS} ô)!`);
        return;
      }
      const needQty = recipe.cropQty;
      if ((snap.inventory[recipe.cropItemId] ?? 0) < needQty) {
        showToast(`Cần ${needQty} ${getItemDisplayName(recipe.cropItemId)} để xay thức ăn!`);
        return;
      }
      const now = Date.now();
      setTownState((prev) => {
        if (prev.feedMillSlots.length >= MAX_FEED_MILL_SLOTS) return prev;
        const have = prev.inventory[recipe.cropItemId] ?? 0;
        if (have < needQty) return prev;
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            [recipe.cropItemId]: have - needQty,
          },
          feedMillSlots: [
            ...prev.feedMillSlots,
            {
              slotIndex: prev.feedMillSlots.length,
              recipeId: recipe.id,
              startedAt: now,
              finishAt: now + recipe.processSeconds * 1000,
            },
          ],
        };
      });
      setValleyTimeNow(now);
      playCraftSound();
      showToast(`Đang xay ${recipe.name} (${recipe.processSeconds}s)...`);
    },
    [showToast],
  );

  const handleCollectFeedMillSlot = useCallback(
    (slotIndex: number) => {
      const slot = townStateRef.current.feedMillSlots[slotIndex];
      if (!slot || Date.now() < slot.finishAt) return;
      const recipe = getFeedMillRecipe(slot.recipeId);
      const qty = recipe?.yieldQty ?? FEED_MILL_RECIPES[0].yieldQty;
      setTownState((prev) => {
        const target = prev.feedMillSlots[slotIndex];
        if (!target || Date.now() < target.finishAt) return prev;
        const rec = getFeedMillRecipe(target.recipeId);
        const addQty = rec?.yieldQty ?? FEED_MILL_RECIPES[0].yieldQty;
        const next: TownPlayerState = {
          ...prev,
          feedMillSlots: prev.feedMillSlots.filter((_, idx) => idx !== slotIndex),
          inventory: {
            ...prev.inventory,
            item_animal_feed: (prev.inventory.item_animal_feed ?? 0) + addQty,
          },
        };
        return applyDailyQuestProgress(next, 'craft_or_process', 1);
      });
      playLivestockCollectSound();
      showToast(`+${qty} Thức ăn chăn nuôi!`);
    },
    [showToast],
  );

  const handleFeedAnimalGroup = useCallback(
    (group: AnimalGroupKey, feedItemId = 'item_animal_feed') => {
      if ((townStateRef.current.inventory[feedItemId] ?? 0) <= 0) {
        showToast('Hết Thức ăn chăn nuôi rồi!');
        return;
      }
      setTownState((prev) => {
        const have = prev.inventory[feedItemId] ?? 0;
        if (have <= 0) return prev;
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            [feedItemId]: have - 1,
          },
          animalCare: {
            ...prev.animalCare,
            [group]: {
              ...(prev.animalCare?.[group] ?? { fed: true, sick: false }),
              fed: true,
            },
          },
        };
      });
      playLivestockCollectSound();
      const label = group === 'cow' ? 'Bò sữa' : group === 'coop' ? 'Đàn gà' : 'Cừu bông';
      showToast(`${label} đã ăn no và chạy khỏe khoắn!`);
    },
    [showToast],
  );

  const handleCureAnimalGroup = useCallback(
    (group: AnimalGroupKey) => {
      if ((townStateRef.current.inventory.item_animal_med ?? 0) <= 0) {
        showToast('Hết Thuốc thú y rồi! Ghé Bác Tom để mua.');
        return;
      }
      setTownState((prev) => {
        const have = prev.inventory.item_animal_med ?? 0;
        if (have <= 0) return prev;
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            item_animal_med: have - 1,
          },
          animalCare: {
            ...prev.animalCare,
            [group]: {
              ...(prev.animalCare?.[group] ?? { fed: true, sick: false }),
              sick: false,
            },
          },
        };
      });
      playCraftSound();
      const label = group === 'cow' ? 'Bò sữa' : group === 'coop' ? 'Đàn gà' : 'Cừu bông';
      showToast(`${label} đã khỏi bệnh hoàn toàn!`);
    },
    [showToast],
  );

  const handleCollectMilk = useCallback(() => {
    const care = townStateRef.current.animalCare?.cow ?? { fed: true, sick: false };
    if (care.sick) {
      showToast('Bò sữa đang bị ốm! Hãy chữa bằng Thuốc thú y.');
      setActiveAnimalModal('cow');
      return;
    }
    const now = Date.now();
    if (now < townStateRef.current.cowMilkReadyAt) {
      setActiveAnimalModal('cow');
      return;
    }
    const fellSick =
      Math.random() < (care.fed ? ANIMAL_SICK_CHANCE * 0.5 : ANIMAL_SICK_CHANCE * 1.5);
    setTownState((prev) => {
      const next: TownPlayerState = {
        ...prev,
        inventory: {
          ...prev.inventory,
          ing_milk: (prev.inventory.ing_milk ?? 0) + 1,
        },
        cowMilkReadyAt: now + COW_MILK_COOLDOWN_MS,
        animalCare: {
          ...prev.animalCare,
          cow: {
            fed: false,
            sick: fellSick,
          },
        },
      };
      return applyDailyQuestProgress(next, 'collect_livestock', 1);
    });
    setValleyTimeNow(now);
    playLivestockCollectSound();
    showToast(
      fellSick
        ? '+1 Sữa Tươi! Ôi, Bò hơi mệt cần Thuốc thú y & Thức ăn.'
        : '+1 Sữa Tươi Đảo Mây! (Bò hơi đói cần cho ăn)',
    );
  }, [showToast]);

  const handleCollectEggs = useCallback(() => {
    const care = townStateRef.current.animalCare?.coop ?? { fed: true, sick: false };
    const eggs = townStateRef.current.coopEggCount;
    if (eggs <= 0) {
      if (care.sick) {
        showToast('Đàn gà đang bị ốm! Hãy chữa bằng Thuốc thú y.');
      }
      setActiveAnimalModal('coop');
      return;
    }
    const now = Date.now();
    const fellSick =
      !care.sick &&
      Math.random() < (care.fed ? ANIMAL_SICK_CHANCE * 0.5 : ANIMAL_SICK_CHANCE * 1.5);
    setTownState((prev) => {
      if (prev.coopEggCount <= 0) return prev;
      const collected = prev.coopEggCount;
      const next: TownPlayerState = {
        ...prev,
        inventory: {
          ...prev.inventory,
          ing_egg: (prev.inventory.ing_egg ?? 0) + collected,
        },
        coopEggCount: 0,
        coopEggReadyAt: now + COOP_EGG_COOLDOWN_MS,
        animalCare: {
          ...prev.animalCare,
          coop: {
            fed: false,
            sick: prev.animalCare?.coop?.sick || fellSick,
          },
        },
      };
      return applyDailyQuestProgress(next, 'collect_livestock', collected);
    });
    setValleyTimeNow(now);
    playLivestockCollectSound();
    showToast(
      fellSick
        ? `+${eggs} Trứng Gà! Đàn gà có dấu hiệu mệt cần Thuốc thú y.`
        : `+${eggs} Trứng Gà Tươi!`,
    );
  }, [showToast]);

  const handleShearSheep = useCallback(() => {
    const care = townStateRef.current.animalCare?.sheep ?? { fed: true, sick: false };
    if (care.sick) {
      showToast('Cừu bông đang bị ốm! Hãy chữa bằng Thuốc thú y.');
      setActiveAnimalModal('sheep');
      return;
    }
    const now = Date.now();
    if (now < townStateRef.current.sheepWoolReadyAt) {
      setActiveAnimalModal('sheep');
      return;
    }
    const fellSick =
      Math.random() < (care.fed ? ANIMAL_SICK_CHANCE * 0.5 : ANIMAL_SICK_CHANCE * 1.5);
    setTownState((prev) => {
      const next: TownPlayerState = {
        ...prev,
        inventory: {
          ...prev.inventory,
          ing_wool: (prev.inventory.ing_wool ?? 0) + 1,
        },
        sheepWoolReadyAt: now + SHEEP_WOOL_COOLDOWN_MS,
        animalCare: {
          ...prev.animalCare,
          sheep: {
            fed: false,
            sick: fellSick,
          },
        },
      };
      return applyDailyQuestProgress(next, 'collect_livestock', 1);
    });
    setValleyTimeNow(now);
    playLivestockCollectSound();
    showToast(
      fellSick
        ? '+1 Lông Cừu! Cừu bị cảm nhẹ cần Thuốc thú y.'
        : '+1 Lông Cừu Bông! (Cừu hơi đói cần cho ăn)',
    );
  }, [showToast]);

  const handleCollectHoney = useCallback(() => {
    const jars = townStateRef.current.hiveStoredHoney;
    if (jars <= 0) {
      setActiveAnimalModal('hive');
      return;
    }
    setTownState((prev) => {
      if (prev.hiveStoredHoney <= 0) return prev;
      const collected = prev.hiveStoredHoney;
      const next: TownPlayerState = {
        ...prev,
        inventory: {
          ...prev.inventory,
          ing_honey: (prev.inventory.ing_honey ?? 0) + collected,
        },
        hiveStoredHoney: 0,
      };
      return applyDailyQuestProgress(next, 'collect_livestock', collected);
    });
    playLivestockCollectSound();
    showToast(`+${jars} Mật Ong Rừng Hoa!`);
  }, [showToast]);

  const handleBuyNectarBush = useCallback(() => {
    const nectarCost =
      VALLEY_SUPPLY_CATALOG.find((s) => s.id === 'item_nectar_bush')?.costXu ??
      18;
    if (townStateRef.current.xuMay < nectarCost) {
      showToast(`Không đủ ${nectarCost} Xu Mây!`);
      return;
    }
    setTownState((prev) => {
      if (prev.xuMay < nectarCost) return prev;
      return {
        ...prev,
        xuMay: prev.xuMay - nectarCost,
        inventory: {
          ...prev.inventory,
          item_nectar_bush: (prev.inventory.item_nectar_bush ?? 0) + 1,
        },
      };
    });
    playCraftSound();
    showToast(`+1 Bụi Hoa Mật (-${nectarCost} Xu Mây)!`);
  }, [showToast]);

  const handleStartPlaceBush = useCallback(() => {
    if ((townStateRef.current.inventory.item_nectar_bush ?? 0) <= 0) {
      showToast('Bạn chưa có Bụi Hoa Mật trong túi!');
      return;
    }
    setFarmTrayMode(null);
    setPlacingNectarBush(true);
    showToast('Chạm vùng cỏ xanh trong vòng tròn vàng quanh Cây Tổ Ong để đặt bụi hoa!');
  }, [showToast]);

  const handlePlaceNectarBush = useCallback(
    (x: number, z: number) => {
      const count = townStateRef.current.inventory.item_nectar_bush ?? 0;
      if (count <= 0) {
        setPlacingNectarBush(false);
        showToast('Đã dùng hết Bụi Hoa Mật!');
        return;
      }
      const newBush: NectarBushEntry = {
        id: `bush_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        x,
        z,
        nectarLeft: NECTAR_BUSH_MAX_DROPS,
        plantedAt: Date.now(),
      };
      setTownState((prev) => {
        const have = prev.inventory.item_nectar_bush ?? 0;
        if (have <= 0) return prev;
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            item_nectar_bush: have - 1,
          },
          nectarBushes: [...prev.nectarBushes, newBush],
        };
      });
      playCraftSound();
      if (count <= 1) {
        setPlacingNectarBush(false);
        showToast('Đã trồng Bụi Hoa Mật! Ong đang bay tới hút mật.');
      } else {
        showToast(`Đã trồng Bụi Hoa Mật (còn x${count - 1})!`);
      }
    },
    [showToast],
  );

  const handleStartArtisanSlot = useCallback(
    (recipe: ArtisanRecipeDef, confirmedMutatedUids: string[] = []) => {
      const snap = townStateRef.current;
      if (snap.artisanSlots.length >= MAX_ARTISAN_SLOTS) {
        showToast(`Xưởng đã đầy (${MAX_ARTISAN_SLOTS} máy)!`);
        return;
      }

      const resolveFromState = (state: TownPlayerState) => {
        const nextInv = { ...state.inventory };
        const usedMutatedUids = new Set<string>();
        const confirmedSet = new Set(confirmedMutatedUids);

        for (const ing of recipe.ingredients) {
          if (ing.anyFlower) {
            let need = ing.qty;
            for (const fid of FLOWER_ITEM_IDS) {
              const have = nextInv[fid] ?? 0;
              if (have > 0 && need > 0) {
                const take = Math.min(have, need);
                nextInv[fid] = have - take;
                need -= take;
              }
            }
            if (need > 0) {
              const matching = state.mutatedCropBasket.filter((m) => {
                if (usedMutatedUids.has(m.uid) || !confirmedSet.has(m.uid)) {
                  return false;
                }
                const def = getCropById(m.cropId);
                return Boolean(def && FLOWER_ITEM_IDS.includes(def.harvestItemId));
              });
              if (matching.length < need) return null;
              for (const picked of matching.slice(0, need)) {
                usedMutatedUids.add(picked.uid);
              }
            }
          } else {
            const normalHave = nextInv[ing.itemId] ?? 0;
            const useNormal = Math.min(normalHave, ing.qty);
            nextInv[ing.itemId] = Math.max(0, normalHave - useNormal);
            const needMutated = ing.qty - useNormal;
            if (needMutated > 0) {
              const matching = state.mutatedCropBasket.filter(
                (m) =>
                  !usedMutatedUids.has(m.uid) &&
                  confirmedSet.has(m.uid) &&
                  getCropById(m.cropId)?.harvestItemId === ing.itemId,
              );
              if (matching.length < needMutated) return null;
              for (const picked of matching.slice(0, needMutated)) {
                usedMutatedUids.add(picked.uid);
              }
            }
          }
        }
        return { nextInv, usedMutatedUids };
      };

      const preview = resolveFromState(snap);
      if (!preview) {
        showToast('Chưa đủ nguyên liệu hoặc chưa xác nhận nông sản đột biến!');
        return;
      }

      const now = Date.now();
      setTownState((prev) => {
        if (prev.artisanSlots.length >= MAX_ARTISAN_SLOTS) return prev;
        const resolved = resolveFromState(prev);
        if (!resolved) return prev;
        return {
          ...prev,
          inventory: resolved.nextInv,
          mutatedCropBasket: prev.mutatedCropBasket.filter(
            (m) => !resolved.usedMutatedUids.has(m.uid),
          ),
          artisanSlots: [
            ...prev.artisanSlots,
            {
              slotIndex: prev.artisanSlots.length,
              recipeId: recipe.id,
              startedAt: now,
              finishAt: now + recipe.processSeconds * 1000,
            },
          ],
        };
      });
      setValleyTimeNow(now);
      playCraftSound();
      if (preview.usedMutatedUids.size > 0) {
        showToast(
          `Đang chế biến ${recipe.name} (đã dùng ${preview.usedMutatedUids.size} nông sản đột biến)!`,
        );
      } else {
        showToast(`Đang chế biến ${recipe.name} (${recipe.processSeconds}s)...`);
      }
    },
    [showToast],
  );

  const handleCollectArtisanSlot = useCallback(
    (slotIndex: number) => {
      const slot = townStateRef.current.artisanSlots[slotIndex];
      if (!slot || Date.now() < slot.finishAt) return;
      const recipe = getArtisanRecipe(slot.recipeId);
      setTownState((prev) => {
        const target = prev.artisanSlots[slotIndex];
        if (!target || Date.now() < target.finishAt) return prev;
        const next: TownPlayerState = {
          ...prev,
          artisanSlots: prev.artisanSlots.filter((_, idx) => idx !== slotIndex),
          inventory: {
            ...prev.inventory,
            [target.recipeId]: (prev.inventory[target.recipeId] ?? 0) + 1,
          },
        };
        return applyDailyQuestProgress(next, 'craft_or_process', 1);
      });
      playLivestockCollectSound();
      showToast(`+1 ${recipe?.name ?? getItemDisplayName(slot.recipeId)}!`);
    },
    [showToast],
  );

  const handleEatFruit = useCallback(
    (itemId: string) => {
      if (
        itemId !== 'ing_apple' &&
        itemId !== 'ing_berry' &&
        itemId !== 'ing_coconut'
      )
        return;
      const count = townStateRef.current.inventory[itemId] ?? 0;
      if (count <= 0) return;
      setTownState((prev) => {
        const cur = prev.inventory[itemId] ?? 0;
        if (cur <= 0) return prev;
        const next: TownPlayerState = {
          ...prev,
          inventory: {
            ...prev.inventory,
            [itemId]: cur - 1,
          },
        };
        return applyDailyQuestProgress(next, 'eat_food', 1);
      });
      setEnergy((e) => Math.min(100, e + 5));
      setHappiness((h) => Math.min(100, h + 2));
      playCraftSound();
      showToast(`Ăn ${getItemDisplayName(itemId)} tươi mát (+5% Thể lực, +2% Vui vẻ)`);
    },
    [showToast],
  );

  const handleEnterHouse = useCallback(() => {
    setPetMenuTarget(null);
    setHomeSleepOpen(false);
    setKitchenModalOpen(false);
    setFarmerModalOpen(false);
    setArtisanModalOpen(false);
    setFeedMillModalOpen(false);
    setActiveAnimalModal(null);
    setFarmTrayMode(null);
    setPlacingNectarBush(false);
    setTerraformMode(false);
    setBridgePickerOpen(false);
    setHoldingWateringCan(false);
    setSweepDragItem(null);
    setBackpackOpen(false);
    setPhoneOpen(false);
    setEditFurnitureMode(false);
    setSelectedFurnitureId(null);
    setFurnitureModalOpen(false);
    setActiveDisplayFurnitureId(null);
    setHouseToolsOpen(false);
    setNearbyHouseLamp(null);
    setHousePose(null);
    returnToFurnitureModalRef.current = false;
    setInHouse(true);
    soundFX.enterDoor();
  }, []);

  const handleExitHouse = useCallback(() => {
    setInHouse(false);
    setEditFurnitureMode(false);
    setSelectedFurnitureId(null);
    setFurnitureModalOpen(false);
    setActiveDisplayFurnitureId(null);
    setHouseToolsOpen(false);
    setNearbyHouseLamp(null);
    setHousePose(null);
    returnToFurnitureModalRef.current = false;
    soundFX.enterDoor();
  }, []);

  const handleToggleHouseLights = useCallback(() => {
    soundFX.tap();
    setTownState((prev) => ({
      ...prev,
      houseLightsOn: !prev.houseLightsOn,
    }));
  }, []);

  const handleHouseEnvChange = useCallback(
    (next: {
      houseLightsOn: boolean;
      openDoors: Record<string, boolean>;
      lampStates: Record<string, boolean>;
    }) => {
      setTownState((prev) => ({
        ...prev,
        houseLightsOn: next.houseLightsOn,
        openDoors: next.openDoors,
        lampStates: next.lampStates,
      }));
    },
    [],
  );

  const handlePlaceFurniture = useCallback(
    (catalogId: string) => {
      const cat = FURNITURE_BY_ID[catalogId];
      if (!cat) return;
      if ((townStateRef.current.furnitureInventory[catalogId] ?? 0) <= 0) {
        showToast('Trong tủ nội thất đã hết món này.');
        return;
      }

      const instanceId = `furn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let placeX = homeSpotRef.current.x;
      let placeZ = homeSpotRef.current.z;
      let placeRotY = 0;

      if (cat.wallMount) {
        const px = homeSpotRef.current.x;
        const pz = homeSpotRef.current.z;
        if (pz < -0.5) {
          placeX = px < -4.75 ? -7.2 : px >= 4.0 ? 7.2 : -1.2;
          placeZ = -9.32;
          placeRotY = 0;
        } else if (px >= 4.0) {
          placeX = 10.33;
          placeZ = 3.4;
          placeRotY = -Math.PI / 2;
        } else {
          placeX = px < -4.75 ? -11.3 : 2.3;
          placeZ = -0.35;
          placeRotY = 0;
        }
      } else if (cat.paintSpec) {
        const clamped = clampDropIntoHouse(placeX, placeZ);
        placeX = clamped.x;
        placeZ = clamped.z;
      } else {
        const clamped = clampDropIntoHouse(placeX + 0.9, placeZ - 0.6);
        placeX = clamped.x;
        placeZ = clamped.z;
      }

      const placeY = computeStackedY(
        placeX,
        placeZ,
        catalogId,
        townStateRef.current.placedFurniture,
      );

      const newItem: PlacedFurniture = {
        instanceId,
        catalogId,
        x: placeX,
        z: placeZ,
        rotY: placeRotY,
        y: placeY > 0.005 ? placeY : undefined,
      };

      setTownState((prev) => {
        const cur = prev.furnitureInventory[catalogId] ?? 0;
        if (cur <= 0) return prev;
        const nextInv = { ...prev.furnitureInventory, [catalogId]: cur - 1 };
        if (nextInv[catalogId] <= 0) delete nextInv[catalogId];
        return {
          ...prev,
          furnitureInventory: nextInv,
          placedFurniture: [...prev.placedFurniture, newItem],
        };
      });

      playCraftSound();
      returnToFurnitureModalRef.current = true;
      setHouseStandSignal((n) => n + 1);
      setFurnitureModalOpen(false);
      setHouseToolsOpen(false);
      setEditFurnitureMode(true);
      setSelectedFurnitureId(instanceId);
      showToast(`Đã đặt ${cat.name}! Chạm sàn hoặc tường để di chuyển.`);
    },
    [showToast],
  );

  const handleMoveFurniture = useCallback(
    (instanceId: string, x: number, z: number, rotY?: number, y?: number) => {
      setTownState((prev) => {
        const target = prev.placedFurniture.find((p) => p.instanceId === instanceId);
        if (!target) return prev;
        const cat = FURNITURE_BY_ID[target.catalogId];
        if (!cat) return prev;

        let nx = x;
        let nz = z;
        if (!cat.wallMount) {
          const clamped = clampDropIntoHouse(x, z);
          nx = clamped.x;
          nz = clamped.z;
        }

        const dx = nx - target.x;
        const dz = nz - target.z;
        const nextY =
          y !== undefined
            ? y
            : computeStackedY(nx, nz, target.catalogId, prev.placedFurniture, instanceId);

        const nextPlaced = prev.placedFurniture.map((p) => {
          if (p.instanceId === instanceId) {
            return {
              ...p,
              x: nx,
              z: nz,
              rotY: rotY !== undefined ? rotY : p.rotY,
              y: nextY !== 0 ? nextY : undefined,
            };
          }
          if (
            !cat.wallMount &&
            cat.surfaceHeight &&
            (p.y ?? 0) > 0.01 &&
            isPointOnFurnitureSurface(p.x, p.z, target, cat)
          ) {
            const pCat = FURNITURE_BY_ID[p.catalogId];
            if (pCat && !pCat.wallMount) {
              return { ...p, x: p.x + dx, z: p.z + dz };
            }
          }
          return p;
        });

        return {
          ...prev,
          placedFurniture: nextPlaced,
        };
      });
    },
    [],
  );

  const handleRotateFurniture = useCallback((instanceId: string) => {
    soundFX.tap();
    setTownState((prev) => ({
      ...prev,
      placedFurniture: prev.placedFurniture.map((p) => {
        if (p.instanceId !== instanceId) return p;
        const cat = FURNITURE_BY_ID[p.catalogId];
        const step = cat?.wallMount ? Math.PI / 2 : Math.PI / 4;
        return { ...p, rotY: (p.rotY + step) % (Math.PI * 2) };
      }),
    }));
  }, []);

  const handleStowFurniture = useCallback(
    (instanceId: string) => {
      const target = townStateRef.current.placedFurniture.find(
        (p) => p.instanceId === instanceId,
      );
      if (!target) return;
      const cat = FURNITURE_BY_ID[target.catalogId];
      soundFX.tap();

      setTownState((prev) => {
        const hit = prev.placedFurniture.find((p) => p.instanceId === instanceId);
        if (!hit) return prev;
        const remaining = prev.placedFurniture.filter((p) => p.instanceId !== instanceId);
        const recomputed = remaining.map((p) => {
          const pCat = FURNITURE_BY_ID[p.catalogId];
          if (!pCat || pCat.wallMount) return p;
          const sy = computeStackedY(p.x, p.z, p.catalogId, remaining, p.instanceId);
          return { ...p, y: sy > 0.005 ? sy : undefined };
        });
        return {
          ...prev,
          furnitureInventory: {
            ...prev.furnitureInventory,
            [hit.catalogId]: (prev.furnitureInventory[hit.catalogId] ?? 0) + 1,
          },
          placedFurniture: recomputed,
        };
      });

      setSelectedFurnitureId((cur) => (cur === instanceId ? null : cur));
      setActiveDisplayFurnitureId((cur) => (cur === instanceId ? null : cur));
      if (cat) showToast(`Đã cất ${cat.name} vào tủ nội thất.`);
    },
    [showToast],
  );

  const handleToggleEditFurniture = useCallback(() => {
    soundFX.tap();
    setEditFurnitureMode((prev) => {
      if (prev) {
        setSelectedFurnitureId(null);
        if (returnToFurnitureModalRef.current) {
          returnToFurnitureModalRef.current = false;
          setFurnitureModalOpen(true);
        }
        return false;
      }
      returnToFurnitureModalRef.current = false;
      setHouseStandSignal((n) => n + 1);
      setFurnitureModalOpen(false);
      setActiveDisplayFurnitureId(null);
      return true;
    });
  }, []);

  const handleUpdateFurnitureDisplayItems = useCallback(
    (instanceId: string, items: FurnitureDisplayItem[]) => {
      setTownState((prev) => ({
        ...prev,
        placedFurniture: prev.placedFurniture.map((p) =>
          p.instanceId === instanceId ? { ...p, displayItems: items } : p,
        ),
      }));
    },
    [],
  );

  const handleOpenWardrobe = useCallback(() => {
    setPetMenuTarget(null);
    setBackpackOpen(false);
    setFurnitureModalOpen(false);
    setActiveDisplayFurnitureId(null);
    setRequestedPhoneScreen((prev) => ({
      screen: 'wardrobe',
      seq: (prev?.seq ?? 0) + 1,
    }));
    setPhoneOpen(true);
  }, []);

  const handleOpenFurnitureDisplay = useCallback((fid: string) => {
    setEditFurnitureMode(false);
    setSelectedFurnitureId(null);
    setFurnitureModalOpen(false);
    setActiveDisplayFurnitureId(fid);
  }, []);

  const handleHouseInteractBoost = useCallback(
    (deltaEnergy: number, deltaHappiness: number, msg?: string) => {
      if (deltaEnergy !== 0) {
        setEnergy((e) => Math.max(0, Math.min(100, e + deltaEnergy)));
      }
      if (deltaHappiness !== 0) {
        setHappiness((h) => Math.max(0, Math.min(100, h + deltaHappiness)));
      }
      if (msg) showToast(msg);
    },
    [showToast],
  );

  const selectedPlacedFurniture = useMemo(
    () =>
      selectedFurnitureId
        ? townState.placedFurniture.find((p) => p.instanceId === selectedFurnitureId) ?? null
        : null,
    [townState.placedFurniture, selectedFurnitureId],
  );

  const activeDisplayFurniture = useMemo(
    () =>
      activeDisplayFurnitureId
        ? townState.placedFurniture.find((p) => p.instanceId === activeDisplayFurnitureId) ??
          null
        : null,
    [townState.placedFurniture, activeDisplayFurnitureId],
  );

  const equippedToolId = townState.equippedToolId;
  const equippedStack = equippedToolId ? townState.toolStacks[equippedToolId] : undefined;
  const equippedDef =
    equippedToolId && equippedStack && equippedStack.count > 0
      ? getToolDef(equippedToolId)
      : null;

  const handleApplyTerraformTile = useCallback(
    (gx: number, gz: number, brush: TerraformBrushTool) => {
      const key = encodeTerraformKey(gx, gz);
      soundFX.tap();
      setTownState((prev) => {
        const curTiles = prev.valleyTerraformTiles ?? {};
        if (brush === 'erase') {
          if (!curTiles[key]) return prev;
          const nextTiles = { ...curTiles };
          delete nextTiles[key];
          return { ...prev, valleyTerraformTiles: nextTiles };
        }
        if (curTiles[key] === brush) return prev;
        return {
          ...prev,
          valleyTerraformTiles: {
            ...curTiles,
            [key]: brush,
          },
        };
      });
    },
    [],
  );

  const handleSelectBridgeStyle = useCallback(
    (style: BridgeStyleId) => {
      playCraftSound();
      setTownState((prev) => ({
        ...prev,
        valleyBridgeStyle: style,
      }));
      const spec = getBridgeStyleSpec(style);
      showToast(`Đã đổi mẫu cầu thành ${spec.name}!`);
    },
    [showToast],
  );

  const handleTalkVillager = useCallback((villagerId: string): string => {
    const spec = getVillagerById(villagerId);
    if (!spec) return '';
    const today = getLocalDateKey();
    const prevEntry =
      townStateRef.current.villagerFriendships?.[villagerId] ??
      getDefaultVillagerFriendship();
    const firstTalkToday = prevEntry.lastTalkDate !== today;
    const line = pickVillagerDialogue(
      spec,
      prevEntry,
      Date.now() + prevEntry.points,
    );
    setVillagerWaveSignal((prev) => ({
      id: villagerId,
      seq: (prev?.seq ?? 0) + 1,
    }));
    soundFX.tap();
    if (firstTalkToday) {
      setTownState((prev) => {
        const cur =
          prev.villagerFriendships?.[villagerId] ??
          getDefaultVillagerFriendship();
        if (cur.lastTalkDate === today) return prev;
        return {
          ...prev,
          xuMay: prev.xuMay + 4,
          villagerFriendships: {
            ...prev.villagerFriendships,
            [villagerId]: {
              ...cur,
              points: Math.min(100, cur.points + 10),
              lastTalkDate: today,
            },
          },
        };
      });
      setHappiness((h) => Math.min(100, h + 2));
    }
    return line;
  }, []);

  const handleGiveVillagerGift = useCallback(
    (
      villagerId: string,
      itemId: string,
      source: 'inventory' | 'dish',
    ): { ok: boolean; reaction: string; loved: boolean; xuBonus: number } => {
      const spec = getVillagerById(villagerId);
      if (!spec) {
        return { ok: false, reaction: '', loved: false, xuBonus: 0 };
      }
      const today = getLocalDateKey();
      const curState = townStateRef.current;
      const curEntry =
        curState.villagerFriendships?.[villagerId] ??
        getDefaultVillagerFriendship();
      if (curEntry.lastGiftDate === today) {
        return {
          ok: false,
          reaction: 'Hôm nay đã tặng quà rồi nhé!',
          loved: false,
          xuBonus: 0,
        };
      }
      const available =
        source === 'dish'
          ? curState.dishInventory[itemId] ?? 0
          : curState.inventory[itemId] ?? 0;
      if (available <= 0) {
        return {
          ok: false,
          reaction: 'Trong túi không còn món này!',
          loved: false,
          xuBonus: 0,
        };
      }
      const evalRes = evaluateVillagerGift(spec, itemId);
      setTownState((prev) => {
        const bag = source === 'dish' ? prev.dishInventory : prev.inventory;
        const count = bag[itemId] ?? 0;
        if (count <= 0) return prev;
        const entry =
          prev.villagerFriendships?.[villagerId] ??
          getDefaultVillagerFriendship();
        return {
          ...prev,
          xuMay: prev.xuMay + evalRes.xuBonus,
          inventory:
            source === 'inventory'
              ? { ...prev.inventory, [itemId]: count - 1 }
              : prev.inventory,
          dishInventory:
            source === 'dish'
              ? { ...prev.dishInventory, [itemId]: count - 1 }
              : prev.dishInventory,
          villagerFriendships: {
            ...prev.villagerFriendships,
            [villagerId]: {
              ...entry,
              points: Math.min(100, entry.points + evalRes.pointsGain),
              lastGiftDate: today,
              giftsGivenCount: entry.giftsGivenCount + 1,
            },
          },
        };
      });
      setVillagerWaveSignal((prev) => ({
        id: villagerId,
        seq: (prev?.seq ?? 0) + 1,
      }));
      setHappiness((h) => Math.min(100, h + (evalRes.loved ? 5 : 3)));
      playCraftSound();
      return {
        ok: true,
        reaction: evalRes.reaction,
        loved: evalRes.loved,
        xuBonus: evalRes.xuBonus,
      };
    },
    [],
  );

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#CBEBFB]">
      {/* Full-Viewport 3D Sky Island / Valley Farm Stage */}
      <CharacterViewport
        worldMap={worldMap}
        species={species}
        outfit={currentOutfit}
        action={action}
        cameraPreset={cameraPreset}
        moveInputRef={moveInputRef}
        resetPoseSignal={resetPoseSignal}
        jumpSignal={jumpSignal}
        balloonLabelRef={balloonLabelRef}
        cloudBoatLabelRef={cloudBoatLabelRef}
        jacobLabelRef={jacobLabelRef}
        monkiLabelRef={monkiLabelRef}
        questBoardLabelRef={questBoardLabelRef}
        caveSignLabelRef={caveSignLabelRef}
        soupPotLabelRef={soupPotLabelRef}
        fossilCenterLabelRef={fossilCenterLabelRef}
        cloudGalleryLabelRef={cloudGalleryLabelRef}
        ferrisWheelLabelRef={ferrisWheelLabelRef}
        elevatorLabelRef={elevatorLabelRef}
        townNpcLabelRef={townNpcLabelRef}
        villagerLabelRef={villagerLabelRef}
        seatButtonRefs={seatButtonRefs}
        selectedPicnicSeat={selectedPicnicSeat}
        picnicSeatSignal={picnicSeatSignal}
        jacobOpen={jacobOpen}
        jacobWaveSignal={jacobWaveSignal}
        monkiOpen={monkiOpen}
        monkiWaveSignal={monkiWaveSignal}
        activeTownNpcId={activeTownNpcId}
        townNpcWaveSignal={townNpcWaveSignal}
        activeVillagerId={activeVillagerId}
        villagerWaveSignal={villagerWaveSignal}
        onNearestVillagerChange={setNearestVillager}
        onInteractVillager={(id) => {
          setPhoneOpen(false);
          setBackpackOpen(false);
          setQuestBoardOpen(false);
          setActiveTownNpcId(null);
          setActiveVillagerId(id);
          setVillagerWaveSignal((prev) => ({
            id,
            seq: (prev?.seq ?? 0) + 1,
          }));
        }}
        terraformMode={worldMap === 'valley' && !inHouse && terraformMode}
        terraformBrush={terraformBrush}
        valleyTerraformTiles={townState.valleyTerraformTiles}
        valleyBridgeStyle={townState.valleyBridgeStyle}
        stampTerraformSignal={stampTerraformSignal}
        onApplyTerraformTile={handleApplyTerraformTile}
        onInteractBridge={() => {
          setPhoneOpen(false);
          setBackpackOpen(false);
          setFarmTrayMode(null);
          setBridgePickerOpen(true);
        }}
        elevatorRideSignal={elevatorRideSignal}
        onActionCancel={() => {
          clearCheerTimer();
          setAction('idle');
        }}
        onInCaveChange={(entered) => {
          setInCave(entered);
          setNearCaveSign(false);
          setCaveGuideOpen(false);
          setNearSoupPot(false);
          setSoupPotOpen(false);
          setFossilCenterModalOpen(false);
          setCloudGalleryModalOpen(false);
          if (entered) {
            setValleyModalOpen(false);
            setCloudBoatModalOpen(false);
            setJacobOpen(false);
            setMonkiOpen(false);
            setQuestBoardOpen(false);
            setActiveTownNpcId(null);
            setActiveVillagerId(null);
          }
        }}
        onBalloonProximityChange={(near) => {
          setNearBalloon(near);
          if (!near) setValleyModalOpen(false);
        }}
        onCloudBoatProximityChange={(near) => {
          setNearCloudBoat(near);
          if (!near) {
            setCloudBoatModalOpen(false);
            setSelectedCloudBoatDest(null);
          }
        }}
        onInteractCloudBoat={() => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setBackpackOpen(false);
          setValleyModalOpen(false);
          setSelectedCloudBoatDest(null);
          setCloudBoatModalOpen(true);
        }}
        onJacobProximityChange={(near) => {
          setNearJacob(near);
          if (!near) setJacobOpen(false);
        }}
        onInteractJacob={() => {
          setJacobMessage(
            'Chào bạn nhỏ! Chú là Jacob. Chạm vào chú bất cứ lúc nào khi đứng gần nhé!',
          );
          setJacobOpen(true);
        }}
        onMonkiProximityChange={(near) => {
          setNearMonki(near);
          if (!near) setMonkiOpen(false);
        }}
        onInteractMonki={() => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setQuestBoardOpen(false);
          setActiveTownNpcId(null);
          setTownState((prev) => ensureMonkiDailyState(prev));
          setMonkiOpen(true);
        }}
        onQuestBoardProximityChange={(near) => {
          setNearQuestBoard(near);
          if (!near) setQuestBoardOpen(false);
        }}
        onInteractQuestBoard={() => {
          setTownState((prev) => ensureDailyQuestState(prev));
          setQuestBoardOpen(true);
        }}
        onCaveSignProximityChange={(near) => {
          setNearCaveSign(near);
          if (!near) setCaveGuideOpen(false);
        }}
        onInteractCaveSign={() => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setBackpackOpen(false);
          setCaveGuideOpen(true);
        }}
        onSoupPotProximityChange={(near) => {
          setNearSoupPot(near);
          if (!near) setSoupPotOpen(false);
        }}
        onInteractSoupPot={() => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setBackpackOpen(false);
          setSoupPotOpen(true);
        }}
        onWestParkProximityChange={(next) => {
          setWestParkProx(next);
          if (!next.nearFossilCenter) setFossilCenterModalOpen(false);
          if (!next.nearCloudGallery) setCloudGalleryModalOpen(false);
        }}
        onInteractFossilCenter={() => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setBackpackOpen(false);
          setFossilCenterModalOpen(true);
        }}
        onInteractCloudGallery={() => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setBackpackOpen(false);
          setCloudGalleryModalOpen(true);
        }}
        onInteractFerrisWheel={() => {
          setHappiness((h) => Math.min(100, h + 5));
          playCraftSound();
          showToast('Đu quay Đảo Mây lung linh tuyệt đẹp! (+5% Vui vẻ)');
        }}
        onNearestTownNpcChange={(spec) => {
          setNearestTownNpc(spec);
          if (!spec) setActiveTownNpcId(null);
        }}
        onInteractTownNpc={(id) => {
          setPetMenuTarget(null);
          setPhoneOpen(false);
          setQuestBoardOpen(false);
          setActiveTownNpcId(id);
          setTownNpcWaveSignal((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
        }}
        onPicnicProximityChange={(near, seats) => {
          setNearPicnic(near);
          if (seats.length > 0) setPicnicSeats(seats);
        }}
        onActivePicnicSeatChange={setActivePicnicSeat}
        equippedToolId={equippedDef ? equippedDef.id : null}
        harvestSignal={harvestSignal}
        onNearbyHarvestChange={setNearbyHarvestNode}
        onHarvestImpact={handleHarvestImpact}
        pickFruitSignal={pickFruitSignal}
        onNearbyFruitChange={setNearbyFruitTree}
        onCollectDropItem={handleCollectDropItem}
        activePetId={townState.activePetId}
        petJoySignal={petJoySignal}
        petWhistleSignal={petWhistleSignal}
        petMenuOpen={
          petMenuTarget === 'pet' &&
          !phoneOpen &&
          !backpackOpen &&
          !activeTownNpcId &&
          !jacobOpen
        }
        petMenuAnchorRef={petMenuAnchorRef}
        onInteractPet={() => {
          if (!townState.activePetId) return;
          setPetMenuTarget((prev) => (prev === 'pet' ? null : 'pet'));
        }}
        onClosePetMenu={() => setPetMenuTarget(null)}
        activeEggPet={townState.activeEggPet}
        eggPetJoySignal={eggPetJoySignal}
        eggPetWhistleSignal={eggPetWhistleSignal}
        eggPetMenuOpen={
          petMenuTarget === 'egg' &&
          !phoneOpen &&
          !backpackOpen &&
          !activeTownNpcId &&
          !jacobOpen
        }
        onInteractEggPet={() => {
          if (!townState.activeEggPet) return;
          setPetMenuTarget((prev) => (prev === 'egg' ? null : 'egg'));
        }}
        flyVerticalRef={flyVerticalRef}
        diveVerticalRef={diveVerticalRef}
        onDivingChange={setDivingState}
        fishingActionSignal={fishingActionSignal}
        fishingDismissSignal={fishingDismissSignal}
        onCanFishChange={setCanFish}
        onFishingStateChange={handleFishingStateChange}
        netCatchSignal={netCatchSignal}
        tongsCatchSignal={tongsCatchSignal}
        bugDismissSignal={bugDismissSignal}
        onBugCaught={handleBugCaught}
        seaDismissSignal={seaDismissSignal}
        onSeaCaught={handleSeaCaught}
        onBugAlert={showToast}
        onDockGuideProximityChange={setNearbyDockGuide}
        heldShowcaseCritter={heldShowcaseCritter}
        farmPlots={townState.farmPlots}
        farmActionSignal={farmActionSignal}
        farmTileFxSignal={farmTileFxSignal}
        isFarmSweepActiveRef={isFarmSweepActiveRef}
        activeHighlightedPlotIdRef={activeHighlightedPlotIdRef}
        pickFarmPlotAtClientPosRef={pickFarmPlotAtClientPosRef}
        nectarBushes={townState.nectarBushes}
        placingNectarBush={placingNectarBush}
        onPlaceNectarBush={handlePlaceNectarBush}
        holdingWateringCan={holdingWateringCan}
        cowMilkReady={cowMilkReady && !(townState.animalCare?.cow?.sick)}
        coopEggCount={townState.coopEggCount}
        sheepWoolReady={sheepWoolReady && !(townState.animalCare?.sheep?.sick)}
        hiveHoneyReady={hiveHoneyReady}
        artisanActive={artisanActive}
        feedMillActive={feedMillActive}
        animalCare={townState.animalCare}
        onNearbyFarmPlotChange={setNearbyFarmPlot}
        onTapFarmPlot={handleTapFarmPlot}
        onFarmPlotAction={handleFarmPlotAction}
        onNearWellCanChange={setNearWellCan}
        onInteractWellCan={handleToggleWellWateringCan}
        valleyHomeLabelRef={valleyHomeLabelRef}
        valleyKitchenLabelRef={valleyKitchenLabelRef}
        valleyFarmerLabelRef={valleyFarmerLabelRef}
        valleyCowLabelRef={valleyCowLabelRef}
        valleyCoopLabelRef={valleyCoopLabelRef}
        valleySheepLabelRef={valleySheepLabelRef}
        valleyHiveLabelRef={valleyHiveLabelRef}
        valleyArtisanLabelRef={valleyArtisanLabelRef}
        valleyFeedMillLabelRef={valleyFeedMillLabelRef}
        valleyWellCanLabelRef={valleyWellCanLabelRef}
        onValleyProximityChange={setValleyProx}
        onInteractHome={handleEnterHouse}
        inHouse={worldMap === 'valley' && inHouse}
        placedFurniture={townState.placedFurniture}
        editFurnitureMode={editFurnitureMode}
        selectedFurnitureId={selectedFurnitureId}
        houseLightsOn={townState.houseLightsOn}
        openDoors={townState.openDoors}
        lampStates={townState.lampStates}
        onExitHouse={handleExitHouse}
        onSelectFurniture={setSelectedFurnitureId}
        onMoveFurniture={handleMoveFurniture}
        onOpenWardrobe={handleOpenWardrobe}
        onOpenFurnitureDisplay={handleOpenFurnitureDisplay}
        onHouseInteractBoost={handleHouseInteractBoost}
        onHouseEnvChange={handleHouseEnvChange}
        onHomeSpotChange={(x, z) => {
          homeSpotRef.current = { x, z };
        }}
        onNearbyHouseLampChange={setNearbyHouseLamp}
        houseLampToggleSignal={houseLampToggleSignal}
        onHousePoseChange={setHousePose}
        houseStandSignal={houseStandSignal}
        onInteractKitchen={() => {
          setPetMenuTarget(null);
          setHomeSleepOpen(false);
          setFarmerModalOpen(false);
          setArtisanModalOpen(false);
          setFeedMillModalOpen(false);
          setActiveAnimalModal(null);
          setFarmTrayMode(null);
          setKitchenModalOpen(true);
        }}
        onInteractFarmer={() => {
          setPetMenuTarget(null);
          setKitchenModalOpen(false);
          setArtisanModalOpen(false);
          setFeedMillModalOpen(false);
          setActiveAnimalModal(null);
          setFarmTrayMode(null);
          setFarmerModalOpen(true);
        }}
        onInteractCow={() => {
          setPetMenuTarget(null);
          setFarmTrayMode(null);
          setActiveAnimalModal('cow');
        }}
        onInteractCoop={() => {
          setPetMenuTarget(null);
          setFarmTrayMode(null);
          setActiveAnimalModal('coop');
        }}
        onInteractSheep={() => {
          setPetMenuTarget(null);
          setFarmTrayMode(null);
          setActiveAnimalModal('sheep');
        }}
        onInteractHive={() => {
          setPetMenuTarget(null);
          setFarmTrayMode(null);
          setActiveAnimalModal('hive');
        }}
        onInteractArtisan={() => {
          setPetMenuTarget(null);
          setKitchenModalOpen(false);
          setFeedMillModalOpen(false);
          setFarmerModalOpen(false);
          setActiveAnimalModal(null);
          setFarmTrayMode(null);
          setArtisanModalOpen(true);
        }}
        onInteractFeedMill={() => {
          setPetMenuTarget(null);
          setKitchenModalOpen(false);
          setArtisanModalOpen(false);
          setFarmerModalOpen(false);
          setActiveAnimalModal(null);
          setFarmTrayMode(null);
          setFeedMillModalOpen(true);
        }}
      />

      {/* Radial 3-Button Fan Menu above Pet or Egg Creature (strictly circular icons only, zero text) */}
      <div
        ref={petMenuAnchorRef}
        style={{
          visibility: 'hidden',
          pointerEvents:
            ((petMenuTarget === 'pet' && Boolean(townState.activePetId)) ||
              (petMenuTarget === 'egg' && Boolean(townState.activeEggPet))) &&
            !phoneOpen &&
            !backpackOpen &&
            !activeTownNpcId &&
            !jacobOpen
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-20"
      >
        <div className="relative h-0 w-0">
          {/* Play with Pet / Egg Creature */}
          <button
            type="button"
            aria-label={petMenuTarget === 'egg' ? 'Đùa với sinh vật trứng' : 'Đùa với pet'}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (petMenuTarget === 'egg') {
                const activeId = townStateRef.current.activeEggPet?.id;
                if (activeId) handlePlayEggCreature(activeId);
                setPetMenuTarget(null);
                return;
              }
              startTimedCheer();
              setPetJoySignal((n) => n + 1);
              const now = Date.now();
              if (now >= petCareCooldownUntilRef.current) {
                petCareCooldownUntilRef.current = now + 45_000;
                setHappiness((h) => Math.min(100, h + 3));
                recordQuest('pet_care', 1);
                showToast('Chơi đùa cùng bé cưng! (+3% Vui vẻ)');
              } else {
                const waitSec = Math.ceil((petCareCooldownUntilRef.current - now) / 1000);
                showToast(`Bé rất vui! Chờ ${waitSec}s để nhận thêm Vui vẻ nhé.`);
              }
              setPetMenuTarget(null);
            }}
            style={{ transform: 'translate(calc(-50% - 46px), calc(-50% - 22px))' }}
            className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F4729B] bg-[#FFFDF8] text-[#E11D62] shadow-md transition-transform hover:scale-110 active:scale-95"
          >
            <Smile className="h-5 w-5" />
          </button>

          {/* Whistle Recall */}
          <button
            type="button"
            aria-label={
              petMenuTarget === 'egg' ? 'Huýt sáo gọi sinh vật trứng' : 'Huýt sáo gọi pet'
            }
            onPointerDown={(e) => {
              e.stopPropagation();
              if (petMenuTarget === 'egg') {
                setEggPetWhistleSignal((n) => n + 1);
                showToast('Huýt sáo gọi bé sinh vật chạy lại!');
              } else {
                setPetWhistleSignal((n) => n + 1);
                showToast('Huýt sáo gọi bé chạy lại!');
              }
              setPetMenuTarget(null);
            }}
            style={{ transform: 'translate(-50%, calc(-50% - 50px))' }}
            className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#38BDF8] bg-[#FFFDF8] text-[#0284C7] shadow-md transition-transform hover:scale-110 active:scale-95"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M3 12a5 5 0 1 0 9.4 2.4L14 13h6a2 2 0 0 0 0-4h-9a5 5 0 0 0-8 3Z" />
              <circle cx="8" cy="14" r="1.4" fill="currentColor" stroke="none" />
              <path d="M16 4v2M19.5 5l-1 1.5" />
            </svg>
          </button>

          {/* Feed: Pet eats Bánh Thưởng Pet | Egg/Dragon eats ONLY Mushroom Soup */}
          <button
            type="button"
            aria-label={petMenuTarget === 'egg' ? 'Cho ăn Súp Nấm' : 'Cho pet ăn'}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (petMenuTarget === 'egg') {
                const activeId = townStateRef.current.activeEggPet?.id;
                if (activeId) handleFeedEggCreature(activeId);
                setPetMenuTarget(null);
                return;
              }

              const petFoodCount = townStateRef.current.inventory.item_pet_food ?? 0;
              if (petFoodCount <= 0) {
                showToast(
                  `Hết Bánh Thưởng Pet! Ghé tiệm thú cưng Ollie để mua (${PET_FOOD_PACK.priceXu} Xu).`,
                );
                setPetMenuTarget(null);
                return;
              }
              setTownState((prev) => {
                const cur = prev.inventory.item_pet_food ?? 0;
                if (cur <= 0) return prev;
                const next: TownPlayerState = {
                  ...prev,
                  inventory: {
                    ...prev.inventory,
                    item_pet_food: cur - 1,
                  },
                };
                return applyDailyQuestProgress(next, 'pet_care', 1);
              });
              setPetJoySignal((n) => n + 1);
              setHappiness((h) => Math.min(100, h + 5));
              playCraftSound();
              showToast('Bé cưng ăn ngon lành! (-1 Bánh Thưởng Pet)');
              setPetMenuTarget(null);
            }}
            style={{ transform: 'translate(calc(-50% + 46px), calc(-50% - 22px))' }}
            className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#FFFDF8] text-[#D97706] shadow-md transition-transform hover:scale-110 active:scale-95"
          >
            {petMenuTarget === 'egg' ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M4 12h16a8 8 0 0 1-16 0Z" />
                <path d="M8 7c0-1 .8-1.5.8-2.5M12 7c0-1 .8-1.5.8-2.5M16 7c0-1 .8-1.5.8-2.5" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M6 8h12l1 12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20L6 8Z" />
                <path d="M7.5 8 6.5 4.5h11L16.5 8" />
                <circle cx="12" cy="15" r="1.6" />
                <circle cx="9.6" cy="12.8" r="0.8" fill="currentColor" stroke="none" />
                <circle cx="14.4" cy="12.8" r="0.8" fill="currentColor" stroke="none" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Floating 3D-projected Hot Air Balloon Action ("Sang Thung lũng" / "Về Đảo Mây") */}
      <div
        ref={balloonLabelRef}
        style={{
          opacity: nearBalloon && !phoneOpen && !backpackOpen && !valleyModalOpen ? 1 : 0,
          pointerEvents:
            nearBalloon && !phoneOpen && !backpackOpen && !valleyModalOpen ? 'auto' : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setValleyModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#E07A42] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
        >
          <Navigation className="h-3.5 w-3.5 text-[#D95B2B]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
            {worldMap === 'valley' ? 'Về Đảo Mây' : 'Sang Thung lũng'}
          </span>
        </button>
      </div>

      {/* Floating 3D-projected Cloud Boat Action ("Thuyền Mây") */}
      <div
        ref={cloudBoatLabelRef}
        style={{
          opacity:
            nearCloudBoat &&
            (worldMap === 'island' || worldMap === 'coral') &&
            !inCave &&
            !phoneOpen &&
            !backpackOpen &&
            !cloudBoatModalOpen
              ? 1
              : 0,
          pointerEvents:
            nearCloudBoat &&
            (worldMap === 'island' || worldMap === 'coral') &&
            !inCave &&
            !phoneOpen &&
            !backpackOpen &&
            !cloudBoatModalOpen
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setSelectedCloudBoatDest(null);
            setCloudBoatModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#38BDF8] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
        >
          <Cloud className="h-3.5 w-3.5 text-[#0284C7]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
            {worldMap === 'coral' ? 'Về Đảo Mây' : 'Thuyền Mây'}
          </span>
        </button>
      </div>

      {/* Floating 3D-projected Valley Landmarks (Farmhouse Door, Kitchen, Farmer Tom, Dairy Cows, Chicken Coop) */}
      {worldMap === 'valley' && !inHouse && (
        <>
          <div
            ref={valleyHomeLabelRef}
            style={{
              opacity:
                valleyProx.nearHome &&
                !phoneOpen &&
                !homeSleepOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearHome &&
                !phoneOpen &&
                !homeSleepOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                handleEnterHouse();
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#4F6D9A] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <DoorOpen className="h-3.5 w-3.5 text-[#4F6D9A]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                Vào Nhà
              </span>
            </button>
          </div>

          <div
            ref={valleyKitchenLabelRef}
            style={{
              opacity:
                valleyProx.nearKitchen &&
                !phoneOpen &&
                !homeSleepOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearKitchen &&
                !phoneOpen &&
                !homeSleepOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setKitchenModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#C25E3A] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <UtensilsCrossed className="h-3.5 w-3.5 text-[#C25E3A]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                Nhà Bếp Thung Lũng
              </span>
            </button>
          </div>

          <div
            ref={valleyFarmerLabelRef}
            style={{
              opacity:
                valleyProx.nearFarmer &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearFarmer &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setFarmerModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#4E9653] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Store className="h-3.5 w-3.5 text-[#4E9653]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                Quầy Bác Tom
              </span>
            </button>
          </div>

          <div
            ref={valleyCowLabelRef}
            style={{
              opacity:
                valleyProx.nearCow &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearCow &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setActiveAnimalModal('cow');
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#2B82A6] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Milk className="h-3.5 w-3.5 text-[#2B82A6]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                {townState.animalCare?.cow?.sick
                  ? 'Bò bị ốm'
                  : cowMilkReady
                    ? 'Bò Sữa (Sẵn sàng)'
                    : `Bò Sữa (${milkCooldownSec}s)`}
              </span>
            </button>
          </div>

          <div
            ref={valleyCoopLabelRef}
            style={{
              opacity:
                valleyProx.nearCoop &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearCoop &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setActiveAnimalModal('coop');
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#D97706] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Egg className="h-3.5 w-3.5 text-[#D97706]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                {townState.coopEggCount > 0
                  ? `Chuồng Gà (x${townState.coopEggCount})`
                  : townState.animalCare?.coop?.sick
                    ? 'Gà bị ốm'
                    : `Chuồng Gà (${eggCooldownSec}s)`}
              </span>
            </button>
          </div>

          <div
            ref={valleySheepLabelRef}
            style={{
              opacity:
                valleyProx.nearSheep &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearSheep &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setActiveAnimalModal('sheep');
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#7C5B3E] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Scissors className="h-3.5 w-3.5 text-[#7C5B3E]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                {townState.animalCare?.sheep?.sick
                  ? 'Cừu bị ốm'
                  : sheepWoolReady
                    ? 'Cừu Bông (Cắt lông)'
                    : `Cừu Bông (${woolCooldownSec}s)`}
              </span>
            </button>
          </div>

          <div
            ref={valleyHiveLabelRef}
            style={{
              opacity:
                valleyProx.nearHive &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearHive &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setActiveAnimalModal('hive');
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#E59312] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E59312]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                {townState.hiveStoredHoney > 0
                  ? `Tổ Ong (${townState.hiveStoredHoney}/${HIVE_MAX_HONEY} hũ)`
                  : townState.nectarBushes.some((b) => b.nectarLeft > 0)
                    ? `Tổ Ong (${honeyCooldownSec}s)`
                    : 'Tổ Ong (Cần bụi hoa)'}
              </span>
            </button>
          </div>

          <div
            ref={valleyArtisanLabelRef}
            style={{
              opacity:
                valleyProx.nearArtisan &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearArtisan &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setArtisanModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#9353B8] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Cog className="h-3.5 w-3.5 text-[#9353B8]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                Xưởng Chế Biến ({townState.artisanSlots.length}/3)
              </span>
            </button>
          </div>

          <div
            ref={valleyFeedMillLabelRef}
            style={{
              opacity:
                valleyProx.nearFeedMill &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                valleyProx.nearFeedMill &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setFeedMillModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#4E9653] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Wheat className="h-3.5 w-3.5 text-[#4E9653]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
                Máy Thức Ăn ({townState.feedMillSlots.length}/3)
              </span>
            </button>
          </div>

          <div
            ref={valleyWellCanLabelRef}
            style={{
              opacity:
                nearWellCan &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 1
                  : 0,
              pointerEvents:
                nearWellCan &&
                !phoneOpen &&
                !kitchenModalOpen &&
                !artisanModalOpen &&
                !feedMillModalOpen &&
                !farmerModalOpen &&
                !activeAnimalModal
                  ? 'auto'
                  : 'none',
            }}
            className="fixed left-0 top-0 z-10 transition-opacity duration-150"
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                handleToggleWellWateringCan();
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#0284C7] bg-[#FFFDF7] px-3 py-1.5 shadow-md active:scale-95"
            >
              <Droplets className="h-3.5 w-3.5 text-[#0284C7]" />
              <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#0369A1]">
                {holdingWateringCan ? 'Cất bình tưới' : 'Cầm bình tưới'}
              </span>
            </button>
          </div>
        </>
      )}

      {/* Floating 3D-projected Jacob Bear Name Label (visible only when close) */}
      <div
        ref={jacobLabelRef}
        style={{
          opacity: nearJacob ? 1 : 0,
          pointerEvents: 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#C89B6E] bg-[#FFFDF7] px-2.5 py-1 shadow-md">
          <span className="h-2 w-2 rounded-full bg-[#7C4B2C]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#3B2618]">
            Jacob
          </span>
        </div>
      </div>

      {/* Floating 3D-projected Monki Order Cart Label */}
      <div
        ref={monkiLabelRef}
        style={{
          opacity: nearMonki && !phoneOpen && !monkiOpen ? 1 : 0,
          pointerEvents: nearMonki && !phoneOpen && !monkiOpen ? 'auto' : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setQuestBoardOpen(false);
            setActiveTownNpcId(null);
            setTownState((prev) => ensureMonkiDailyState(prev));
            setMonkiOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#C97B36] bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
        >
          <PackageCheck className="h-3.5 w-3.5 text-[#2CB1A6]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#3B2618]">
            Monki • Đơn hàng
          </span>
        </button>
      </div>

      {/* Floating 3D-projected Town Square Quest Board Label */}
      <div
        ref={questBoardLabelRef}
        style={{
          opacity: nearQuestBoard && !phoneOpen ? 1 : 0,
          pointerEvents: nearQuestBoard && !phoneOpen ? 'auto' : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setTownState((prev) => ensureDailyQuestState(prev));
            setQuestBoardOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#D99B4E] bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
        >
          <ScrollText className="h-3.5 w-3.5 text-[#D97A38]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#3B2618]">
            Bảng nhiệm vụ
          </span>
        </button>
      </div>

      {/* Floating 3D-projected Cave Mining Guide Sign Label */}
      <div
        ref={caveSignLabelRef}
        style={{
          opacity: nearCaveSign && inCave && !phoneOpen ? 1 : 0,
          pointerEvents: nearCaveSign && inCave && !phoneOpen ? 'auto' : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setBackpackOpen(false);
            setCaveGuideOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#38BDF8] bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
        >
          <Pickaxe className="h-3.5 w-3.5 text-[#0284C7]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
            Hướng dẫn đào quặng
          </span>
        </button>
      </div>

      {/* Floating 3D-projected Campfire Soup Pot Label */}
      <div
        ref={soupPotLabelRef}
        style={{
          opacity:
            nearSoupPot && !inCave && worldMap === 'island' && !phoneOpen ? 1 : 0,
          pointerEvents:
            nearSoupPot && !inCave && worldMap === 'island' && !phoneOpen
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setBackpackOpen(false);
            setSoupPotOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#EA580C] bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
        >
          <UtensilsCrossed className="h-3.5 w-3.5 text-[#C2410C]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
            Nồi súp ấm áp
          </span>
        </button>
      </div>

      {/* Floating 3D-projected West Upper Plateau Park Labels & Observatory Elevator */}
      <div
        ref={fossilCenterLabelRef}
        style={{
          opacity:
            westParkProx.nearFossilCenter &&
            !inCave &&
            worldMap === 'island' &&
            !phoneOpen
              ? 1
              : 0,
          pointerEvents:
            westParkProx.nearFossilCenter &&
            !inCave &&
            worldMap === 'island' &&
            !phoneOpen
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setBackpackOpen(false);
            setFossilCenterModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#8B5CF6] bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
            Trung tâm Hóa thạch
          </span>
        </button>
      </div>

      <div
        ref={cloudGalleryLabelRef}
        style={{
          opacity:
            westParkProx.nearCloudGallery &&
            !inCave &&
            worldMap === 'island' &&
            !phoneOpen
              ? 1
              : 0,
          pointerEvents:
            westParkProx.nearCloudGallery &&
            !inCave &&
            worldMap === 'island' &&
            !phoneOpen
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setBackpackOpen(false);
            setCloudGalleryModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#38BDF8] bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
        >
          <Cloud className="h-3.5 w-3.5 text-[#0284C7]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
            Viện Trưng Bày Đảo Mây
          </span>
        </button>
      </div>

      <div
        ref={ferrisWheelLabelRef}
        style={{ opacity: 0, pointerEvents: 'none' }}
        className="fixed left-0 top-0 z-10"
      />

      <div
        ref={elevatorLabelRef}
        style={{
          opacity:
            westParkProx.nearElevator &&
            !westParkProx.ridingElevator &&
            !inCave &&
            worldMap === 'island' &&
            !phoneOpen
              ? 1
              : 0,
          pointerEvents:
            westParkProx.nearElevator &&
            !westParkProx.ridingElevator &&
            !inCave &&
            worldMap === 'island' &&
            !phoneOpen
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPetMenuTarget(null);
            setBackpackOpen(false);
            setElevatorRideSignal((n) => n + 1);
          }}
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#2563EB] bg-[#FFFDF7] px-3 py-1 shadow-md active:scale-95"
        >
          <ArrowUp
            className={`h-3.5 w-3.5 text-[#1D4ED8] ${
              westParkProx.nearElevator === 'top' ? 'rotate-180' : ''
            }`}
          />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#1E3A8A]">
            {westParkProx.nearElevator === 'top'
              ? 'Thang máy xuống đất'
              : 'Lên Tháp Quan Sát'}
          </span>
        </button>
      </div>

      {/* Floating 3D-projected Nearest Shopkeeper NPC Label */}
      <div
        ref={townNpcLabelRef}
        style={{
          opacity: nearestTownNpc && !phoneOpen && !activeTownNpcId ? 1 : 0,
          pointerEvents:
            nearestTownNpc && !phoneOpen && !activeTownNpcId ? 'auto' : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        {nearestTownNpc && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              setPhoneOpen(false);
              setQuestBoardOpen(false);
              setActiveTownNpcId(nearestTownNpc.id);
              setTownNpcWaveSignal((prev) => ({
                id: nearestTownNpc.id,
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            style={{ borderColor: nearestTownNpc.accentColor }}
            className="flex items-center gap-1.5 rounded-xl border-2 bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
          >
            <Store
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: nearestTownNpc.accentColor }}
            />
            <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
              {nearestTownNpc.name} • {nearestTownNpc.buildingName}
            </span>
          </button>
        )}
      </div>

      {/* Floating 3D-projected Nearest Animal Villager Label */}
      <div
        ref={villagerLabelRef}
        style={{
          opacity:
            nearestVillager &&
            worldMap === 'island' &&
            !inCave &&
            !phoneOpen &&
            !activeTownNpcId &&
            !activeVillagerId &&
            !nearestTownNpc
              ? 1
              : 0,
          pointerEvents:
            nearestVillager &&
            worldMap === 'island' &&
            !inCave &&
            !phoneOpen &&
            !activeTownNpcId &&
            !activeVillagerId &&
            !nearestTownNpc
              ? 'auto'
              : 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-150"
      >
        {nearestVillager && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              setPhoneOpen(false);
              setBackpackOpen(false);
              setQuestBoardOpen(false);
              setActiveVillagerId(nearestVillager.id);
              setVillagerWaveSignal((prev) => ({
                id: nearestVillager.id,
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            style={{ borderColor: nearestVillager.accentColor }}
            className="flex items-center gap-1.5 rounded-xl border-2 bg-[#FFFDF7] px-2.5 py-1 shadow-md active:scale-95"
          >
            <MessageCircle
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: nearestVillager.accentColor }}
            />
            <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
              {nearestVillager.name}
            </span>
          </button>
        )}
      </div>

      {/* Top-Right Compact Backpack + Smartphone Bar + Equipped Tool Pill */}
      <div className="fixed right-3 top-3 z-20 flex flex-col items-end gap-2 sm:right-5 sm:top-5">
        <div className="flex items-center gap-2">
          {!phoneOpen && (
            <button
              type="button"
              onClick={() => {
                setPetMenuTarget(null);
                setActiveTownNpcId(null);
                setPhoneOpen(false);
                setBackpackOpen(true);
              }}
              aria-label="Mở túi đồ"
              title="Túi đồ"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#C99B62] bg-[#FFFDF8] text-[#B86E2E] shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <Backpack className="h-5 w-5" />
            </button>
          )}

          <PhoneHUD
            open={phoneOpen}
            inlineTrigger={true}
            onToggleOpen={() => {
              setPetMenuTarget(null);
              setActiveTownNpcId(null);
              setBackpackOpen(false);
              setPhoneOpen((prev) => !prev);
            }}
            species={species}
            onSelectSpecies={handleSelectSpecies}
            characterName={customNames[species]}
            customNames={customNames}
            onChangeCharacterName={(nextName) => {
              const clean = nextName.trim() || CHARACTER_PRESETS[species].name;
              setCustomNames((prev) => {
                const updated = { ...prev, [species]: clean };
                try {
                  window.localStorage.setItem(
                    'daomay_custom_names',
                    JSON.stringify(updated),
                  );
                } catch {
                  // ignore storage errors
                }
                return updated;
              });
            }}
            outfit={currentOutfit}
            onChangeOutfit={handleChangeOutfit}
            action={action}
            onSelectAction={handleSelectAction}
            cameraPreset={cameraPreset}
            onSelectCameraPreset={setCameraPreset}
            onResetPosition={() => {
              if (worldMap === 'valley' && inHouse) {
                handleExitHouse();
              }
              setResetPoseSignal((n) => n + 1);
            }}
            arrivalDateLabel={arrivalDateLabel}
            energy={energy}
            happiness={happiness}
            xuMay={townState.xuMay}
            activePetLabel={activePetLabel}
            adoptedPets={townState.adoptedPets}
            activePetId={townState.activePetId}
            onSelectActivePet={(petId) => {
              setTownState((prev) => ({ ...prev, activePetId: petId }));
              if (petId) {
                const found = PET_CATALOG.find((p) => p.id === petId);
                if (found) showToast(`${found.name} đang đi theo bạn!`);
              } else {
                showToast('Đã cho thú cưng nghỉ ngơi.');
              }
            }}
            onWhistlePet={() => {
              setPetWhistleSignal((n) => n + 1);
              setPhoneOpen(false);
              showToast('Huýt sáo gọi bé chạy lại!');
            }}
            fishRecords={townState.fishRecords}
            bugRecords={townState.bugRecords}
            seaRecords={townState.seaRecords}
            mushroomRecords={townState.mushroomRecords}
            cropRecords={townState.cropRecords}
            fishBasketCounts={fishBasketCounts}
            bugBasketCounts={bugBasketCounts}
            seaBasketCounts={seaBasketCounts}
            fishCatchCounts={townState.fishCatchCounts}
            bugCatchCounts={townState.bugCatchCounts}
            seaCatchCounts={townState.seaCatchCounts}
            mushroomCounts={townState.mushroomCounts}
            unlockedTops={townState.unlockedTops}
            unlockedBottoms={townState.unlockedBottoms}
            unlockedSets={townState.unlockedSets}
            unlockedShoes={townState.unlockedShoes}
            unlockedHats={townState.unlockedHats}
            unlockedProps={townState.unlockedProps}
            unlockedMounts={townState.unlockedMounts}
            onRedeemCode={handleRedeemCode}
            ownedEggs={townState.ownedEggs}
            activeEggPet={townState.activeEggPet}
            mushroomSoupCount={MUSHROOM_SOUP_CATALOG.reduce(
              (sum, s) => sum + (townState.dishInventory[s.id] ?? 0),
              0,
            )}
            eggElixirCount={townState.inventory[EGG_ELIXIR_ITEM.id] ?? 0}
            onSelectEggState={handleSelectEggState}
            onWhistleEggPet={() => {
              setEggPetWhistleSignal((n) => n + 1);
              setPhoneOpen(false);
              showToast('Huýt sáo gọi bé chạy lại!');
            }}
            onFeedEgg={handleFeedEggCreature}
            onPlayEgg={handlePlayEggCreature}
            onUseEggElixir={handleUseEggElixir}
            heldShowcaseCritter={
              heldShowcaseCritter &&
              heldShowcaseCritter.kind !== 'dish' &&
              heldShowcaseCritter.kind !== 'fossil'
                ? { kind: heldShowcaseCritter.kind, id: heldShowcaseCritter.id }
                : null
            }
            onSelectHoldCritter={handleSelectHoldCritter}
            villagerFriendships={townState.villagerFriendships}
            requestedScreen={requestedPhoneScreen}
          />
        </div>

        {/* Equipped Tool Durability Mini-Pill */}
        {!phoneOpen && equippedDef && equippedStack && (
          <div className="flex flex-col items-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setBackpackTab('equip');
                setBackpackOpen(true);
              }}
              className={`flex items-center gap-2 rounded-2xl border-2 bg-[#FFFDF8]/95 px-2.5 py-1.5 shadow-md transition-transform hover:scale-[1.02] active:scale-95 ${
                isRepairableTool(equippedDef.id) && equippedStack.currentDurability <= 0
                  ? 'border-[#DC2626]'
                  : 'border-[#D8C7AE]'
              }`}
            >
              <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[#F6EFE2]">
                <Item3DIcon itemId={equippedDef.id} className="h-7 w-7" />
                <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[8.5px] font-extrabold text-white">
                  x{equippedStack.count}
                </span>
              </div>
              <div className="flex flex-col items-start">
                <span className="text-[10.5px] font-extrabold leading-tight text-[#2D2620]">
                  {equippedDef.shortName}
                </span>
                <div className="mt-1 flex items-center gap-1">
                  <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#E5DAC7]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        equippedStack.currentDurability <= 0
                          ? 'bg-[#DC2626]'
                          : equippedStack.currentDurability / equippedDef.maxDurability > 0.35
                            ? 'bg-[#469B6C]'
                            : 'bg-[#E67E22]'
                      }`}
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            (equippedStack.currentDurability / equippedDef.maxDurability) *
                              100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                  <span
                    className={`text-[9.5px] font-bold tabular-nums ${
                      equippedStack.currentDurability <= 0
                        ? 'text-[#DC2626]'
                        : 'text-[#6B5D50]'
                    }`}
                  >
                    {equippedStack.currentDurability <= 0
                      ? 'Hỏng'
                      : Number.isInteger(equippedStack.currentDurability)
                        ? equippedStack.currentDurability
                        : equippedStack.currentDurability.toFixed(1)}
                  </span>
                </div>
              </div>
            </button>

            {isRepairableTool(equippedDef.id) && equippedStack.currentDurability <= 0 && (
              <button
                type="button"
                onClick={() => handleRepairTool(equippedDef.id)}
                className="flex items-center gap-1 rounded-xl border-2 border-[#D97706] bg-[#FEF3C7] px-2.5 py-1 text-[10.5px] font-extrabold text-[#92400E] shadow-md transition-transform hover:scale-105 active:scale-95"
              >
                <Wrench className="h-3 w-3" />
                <span>Sửa • {TOOL_REPAIR_COST.wood} Gỗ + {TOOL_REPAIR_COST.stone} Đá</span>
              </button>
            )}
          </div>
        )}

        {/* World Watering Can Active Pill ("Cất bình") */}
        {!phoneOpen && worldMap === 'valley' && !inHouse && holdingWateringCan && (
          <button
            type="button"
            onClick={handleToggleWellWateringCan}
            className="flex items-center gap-2 rounded-2xl border-2 border-[#0284C7] bg-[#E0F2FE] px-2.5 py-1.5 text-[11px] font-extrabold text-[#0369A1] shadow-md active:scale-95"
          >
            <Droplets className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Bình tưới · Cất bình</span>
          </button>
        )}

        {/* Valley Terraforming Toggle Button ("Quy hoạch") */}
        {!phoneOpen && !backpackOpen && worldMap === 'valley' && !inHouse && (
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setTerraformMode((prev) => {
                const next = !prev;
                if (next) {
                  setFarmTrayMode(null);
                  setPlacingNectarBush(false);
                }
                return next;
              });
            }}
            className={`flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-[11px] font-extrabold shadow-md active:scale-95 ${
              terraformMode
                ? 'border-[#C87442] bg-[#FFF1E6] text-[#9E4E24]'
                : 'border-[#7CC79D] bg-[#FFFDF8] text-[#2D6A4A]'
            }`}
          >
            <Paintbrush className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {terraformMode ? 'Đang quy hoạch' : 'Lát đường & Cầu'}
            </span>
          </button>
        )}

        {/* In-House Controls (only shown when inside 3D house!) */}
        {!phoneOpen && worldMap === 'valley' && inHouse && (
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setHouseToolsOpen((prev) => !prev);
                }}
                className={`flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-[11px] font-extrabold shadow-md active:scale-95 ${
                  houseToolsOpen || editFurnitureMode
                    ? 'border-[#C87442] bg-[#FFF1E6] text-[#9E4E24]'
                    : 'border-[#D9C6A8] bg-[#FFFDF8] text-[#4B3F35]'
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>Nhà &amp; Đèn</span>
              </button>
            </div>

            {houseToolsOpen && (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setEditFurnitureMode(false);
                    setSelectedFurnitureId(null);
                    setActiveDisplayFurnitureId(null);
                    setFurnitureModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#D9824C] bg-[#FFF7EF] px-3 py-1.5 text-[11px] font-extrabold text-[#8A4A24] shadow-md active:scale-95"
                >
                  <Armchair className="h-3.5 w-3.5" />
                  <span>Tủ nội thất</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleHouseLights}
                  className={`flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-[11px] font-extrabold shadow-md active:scale-95 ${
                    townState.houseLightsOn
                      ? 'border-[#E6B84C] bg-[#FFF8DB] text-[#8C6214]'
                      : 'border-[#B8B0A4] bg-[#EFECE6] text-[#5C544B]'
                  }`}
                >
                  {townState.houseLightsOn ? (
                    <Lightbulb className="h-3.5 w-3.5" />
                  ) : (
                    <LightbulbOff className="h-3.5 w-3.5" />
                  )}
                  <span>{townState.houseLightsOn ? 'Tắt đèn' : 'Bật đèn'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleEditFurniture}
                  className={`flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-[11px] font-extrabold shadow-md active:scale-95 ${
                    editFurnitureMode
                      ? 'border-[#469B6C] bg-[#E8F7EE] text-[#236544]'
                      : 'border-[#C89B6E] bg-[#FFFDF8] text-[#6B4A2E]'
                  }`}
                >
                  {editFurnitureMode ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Move className="h-3.5 w-3.5" />
                  )}
                  <span>{editFurnitureMode ? 'Xong' : 'Di chuyển'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Starter Gathering Guide (Dismissible 2-step tip for Wood & Stone tools) */}
      {!townState.gatherGuideDismissed && !phoneOpen && !backpackOpen && !activeTownNpcId && (
        <div className="fixed left-3 top-3 z-20 w-[min(250px,calc(100vw-116px))] rounded-2xl border-2 border-[#A8D5BA] bg-[#FFFDF7]/95 p-2.5 shadow-md sm:left-5 sm:top-5">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-[11px] font-extrabold text-[#2B6E4A]">
              Chặt gỗ & Cuốc đá
            </p>
            <button
              type="button"
              onClick={() =>
                setTownState((prev) => ({ ...prev, gatherGuideDismissed: true }))
              }
              aria-label="Đóng hướng dẫn"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF6F0] text-[#5A4E43] hover:bg-[#DCECE1]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-1 text-[10.5px] font-medium leading-snug text-[#4B3F35]">
            Mở <b>Túi đồ → Trang bị</b> chọn <b>Rìu gỗ / Cuốc gỗ</b> rồi lại gần cây hoặc đá để thu thập (cây và đá không mất)!
          </p>
          <button
            type="button"
            onClick={() => {
              setBackpackTab('equip');
              setBackpackOpen(true);
            }}
            className="mt-1.5 rounded-lg bg-[#469B6C] px-2.5 py-1 text-[10.5px] font-extrabold text-white active:scale-95"
          >
            Chọn công cụ
          </button>
        </div>
      )}

      {/* Floating Harvest / Pickup Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-full border-2 border-[#D9C7AC] bg-[#FFFDF7]/95 px-3.5 py-1.5 text-xs font-extrabold text-[#2D2620] shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Urgent Fishing Bite Reaction Banner */}
      {fishingPhase === 'biting' &&
        !caughtFish &&
        !caughtBug &&
        !phoneOpen &&
        !backpackOpen &&
        !activeTownNpcId && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerFishingAction();
            }}
            className="fixed bottom-28 left-1/2 z-30 flex -translate-x-1/2 animate-bounce items-center gap-2 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-2 text-sm font-extrabold text-[#92400E] shadow-xl active:scale-95"
          >
            <Fish className="h-4 w-4 text-[#D97706]" />
            <span>Cá cắn câu! Bấm Kéo ngay!</span>
          </button>
        )}

      {/* On-Screen Broken Rod / Net Repair Prompt */}
      {repairPromptToolId &&
        !phoneOpen &&
        !backpackOpen &&
        !activeTownNpcId &&
        (() => {
          const brokenDef = getToolDef(repairPromptToolId);
          const woodCount = townState.inventory.mat_wood ?? 0;
          const stoneCount = townState.inventory.mat_stone ?? 0;
          const canAfford =
            woodCount >= TOOL_REPAIR_COST.wood &&
            stoneCount >= TOOL_REPAIR_COST.stone;
          return (
            <section
              aria-label="Sửa dụng cụ bị hỏng"
              className="fixed bottom-24 left-1/2 z-30 w-[min(310px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border-2 border-[#D97706] bg-[#FFFDF7] p-3.5 shadow-xl sm:bottom-8"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E5D7C3] bg-[#F7EFE2]">
                  <Item3DIcon itemId={repairPromptToolId} className="h-10 w-10" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-sm font-extrabold text-[#2D2620]">
                      {brokenDef.name} đã hỏng!
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRepairPromptToolId(null)}
                      aria-label="Đóng thông báo sửa"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] hover:bg-[#EAE0CE]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#5C4E41]">
                    Sửa ngay trên màn hình để tiếp tục dùng (hiện có {woodCount} Gỗ · {stoneCount} Đá).
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleRepairTool(repairPromptToolId)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold shadow-sm transition-transform ${
                    canAfford
                      ? 'bg-[#D97706] text-white hover:bg-[#B45309] active:scale-95'
                      : 'cursor-not-allowed bg-[#E5DAC7] text-[#8B7D6B]'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>
                    Sửa ngay • {TOOL_REPAIR_COST.wood} Gỗ + {TOOL_REPAIR_COST.stone} Đá
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRepairPromptToolId(null)}
                  className="rounded-xl border border-[#D9CCB8] bg-[#FAF4E8] px-3 py-2 text-xs font-bold text-[#4B3F35] hover:bg-[#F2E7D4] active:scale-95"
                >
                  Để sau
                </button>
              </div>
            </section>
          );
        })()}

      {/* Floating Held-Item Showcase Bar (fish, bug, dish, or crop) */}
      {heldShowcaseCritter &&
        !phoneOpen &&
        !backpackOpen &&
        !kitchenModalOpen &&
        !farmerModalOpen &&
        !activeAnimalModal &&
        !activeTownNpcId &&
        !caughtFish &&
        !caughtBug &&
        !caughtSea &&
        !repairPromptToolId &&
        (() => {
          const isDish = heldShowcaseCritter.kind === 'dish';
          const isCrop = heldShowcaseCritter.kind === 'crop';
          const isMushroom = heldShowcaseCritter.kind === 'mushroom';
          const isFossil = heldShowcaseCritter.kind === 'fossil';
          const isSea = heldShowcaseCritter.kind === 'sea';
          const cocoMeal = isDish
            ? getRestaurantMealById(heldShowcaseCritter.id)
            : undefined;
          const heldName = isDish
            ? cocoMeal?.name ??
              getKitchenRecipe(heldShowcaseCritter.id)?.name ??
              getMushroomSoupDef(heldShowcaseCritter.id)?.name ??
              getItemDisplayName(heldShowcaseCritter.id)
            : isFossil
              ? getItemDisplayName(heldShowcaseCritter.id)
              : isCrop
                ? getCropById(heldShowcaseCritter.id)?.harvestName ??
                  heldShowcaseCritter.id
                : isMushroom
                  ? getMushroomDef(heldShowcaseCritter.id).name
                  : isSea
                    ? getSeaDef(heldShowcaseCritter.id).name
                    : heldShowcaseCritter.kind === 'fish'
                      ? getFishDef(heldShowcaseCritter.id).name
                      : getBugDef(heldShowcaseCritter.id).name;
          return (
            <div className="fixed bottom-24 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-[#7CC79D] bg-[#FFFDF7]/95 px-3 py-1.5 shadow-lg sm:bottom-6">
              <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold text-[#2D2620]">
                {isDish ? (
                  <UtensilsCrossed className="h-3.5 w-3.5 text-[#C25E3A]" />
                ) : isFossil ? (
                  <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
                ) : isCrop ? (
                  <Sprout className="h-3.5 w-3.5 text-[#4E9653]" />
                ) : isMushroom ? (
                  <Sparkles className="h-3.5 w-3.5 text-[#D9534F]" />
                ) : isSea ? (
                  <Waves className="h-3.5 w-3.5 text-[#0E7490]" />
                ) : heldShowcaseCritter.kind === 'fish' ? (
                  <Fish className="h-3.5 w-3.5 text-[#2B82A6]" />
                ) : (
                  <Bug className="h-3.5 w-3.5 text-[#2B7A57]" />
                )}
                <span>
                  {heldShowcaseCritter.carryMode === 'hug' ? 'Ôm 2 tay: ' : 'Đang cầm: '}
                  {heldName}
                </span>
              </span>
              {isDish && (
                <button
                  type="button"
                  onClick={() => handleEatDish(heldShowcaseCritter.id)}
                  className="whitespace-nowrap rounded-lg bg-[#D97706] px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-[#B45309] active:scale-95"
                >
                  {cocoMeal ? `Ăn ngay (+${cocoMeal.energyGain}%)` : 'Ăn ngay'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setHeldShowcaseCritter(null);
                  showToast(cocoMeal ? 'Đã bỏ món ăn.' : 'Đã cất.');
                }}
                className="whitespace-nowrap rounded-lg bg-[#F5EDE0] px-2.5 py-1 text-[11px] font-extrabold text-[#5A4E43] hover:bg-[#EAE0CE] active:scale-95"
              >
                {cocoMeal ? 'Bỏ đi' : 'Cất'}
              </button>
            </div>
          );
        })()}

      {/* Mobile / Touch Virtual Joystick (bottom-left corner) */}
      <div className="fixed bottom-5 left-4 z-10 sm:left-6">
        <TouchJoystick
          moveInputRef={moveInputRef}
          visible={fishingPhase !== 'caught' && !caughtFish && !caughtBug && !caughtSea}
        />
      </div>

      {/* Floating Seat Buttons (Hilltop cushions, Restaurant chairs, and Lower Island Garden Swing) */}
      <div
        style={{
          opacity:
            nearPicnic && activePicnicSeat === null && !phoneOpen && picnicSeats.length > 0
              ? 1
              : 0,
        }}
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-150"
      >
        {picnicSeats.map((seat, idx) => {
          const showSeatButtons =
            nearPicnic && activePicnicSeat === null && !phoneOpen && picnicSeats.length > 0;
          return (
            <button
              key={seat.id}
              ref={(el) => {
                seatButtonRefs.current[idx] = el;
              }}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setSelectedPicnicSeat(seat.id);
                setPicnicSeatSignal((n) => n + 1);
                if ((ONSEN_SEAT_IDS as readonly number[]).includes(seat.id)) {
                  setEnergy((e) => Math.min(100, e + 3));
                  setHappiness((h) => Math.min(100, h + 3));
                  soundFX.splash();
                  showToast('Ngâm mình tại Suối Nước Nóng Trên Đỉnh Mây — hồi dần cả Thể lực lẫn Vui vẻ!');
                } else if (seat.id === SWING_SEAT_ID) {
                  setHappiness((h) => Math.min(100, h + 4));
                  showToast('Đu đưa xích đu thật sảng khoái! (+Vui vẻ)');
                } else if (seat.id === FERRIS_SEAT_ID) {
                  setHappiness((h) => Math.min(100, h + 5));
                  playCraftSound();
                  showToast('Ngắm toàn cảnh Đảo Mây trên Đu Quay Mây! (+5% Vui vẻ)');
                } else if ((SPRING_HORSE_SEAT_IDS as readonly number[]).includes(seat.id)) {
                  setHappiness((h) => Math.min(100, h + 3));
                  showToast(`Cưỡi ${seat.label} nhún nhảy thật vui! (+Vui vẻ)`);
                } else {
                  setHappiness((h) => Math.min(100, h + 1));
                }
              }}
              style={{
                borderColor: seat.color,
                pointerEvents: showSeatButtons ? 'auto' : 'none',
              }}
              className="fixed left-0 top-0 flex flex-col items-center rounded-xl border-2 bg-[#FFFDF7]/95 px-2.5 py-1 text-[11px] font-extrabold text-[#4B3F35] shadow-md active:scale-95"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#4B3F35]/25"
                  style={{ backgroundColor: seat.color }}
                />
                <span>{seat.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Jacob Brown Bear NPC Interaction Panel (triggered by tapping Jacob's body up close) */}
      {jacobOpen && nearJacob && !phoneOpen && (() => {
        const fishCount = townState.fishBasket.length;
        const bugCount = townState.bugBasket.length;
        const seaCount = townState.seaBasket.length;
        const totalCritters = fishCount + bugCount + seaCount;
        const fishList = [...townState.fishBasket].reverse();
        const bugList = [...townState.bugBasket].reverse();
        const seaList = [...townState.seaBasket].reverse();
        const totalFishXu = townState.fishBasket.reduce((s, f) => s + (f.xuValue || 1), 0);
        const totalBugXu = townState.bugBasket.reduce((s, b) => s + (b.xuValue || 1), 0);
        const totalSeaXu = townState.seaBasket.reduce((s, item) => s + (item.xuValue || 1), 0);
        const totalCritterXu = totalFishXu + totalBugXu + totalSeaXu;

        const handleSellOneFish = (entry: CaughtFishEntry) => {
          const price = entry.xuValue || 1;
          const remainingSame = townState.fishBasket.filter(
            (f) => f.uid !== entry.uid && f.fishId === entry.fishId,
          ).length;
          setTownState((prev) => {
            const next: TownPlayerState = {
              ...prev,
              xuMay: prev.xuMay + price,
              fishBasket: prev.fishBasket.filter((f) => f.uid !== entry.uid),
            };
            return applyDailyQuestProgress(next, 'earn_xu', price);
          });
          if (
            remainingSame === 0 &&
            heldShowcaseCritter?.kind === 'fish' &&
            heldShowcaseCritter.id === entry.fishId
          ) {
            setHeldShowcaseCritter(null);
          }
          soundFX.tap();
          setJacobWaveSignal((n) => n + 1);
          setJacobMessage(
            `Cảm ơn bạn đã bán ${getFishDef(entry.fishId).name}! Chú gửi bạn +${price} Xu nhé.`,
          );
        };

        const handleSellOneBug = (entry: CaughtBugEntry) => {
          const price = entry.xuValue || 1;
          const remainingSame = townState.bugBasket.filter(
            (b) => b.uid !== entry.uid && b.bugId === entry.bugId,
          ).length;
          setTownState((prev) => {
            const next: TownPlayerState = {
              ...prev,
              xuMay: prev.xuMay + price,
              bugBasket: prev.bugBasket.filter((b) => b.uid !== entry.uid),
            };
            return applyDailyQuestProgress(next, 'earn_xu', price);
          });
          if (
            remainingSame === 0 &&
            heldShowcaseCritter?.kind === 'bug' &&
            heldShowcaseCritter.id === entry.bugId
          ) {
            setHeldShowcaseCritter(null);
          }
          soundFX.tap();
          setJacobWaveSignal((n) => n + 1);
          setJacobMessage(
            `Cảm ơn bạn đã bán ${getBugDef(entry.bugId).name}! Chú gửi bạn +${price} Xu nhé.`,
          );
        };

        const handleSellOneSea = (entry: CaughtSeaEntry) => {
          const price = entry.xuValue || 1;
          const remainingSame = townState.seaBasket.filter(
            (item) => item.uid !== entry.uid && item.seaId === entry.seaId,
          ).length;
          setTownState((prev) => {
            const next: TownPlayerState = {
              ...prev,
              xuMay: prev.xuMay + price,
              seaBasket: prev.seaBasket.filter((item) => item.uid !== entry.uid),
            };
            return applyDailyQuestProgress(next, 'earn_xu', price);
          });
          if (
            remainingSame === 0 &&
            heldShowcaseCritter?.kind === 'sea' &&
            heldShowcaseCritter.id === entry.seaId
          ) {
            setHeldShowcaseCritter(null);
          }
          soundFX.tap();
          setJacobWaveSignal((n) => n + 1);
          setJacobMessage(
            `Cảm ơn bạn đã bán ${getSeaDef(entry.seaId).name}! Chú gửi bạn +${price} Xu nhé.`,
          );
        };

        const handleSellAllCritters = () => {
          if (totalCritters <= 0) return;
          const countSold = totalCritters;
          const earn = totalCritterXu;
          setTownState((prev) => {
            const next: TownPlayerState = {
              ...prev,
              xuMay: prev.xuMay + earn,
              fishBasket: [],
              bugBasket: [],
              seaBasket: [],
            };
            return applyDailyQuestProgress(next, 'earn_xu', earn);
          });
          if (
            heldShowcaseCritter &&
            (heldShowcaseCritter.kind === 'fish' ||
              heldShowcaseCritter.kind === 'bug' ||
              heldShowcaseCritter.kind === 'sea')
          ) {
            setHeldShowcaseCritter(null);
          }
          soundFX.sparkle();
          setJacobWaveSignal((n) => n + 1);
          setJacobMessage(
            `Tuyệt vời! Chú đã thu mua hết ${countSold} sinh vật và gửi bạn +${earn} Xu.`,
          );
        };

        return (
          <section
            aria-label="Trò chuyện & Thu mua với Jacob"
            className="fixed bottom-24 left-1/2 z-20 flex max-h-[min(82dvh,560px)] w-[min(460px,calc(100vw-20px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border-2 border-[#C89B6E] bg-[#FFFDF7] p-3 shadow-xl sm:bottom-6"
          >
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#7C4B2C] text-xs font-extrabold text-[#FFF6EB]">
                  J
                </span>
                <div>
                  <h2 className="font-display text-xs font-extrabold leading-tight text-[#2D2620]">
                    Jacob • Thu mua Cá, Bọ &amp; Biển
                  </h2>
                  <p className="text-[10px] font-semibold text-[#7A6350]">
                    Gấu nâu tuần đảo • Giá theo độ hiếm &amp; cân nặng
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E5CFA4] bg-[#FFF4DC] px-2 py-0.5 text-[11px] font-extrabold text-[#945B12] tabular-nums">
                  <Coins className="h-3 w-3 text-[#D97706]" />
                  {townState.xuMay} Xu
                </span>
                <button
                  type="button"
                  onClick={() => setJacobOpen(false)}
                  aria-label="Đóng hội thoại Jacob"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] hover:bg-[#EAE0CE] active:scale-95"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mb-2 shrink-0 rounded-xl bg-[#F7EFE2] px-2.5 py-1.5 text-[11.5px] font-medium leading-snug text-[#3B3128]">
              {jacobMessage}
            </p>

            <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-t border-[#ECE1CE] pt-2">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['all', `Tất cả (${totalCritters})`],
                    ['fish', `Cá (${fishCount})`],
                    ['bug', `Bọ (${bugCount})`],
                    ['sea', `Biển (${seaCount})`],
                  ] as const
                ).map(([tabKey, label]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setJacobCritterTab(tabKey)}
                    className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold transition-colors active:scale-95 ${
                      jacobCritterTab === tabKey
                        ? 'bg-[#7C4B2C] text-white'
                        : 'border border-[#E3D5BF] bg-[#FAF4E8] text-[#5A4E43]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {totalCritters > 0 && (
                <button
                  type="button"
                  onClick={handleSellAllCritters}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#D97706] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-sm active:scale-95"
                >
                  <Coins className="h-3 w-3" />
                  <span>Bán tất cả (+{totalCritterXu} Xu)</span>
                </button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
              {(jacobCritterTab === 'all' && totalCritters === 0) ||
              (jacobCritterTab === 'fish' && fishCount === 0) ||
              (jacobCritterTab === 'bug' && bugCount === 0) ||
              (jacobCritterTab === 'sea' && seaCount === 0) ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2D4BE] bg-[#FAF5EB] px-3 py-5 text-center">
                  <div className="mb-1 flex items-center gap-1.5 text-[#9C866E]">
                    <Fish className="h-4 w-4" />
                    <Bug className="h-4 w-4" />
                    <Waves className="h-4 w-4" />
                  </div>
                  <p className="text-[11px] font-bold text-[#7A6350]">
                    {jacobCritterTab === 'fish'
                      ? 'Trong giỏ chưa có cá để bán.'
                      : jacobCritterTab === 'bug'
                        ? 'Trong giỏ chưa có côn trùng để bán.'
                        : jacobCritterTab === 'sea'
                          ? 'Chưa có sinh vật biển nào. Hãy lên Thuyền Mây sang Đảo San Hô lặn bắt nhé!'
                          : 'Giỏ sinh vật đang trống. Hãy đi câu cá, bắt côn trùng hoặc lặn biển nhé!'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {(jacobCritterTab === 'all' || jacobCritterTab === 'fish') &&
                    fishList.map((entry) => {
                      const def = getFishDef(entry.fishId);
                      const price = entry.xuValue || 1;
                      return (
                        <div
                          key={entry.uid}
                          className="relative flex flex-col items-center justify-between rounded-xl border border-[#CFE3EE] bg-[#F4FAFD] p-1.5 text-center"
                        >
                          {def.rarity === 'rare' && (
                            <span className="absolute right-1 top-1 rounded bg-[#D97706] px-1 py-[1px] text-[8px] font-black text-white">
                              Hiếm
                            </span>
                          )}
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/90">
                            <Item3DIcon itemId={entry.fishId} className="h-8 w-8" />
                          </div>
                          <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold text-[#1E3B4D]">
                            {def.name}
                          </span>
                          <span className="text-[9px] font-semibold text-[#5C7A8C] tabular-nums">
                            {entry.weightKg.toFixed(2)} kg
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSellOneFish(entry)}
                            className="mt-1 w-full rounded-md bg-[#2B82A6] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                          >
                            Bán +{price} Xu
                          </button>
                        </div>
                      );
                    })}

                  {(jacobCritterTab === 'all' || jacobCritterTab === 'bug') &&
                    bugList.map((entry) => {
                      const def = getBugDef(entry.bugId);
                      const price = entry.xuValue || 1;
                      return (
                        <div
                          key={entry.uid}
                          className="relative flex flex-col items-center justify-between rounded-xl border border-[#CBE6D6] bg-[#F3FBF6] p-1.5 text-center"
                        >
                          {def.rarity === 'rare' && (
                            <span className="absolute right-1 top-1 rounded bg-[#D97706] px-1 py-[1px] text-[8px] font-black text-white">
                              Hiếm
                            </span>
                          )}
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/90">
                            <Item3DIcon itemId={entry.bugId} className="h-8 w-8" />
                          </div>
                          <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold text-[#1E4631]">
                            {def.name}
                          </span>
                          <span className="text-[9px] font-semibold text-[#537863] tabular-nums">
                            {entry.weightKg.toFixed(2)} kg
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSellOneBug(entry)}
                            className="mt-1 w-full rounded-md bg-[#2B7A57] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                          >
                            Bán +{price} Xu
                          </button>
                        </div>
                      );
                    })}

                  {(jacobCritterTab === 'all' || jacobCritterTab === 'sea') &&
                    seaList.map((entry) => {
                      const def = getSeaDef(entry.seaId);
                      const price = entry.xuValue || 1;
                      return (
                        <div
                          key={entry.uid}
                          className="relative flex flex-col items-center justify-between rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-1.5 text-center"
                        >
                          {def.rarity === 'rare' && (
                            <span className="absolute right-1 top-1 rounded bg-[#D97706] px-1 py-[1px] text-[8px] font-black text-white">
                              Hiếm
                            </span>
                          )}
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/90">
                            <Item3DIcon itemId={entry.seaId} className="h-8 w-8" />
                          </div>
                          <span className="mt-1 line-clamp-1 w-full text-[10px] font-extrabold text-[#155E75]">
                            {def.name}
                          </span>
                          <span className="text-[9px] font-semibold text-[#0E7490] tabular-nums">
                            {entry.weightKg.toFixed(2)} kg
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSellOneSea(entry)}
                            className="mt-1 w-full rounded-md bg-[#0E7490] py-0.5 text-[9.5px] font-extrabold text-white active:scale-95"
                          >
                            Bán +{price} Xu
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* Town Square Dynamic Daily Quest Board Modal */}
      {questBoardOpen && nearQuestBoard && !phoneOpen && (() => {
        const quests = townState.dailyQuests ?? [];
        const completedCount = quests.filter((q) => q.progress >= q.target).length;
        const allDone = quests.length > 0 && completedCount === quests.length;

        return (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-[#231910]/40 p-3 backdrop-blur-[1px]"
            onPointerDown={() => setQuestBoardOpen(false)}
          >
            <section
              aria-label="Bảng nhiệm vụ hằng ngày"
              onPointerDown={(e) => e.stopPropagation()}
              className="flex max-h-[min(86dvh,540px)] w-[min(430px,calc(100vw-20px))] flex-col overflow-hidden rounded-3xl border-[3px] border-[#D99B4E] bg-[#FFFDF7] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EEDCC3] bg-gradient-to-r from-[#C87D2E] to-[#E39A42] px-4 py-2.5 text-white">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                    <ScrollText className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-extrabold leading-tight">
                      Bảng Nhiệm Vụ Ngày
                    </h2>
                    <p className="text-[10.5px] font-semibold text-[#FFF4E0]">
                      Hoàn thành {completedCount}/{quests.length} hoạt động hôm nay
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF6DC] px-2 py-0.5 text-[11px] font-extrabold text-[#92540F] tabular-nums">
                    <Coins className="h-3 w-3 text-[#D97706]" />
                    {townState.xuMay} Xu
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuestBoardOpen(false)}
                    aria-label="Đóng bảng nhiệm vụ"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {quests.map((q) => {
                  const done = q.progress >= q.target;
                  const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border p-2.5 transition-colors ${
                        q.claimed
                          ? 'border-[#C7E6D2] bg-[#F1FAF4]'
                          : done
                            ? 'border-[#F2B74B] bg-[#FFF9EB]'
                            : 'border-[#EAE0CE] bg-[#FAF4E8]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-[#2D2620]">
                            {q.title}
                          </p>
                          <p className="mt-0.5 text-[10px] font-medium text-[#7A6350]">
                            {q.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!done || q.claimed}
                          onClick={() => handleClaimDailyQuest(q.id)}
                          className={`shrink-0 rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums transition-transform ${
                            q.claimed
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : done
                                ? 'bg-[#D97706] text-white shadow-xs hover:bg-[#B45309] active:scale-95'
                                : 'bg-[#E5DAC7] text-[#7D6C5B]'
                          }`}
                        >
                          {q.claimed ? 'Đã nhận' : done ? `Nhận +${q.rewardXu} Xu` : `+${q.rewardXu} Xu`}
                        </button>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E6DAC6]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              done ? 'bg-[#2B8A5E]' : 'bg-[#E39A42]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-extrabold tabular-nums text-[#5A4E43]">
                          {q.progress}/{q.target}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#EEDCC3] bg-[#FAF4E8] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Gift className="h-4.5 w-4.5 shrink-0 text-[#D97706]" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#3B2C1E]">
                        Thưởng hoàn thành tất cả
                      </p>
                      <p className="text-[10px] font-medium text-[#7A6350]">
                        Hoàn tất đủ {quests.length} nhiệm vụ ngày để nhận thêm Xu
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!allDone || townState.dailyQuestBonusClaimed}
                    onClick={handleClaimDailyQuestBonus}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold tabular-nums transition-transform ${
                      townState.dailyQuestBonusClaimed
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : allDone
                          ? 'animate-pulse bg-[#2B8A5E] text-white shadow-sm hover:bg-[#23714D] active:scale-95'
                          : 'bg-[#E5DAC7] text-[#8C7B6B]'
                    }`}
                  >
                    {townState.dailyQuestBonusClaimed
                      ? 'Đã nhận thưởng'
                      : allDone
                        ? `Nhận +${DAILY_QUEST_ALL_BONUS_XU} Xu`
                        : `+${DAILY_QUEST_ALL_BONUS_XU} Xu`}
                  </button>
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      {/* Cave Mining Guide Signpost Modal */}
      {caveGuideOpen && nearCaveSign && inCave && !phoneOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/45 p-4"
          onPointerDown={() => setCaveGuideOpen(false)}
        >
          <section
            aria-label="Hướng dẫn đào quặng hang động"
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] overflow-hidden rounded-3xl border-[3px] border-[#38BDF8] bg-[#FFFDF7] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5DAC7] bg-[#F0F9FF] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0284C7] text-white">
                  <Pickaxe className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-extrabold leading-tight text-[#1E293B]">
                    Cẩm Nang Đào Quặng Hang Động
                  </h2>
                  <p className="text-[11px] font-semibold text-[#475569]">
                    Khoáng sản, bọ sáng & hồ nước ngầm
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCaveGuideOpen(false)}
                aria-label="Đóng hướng dẫn hang động"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E2E8F0] text-[#334155] hover:bg-[#CBD5E1] active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 p-4 text-xs leading-relaxed text-[#334155]">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                <p className="font-extrabold text-[#0F172A]">
                  1. Cuốc Thường & Cuốc Đá
                </p>
                <p className="mt-0.5 text-[11.5px]">
                  Đào các tảng đá lởm chởm trong hang sẽ rớt{' '}
                  <span className="font-bold text-[#475569]">Đá</span>,{' '}
                  <span className="font-bold text-[#7C3AED]">Vỏ Ốc Hóa Thạch</span> và{' '}
                  <span className="font-bold text-[#7C3AED]">Vỏ Sò Hóa Thạch</span> với tỉ lệ ngang nhau, kèm thêm{' '}
                  <span className="font-bold text-[#B45309]">Quặng Sắt</span>.
                </p>
              </div>

              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-2.5">
                <p className="font-extrabold text-[#92400E]">
                  2. Cuốc Sắt & Cuốc Vàng (Rèn tại Bruno)
                </p>
                <p className="mt-0.5 text-[11.5px]">
                  Dùng <span className="font-bold">Quặng Sắt + Gỗ</span> tại Xưởng Rèn Bruno để chế Cuốc/Rìu/Cuốc vườn Sắt bền hơn. Cầm{' '}
                  <span className="font-bold text-[#B45309]">Cuốc Sắt</span> (hoặc{' '}
                  <span className="font-bold text-[#D97706]">Cuốc Vàng</span>) mới đào được{' '}
                  <span className="font-bold text-[#D97706]">Quặng Vàng</span> và{' '}
                  <span className="font-bold text-[#0284C7]">Kim Cương</span>!
                </p>
              </div>

              <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-2.5">
                <p className="font-extrabold text-[#0369A1]">
                  3. Sinh vật & thực vật lạ thần tiên
                </p>
                <p className="mt-0.5 text-[11.5px]">
                  Hãy mang theo <span className="font-bold">Vợt bắt bọ</span> và{' '}
                  <span className="font-bold">Cần câu</span> để bắt các loài bọ phát sáng quanh những khóm thực vật lạ và câu cá dạ quang tại hồ nước ngầm nhé! (Đá trên đảo chỉ cho Đá khoáng; quặng hiếm chỉ có trong hang!)
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Coral Island Dock Guide Signpost Card (auto-shows only when walking near the wooden signboard) */}
      {worldMap === 'coral' &&
        nearbyDockGuide &&
        !divingState.isDiving &&
        !phoneOpen &&
        !backpackOpen &&
        !cloudBoatModalOpen &&
        !caughtFish &&
        !caughtBug &&
        !caughtSea && (
          <div className="pointer-events-none fixed left-1/2 top-16 z-20 w-[92vw] max-w-[332px] -translate-x-1/2 sm:top-20">
            <div className="rounded-2xl border-2 border-[#0891B2] bg-[#FFFDF7] px-3.5 py-2.5 shadow-xl">
              <div className="flex items-center gap-2 border-b border-[#E5DAC7] pb-1.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0E7490] text-white">
                  <Waves className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-display text-xs font-extrabold leading-tight text-[#155E75]">
                    Bảng Hướng Dẫn Đảo San Hô
                  </p>
                  <p className="text-[10px] font-semibold text-[#5C4E41]">
                    Dùng đúng dụng cụ cho từng loài nhé!
                  </p>
                </div>
              </div>
              <div className="mt-2 space-y-1.5 text-[11px] leading-snug text-[#3B3128]">
                <div className="flex items-start gap-1.5">
                  <Fish className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                  <p>
                    <span className="font-extrabold text-[#0369A1]">Cần câu:</span> Đứng trên bãi cát hoặc cầu gỗ để câu cá hề, sứa biển, bạch tuộc, mực, cá heo, cá voi.
                  </p>
                </div>
                <div className="flex items-start gap-1.5">
                  <Scissors className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                  <p>
                    <span className="font-extrabold text-[#0F766E]">Kẹp biển:</span> Bắt còng, dã tràng, nghêu, ghẹ, tôm tít, nhum, sao biển &amp; san hô trên bãi cát và đáy biển (đi nhẹ tránh giật mình!).
                  </p>
                </div>
                <div className="flex items-start gap-1.5">
                  <ArrowDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E7490]" />
                  <p>
                    <span className="font-extrabold text-[#155E75]">Lặn biển &amp; Dừa:</span> Đi xuống nước rồi bấm <span className="font-bold">Lặn xuống</span> để ngắm Long Cung, hoặc lại gần cây dừa hái trái dừa tươi!
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Campfire Soup Pot Modal (Free soup + 7 Mushroom Soup Recipes) */}
      <SoupPotModal
        open={soupPotOpen && nearSoupPot && !inCave && worldMap === 'island' && !phoneOpen}
        onClose={() => setSoupPotOpen(false)}
        inventory={townState.inventory}
        dishInventory={townState.dishInventory}
        soupCooldownLeftSec={soupCooldownRemaining}
        energy={energy}
        happiness={happiness}
        onDrinkCampfireSoup={handleDrinkCampfireSoup}
        onCookMushroomSoup={handleCookMushroomSoup}
        onEatMushroomSoup={handleEatDish}
      />

      {/* West Park: Fossil Appraisal Center Modal (Coming Soon Gift Exchange) */}
      {fossilCenterModalOpen &&
        westParkProx.nearFossilCenter &&
        !inCave &&
        worldMap === 'island' &&
        !phoneOpen && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-[#1E1B4B]/40 p-4"
            onPointerDown={() => setFossilCenterModalOpen(false)}
          >
            <section
              aria-label="Trung tâm Giám định Hóa thạch"
              onPointerDown={(e) => e.stopPropagation()}
              className="w-full max-w-[360px] overflow-hidden rounded-3xl border-[3px] border-[#8B5CF6] bg-[#FFFDF7] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EDE9FE] bg-[#F5F3FF] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7C3AED] text-white">
                    <Sparkles className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-extrabold leading-tight text-[#2E1065]">
                      Trung Tâm Giám Định Hóa Thạch
                    </h2>
                    <p className="text-[11px] font-semibold text-[#6D28D9]">
                      Đổi quà từ kho báu hang động • Coming Soon
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFossilCenterModalOpen(false)}
                  aria-label="Đóng trung tâm hóa thạch"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EDE9FE] text-[#4C1D95] hover:bg-[#DDD6FE] active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 p-4">
                <p className="rounded-2xl bg-[#F5F3FF] px-3 py-2.5 text-xs font-medium leading-relaxed text-[#4C1D95]">
                  Hãy mang theo Cuốc vào hang động để đào <b>Vỏ Ốc Hóa Thạch</b> & <b>Vỏ Sò Hóa Thạch</b>. Quầy giám định đổi quà đặc biệt sẽ mở cửa trong bản cập nhật tới!
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {(['mat_fossil_shell', 'mat_fossil_clam'] as const).map((fid) => {
                    const qty = townState.inventory[fid] ?? 0;
                    const holding =
                      heldShowcaseCritter?.kind === 'fossil' &&
                      heldShowcaseCritter.id === fid;
                    return (
                      <div
                        key={fid}
                        className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#DDD6FE] bg-[#FAF8FF] p-2.5 text-center"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-2xs">
                          <Item3DIcon itemId={fid} className="h-10 w-10" />
                        </div>
                        <span className="text-[11px] font-extrabold text-[#2D2620]">
                          {getItemDisplayName(fid)}
                        </span>
                        <span className="rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-[#5B21B6]">
                          Đang giữ: x{qty}
                        </span>
                        {qty > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setFossilCenterModalOpen(false);
                              handleHoldFossil(fid);
                            }}
                            className={`w-full rounded-xl py-1 text-[10px] font-extrabold active:scale-95 ${
                              holding
                                ? 'bg-[#E5E7EB] text-[#374151]'
                                : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                            }`}
                          >
                            {holding ? 'Cất xuống' : 'Cầm 3D'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#DDD6FE] bg-[#FAF5FF] py-2 text-[11px] font-extrabold text-[#6D28D9]">
                  <Gift className="h-3.5 w-3.5" />
                  <span>Tính năng Đổi Quà Hóa Thạch: Sắp ra mắt!</span>
                </div>
              </div>
            </section>
          </div>
        )}

      {/* West Park: Cloud Island Exhibition Gallery Modal (Coming Soon) */}
      {cloudGalleryModalOpen &&
        westParkProx.nearCloudGallery &&
        !inCave &&
        worldMap === 'island' &&
        !phoneOpen && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/40 p-4"
            onPointerDown={() => setCloudGalleryModalOpen(false)}
          >
            <section
              aria-label="Viện Trưng Bày Đảo Mây"
              onPointerDown={(e) => e.stopPropagation()}
              className="w-full max-w-[350px] overflow-hidden rounded-3xl border-[3px] border-[#38BDF8] bg-[#FFFDF7] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#BAE6FD] bg-[#F0F9FF] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0284C7] text-white">
                    <Cloud className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-extrabold leading-tight text-[#0C4A6E]">
                      Viện Trưng Bày Đảo Mây
                    </h2>
                    <p className="text-[11px] font-semibold text-[#0369A1]">
                      Kiến trúc Mái Đám Mây • Coming Soon
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCloudGalleryModalOpen(false)}
                  aria-label="Đóng viện trưng bày"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0369A1] hover:bg-[#BAE6FD] active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 p-4">
                <p className="rounded-2xl bg-[#F0F9FF] px-3 py-2.5 text-xs font-medium leading-relaxed text-[#0C4A6E]">
                  Phòng triển lãm mái đám mây bồng bềnh đang được trang hoàng để trưng bày các bộ sưu tập cá hiếm, bọ quý, thực vật đột biến và cổ vật của Đảo Mây!
                </p>
                <div className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#BAE6FD] bg-[#E0F2FE]/60 py-2.5 text-xs font-extrabold text-[#0284C7]">
                  <Sparkles className="h-4 w-4" />
                  <span>Khai trương trong bản cập nhật sắp tới!</span>
                </div>
              </div>
            </section>
          </div>
        )}

      {/* 9-Shop Interactive NPC Modal */}
      {activeTownNpcId && !phoneOpen && (
        <ShopNpcModal
          buildingId={activeTownNpcId}
          townState={townState}
          species={species}
          outfit={currentOutfit}
          happiness={happiness}
          onUpdateTownState={(updater) => setTownState((prev) => updater(prev))}
          onChangeOutfit={handleChangeOutfit}
          onAdjustStats={handleAdjustStats}
          onBuyRestaurantMeal={handleBuyRestaurantMeal}
          onWaveNpc={(id) =>
            setTownNpcWaveSignal((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }))
          }
          onCraftSuccess={() => recordQuest('craft_or_process', 1)}
          onPetCareSuccess={() => recordQuest('pet_care', 1)}
          onCareShopPet={(petName) => {
            const now = Date.now();
            if (now >= petCareCooldownUntilRef.current) {
              petCareCooldownUntilRef.current = now + 45_000;
              setHappiness((h) => Math.min(100, h + 5));
              recordQuest('pet_care', 1);
              return `Bé ${petName} vẫy đuôi thích thú! (+5% Vui vẻ)`;
            }
            const waitSec = Math.ceil((petCareCooldownUntilRef.current - now) / 1000);
            return `Bé ${petName} đang vui lắm rồi! Chờ ${waitSec}s để nhận thêm Vui vẻ nhé.`;
          }}
          onOpenEggsPhone={() => {
            setRequestedPhoneScreen((prev) => ({
              screen: 'eggs',
              seq: (prev?.seq ?? 0) + 1,
            }));
            setPhoneOpen(true);
          }}
          onClose={() => setActiveTownNpcId(null)}
        />
      )}

      {/* Monki Merchant Produce Cart Orders Modal */}
      <MonkiOrderModal
        open={monkiOpen && nearMonki && !phoneOpen}
        townState={townState}
        nowMs={monkiNowMs}
        onDeliverOrder={handleDeliverMonkiOrder}
        onTearOrder={handleTearMonkiOrder}
        onClaimMilestone={handleClaimMonkiMilestone}
        onClose={() => setMonkiOpen(false)}
      />

      {/* Interactive Animal Villager Modal */}
      {activeVillagerId && !phoneOpen && (
        <VillagerModal
          villager={getVillagerById(activeVillagerId) ?? null}
          friendship={townState.villagerFriendships?.[activeVillagerId]}
          inventory={townState.inventory}
          dishInventory={townState.dishInventory}
          onClose={() => setActiveVillagerId(null)}
          onTalk={handleTalkVillager}
          onGiveGift={handleGiveVillagerGift}
        />
      )}

      {/* Valley Wooden Bridge Style Selector Modal */}
      {bridgePickerOpen && worldMap === 'valley' && !inHouse && !phoneOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setBridgePickerOpen(false);
          }}
        >
          <section
            aria-label="Chọn mẫu cầu gỗ"
            className="w-full max-w-md overflow-hidden rounded-[26px] border-[3px] border-[#DFC9A6] bg-[#FFFDF7] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#8D5B34] px-4 py-3 text-white">
              <div>
                <h2 className="font-display text-base font-extrabold">
                  Đổi Mẫu Cầu Gỗ
                </h2>
                <p className="text-[11px] font-semibold text-white/85">
                  Đồng bộ trang trí cho cầu Thung Lũng & Đảo Mây
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBridgePickerOpen(false)}
                aria-label="Đóng chọn mẫu cầu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25 text-white hover:bg-white/35 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2">
              {BRIDGE_STYLE_SPECS.map((style) => {
                const selected = townState.valleyBridgeStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      handleSelectBridgeStyle(style.id);
                      setBridgePickerOpen(false);
                    }}
                    className={`flex flex-col items-start rounded-2xl border-2 p-3 text-left transition-colors active:scale-95 ${
                      selected
                        ? 'border-[#D97706] bg-[#FEF3C7]'
                        : 'border-[#E6DAC6] bg-[#FFFDF8] hover:bg-[#F8EFE2]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="h-4 w-8 rounded-md border border-black/10"
                        style={{ backgroundColor: style.accentColor }}
                      />
                      {selected && (
                        <span className="rounded-full bg-[#D97706] px-2 py-0.5 text-[9.5px] font-extrabold text-white">
                          Đang dùng
                        </span>
                      )}
                    </div>
                    <span className="mt-2 font-display text-xs font-extrabold text-[#2D2620]">
                      {style.name}
                    </span>
                    <span className="mt-0.5 text-[10.5px] leading-snug text-[#6E5C4A]">
                      {style.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Valley Farmhouse Bedroom Sleep Modal */}
      {homeSleepOpen && !phoneOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#1E2B38]/40 p-4"
          onPointerDown={() => setHomeSleepOpen(false)}
        >
          <section
            aria-label="Phòng ngủ nông trại"
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-[350px] overflow-hidden rounded-3xl border-[3px] border-[#4F6D9A] bg-[#FFFDF7] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#4F6D9A] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Moon className="h-4.5 w-4.5" />
                <div>
                  <h2 className="font-display text-sm font-extrabold leading-tight">
                    Phòng Ngủ Nông Trại
                  </h2>
                  <p className="text-[10.5px] font-semibold text-white/85">
                    Chiếc giường êm ấm bên hiên nhà
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHomeSleepOpen(false)}
                aria-label="Đóng phòng ngủ"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="rounded-2xl border border-[#DCE5F2] bg-[#F2F6FC] p-3">
                <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#2D3D57]">
                  <span>Năng lượng hiện tại</span>
                  <span className="tabular-nums">{energy}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#D7E2F0]">
                  <div
                    className="h-full rounded-full bg-[#469B6C] transition-all"
                    style={{ width: `${energy}%` }}
                  />
                </div>
              </div>

              <p className="text-center text-xs font-medium leading-relaxed text-[#5A4E43]">
                {energy <= 0 ? (
                  <>
                    Bạn đã kiệt sức! Đánh một giấc ngủ ngon trên giường để hồi đầy{' '}
                    <b>100% Năng lượng</b> nhé.
                  </>
                ) : (
                  <>
                    Chỉ có thể ngủ trên giường khi <b>Năng lượng về 0%</b>. Hiện còn{' '}
                    <b>{energy}%</b> — hãy dùng món ăn từ Bếp hoặc Quán ăn Coco nếu muốn hồi nhanh!
                  </>
                )}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={energy > 0}
                  onClick={handleSleepInBed}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-extrabold shadow-sm ${
                    energy <= 0
                      ? 'bg-[#4F6D9A] text-white hover:bg-[#3F5980] active:scale-95'
                      : 'cursor-not-allowed bg-[#D7E0EC] text-[#7D8BA0]'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>
                    {energy <= 0 ? 'Ngủ trên giường (100%)' : 'Cần về 0% mới ngủ được'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setHomeSleepOpen(false)}
                  className="rounded-2xl border border-[#DFD2BD] bg-[#FAF4E8] px-4 py-2.5 text-xs font-bold text-[#5A4E43] active:scale-95"
                >
                  Để sau
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Backpack & Equipment Modal */}
      <BackpackModal
        open={backpackOpen && !phoneOpen}
        activeTab={backpackTab}
        onChangeTab={setBackpackTab}
        onClose={() => setBackpackOpen(false)}
        townState={townState}
        onEquipTool={handleEquipTool}
        onRepairTool={handleRepairTool}
        onHoldDish={handleHoldDish}
        onHoldFossil={handleHoldFossil}
        heldFossilId={
          heldShowcaseCritter?.kind === 'fossil' ? heldShowcaseCritter.id : null
        }
        onEatDish={handleEatDish}
        onEatFruit={handleEatFruit}
      />

      {/* Standalone Valley Architecture Modals: Kitchen, Artisan, Feed Mill, Bác Tom Shop */}
      <ValleyKitchenModal
        open={kitchenModalOpen && !phoneOpen}
        onClose={() => setKitchenModalOpen(false)}
        townState={townState}
        valleyTimeNow={valleyTimeNow}
        onStartCookSlot={handleStartCookSlot}
        onCollectCookSlot={handleCollectCookSlot}
        onHoldDish={handleHoldDish}
        onEatDish={handleEatDish}
      />

      <ValleyArtisanModal
        open={artisanModalOpen && !phoneOpen}
        onClose={() => setArtisanModalOpen(false)}
        townState={townState}
        valleyTimeNow={valleyTimeNow}
        onStartArtisanSlot={handleStartArtisanSlot}
        onCollectArtisanSlot={handleCollectArtisanSlot}
      />

      <ValleyFeedMillModal
        open={feedMillModalOpen && !phoneOpen}
        onClose={() => setFeedMillModalOpen(false)}
        townState={townState}
        valleyTimeNow={valleyTimeNow}
        onStartFeedMillSlot={handleStartFeedMillSlot}
        onCollectFeedMillSlot={handleCollectFeedMillSlot}
      />

      <ValleyFarmerModal
        open={farmerModalOpen && !phoneOpen}
        onClose={() => setFarmerModalOpen(false)}
        townState={townState}
        onBuySeedPack={handleBuySeedPack}
        onBuyValleySupply={handleBuyValleySupply}
        onSellMutatedCrop={handleSellMutatedCrop}
        onSellAllMutatedCrops={handleSellAllMutatedCrops}
      />

      <ValleyAnimalModal
        animalKind={!phoneOpen ? activeAnimalModal : null}
        onClose={() => setActiveAnimalModal(null)}
        townState={townState}
        cowMilkReady={cowMilkReady}
        milkCooldownSec={milkCooldownSec}
        eggCooldownSec={eggCooldownSec}
        sheepWoolReady={sheepWoolReady}
        woolCooldownSec={woolCooldownSec}
        hiveHoneyReady={hiveHoneyReady}
        honeyCooldownSec={honeyCooldownSec}
        onCollectMilk={handleCollectMilk}
        onCollectEggs={handleCollectEggs}
        onShearSheep={handleShearSheep}
        onCollectHoney={handleCollectHoney}
        onFeedAnimalGroup={handleFeedAnimalGroup}
        onCureAnimalGroup={handleCureAnimalGroup}
        onStartPlaceBush={handleStartPlaceBush}
        onBuyNectarBush={handleBuyNectarBush}
      />

      {/* In-House Furniture Inventory Bag (ONLY inside house) */}
      {worldMap === 'valley' && inHouse && furnitureModalOpen && !phoneOpen && (
        <FurnitureModal
          inventory={townState.furnitureInventory}
          placed={townState.placedFurniture}
          tab={furnitureModalTab}
          onTabChange={setFurnitureModalTab}
          onPlaceItem={handlePlaceFurniture}
          onClose={() => setFurnitureModalOpen(false)}
        />
      )}

      {/* In-House Interactive Display Picker (Dolls, Aquariums, Terrariums) */}
      {worldMap === 'valley' &&
        inHouse &&
        activeDisplayFurniture &&
        !phoneOpen && (
          <FurnitureDisplayModal
            furniture={activeDisplayFurniture}
            townState={townState}
            onUpdateItems={(items) =>
              handleUpdateFurnitureDisplayItems(activeDisplayFurniture.instanceId, items)
            }
            onClose={() => setActiveDisplayFurnitureId(null)}
          />
        )}

      {/* In-House Bottom Action Bars (Furniture Edit Bar OR Proximity Pills) */}
      {worldMap === 'valley' &&
        inHouse &&
        !phoneOpen &&
        !backpackOpen &&
        !furnitureModalOpen &&
        !activeDisplayFurniture &&
        !kitchenModalOpen && (
          <>
            {editFurnitureMode ? (
              <div className="fixed bottom-24 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-[#D99B62] bg-[#FFFDF7]/95 px-3 py-2 shadow-xl sm:bottom-6">
                {selectedPlacedFurniture ? (
                  <>
                    <span className="max-w-[130px] truncate px-1 text-[11px] font-extrabold text-[#5A4430]">
                      {FURNITURE_BY_ID[selectedPlacedFurniture.catalogId]?.name ?? 'Nội thất'}
                    </span>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        handleRotateFurniture(selectedPlacedFurniture.instanceId);
                      }}
                      className="flex items-center gap-1 rounded-xl border border-[#DFCBB2] bg-[#FAF3E6] px-2.5 py-1 text-[11px] font-extrabold text-[#4B3F35] active:scale-95"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>Xoay</span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        handleStowFurniture(selectedPlacedFurniture.instanceId);
                      }}
                      className="flex items-center gap-1 rounded-xl border border-[#E5B8B8] bg-[#FFF1F1] px-2.5 py-1 text-[11px] font-extrabold text-[#B83232] active:scale-95"
                    >
                      <PackageMinus className="h-3.5 w-3.5" />
                      <span>Cất</span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedFurnitureId(null);
                      }}
                      className="rounded-xl border border-[#DFCBB2] bg-[#FFF8EB] px-2.5 py-1 text-[11px] font-extrabold text-[#7B5B3E] active:scale-95"
                    >
                      Đổi món
                    </button>
                  </>
                ) : (
                  <span className="px-1 text-[11px] font-bold text-[#6B5A48]">
                    Chạm món đồ để di chuyển hoặc xoay
                  </span>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleToggleEditFurniture();
                  }}
                  className="flex items-center gap-1 rounded-xl bg-[#469B6C] px-3 py-1 text-[11px] font-extrabold text-white active:scale-95"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Xong</span>
                </button>
              </div>
            ) : (
              (housePose !== null || nearbyHouseLamp !== null) && (
                <div className="fixed bottom-24 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 sm:bottom-6">
                  {housePose !== null && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soundFX.tap();
                        setHouseStandSignal((n) => n + 1);
                      }}
                      className="flex items-center gap-1.5 rounded-2xl border-2 border-[#C87442] bg-[#FFFDF7]/95 px-3.5 py-1.5 text-xs font-extrabold text-[#9E4E24] shadow-lg active:scale-95"
                    >
                      <span>Đứng dậy</span>
                    </button>
                  )}

                  {nearbyHouseLamp && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setHouseLampToggleSignal((n) => n + 1);
                      }}
                      className="flex items-center gap-1.5 rounded-2xl border-2 border-[#E6B84C] bg-[#FFFDF7]/95 px-3.5 py-1.5 text-xs font-extrabold text-[#7D5712] shadow-lg active:scale-95"
                    >
                      {nearbyHouseLamp.isOn ? (
                        <LightbulbOff className="h-3.5 w-3.5 text-[#8C6214]" />
                      ) : (
                        <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" />
                      )}
                      <span>
                        {nearbyHouseLamp.isOn ? 'Tắt' : 'Bật'} {nearbyHouseLamp.label}
                      </span>
                    </button>
                  )}
                </div>
              )
            )}
          </>
        )}

      {/* Hot Air Balloon Destination Modal (Đảo Mây <-> Thung Lũng Nông Trại) */}
      {valleyModalOpen && !phoneOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#1E2B38]/40 p-4"
          onPointerDown={() => setValleyModalOpen(false)}
        >
          <section
            aria-label="Chuyến bay khinh khí cầu"
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] overflow-hidden rounded-3xl border-[3px] border-[#E07A42] bg-[#FFFDF7] shadow-2xl"
          >
            {/* Illustrated Sky & Balloon Header */}
            <div
              className="relative overflow-hidden px-4 pt-4 pb-3"
              style={{
                background:
                  worldMap === 'valley'
                    ? 'linear-gradient(180deg, #98D7FF 0%, #DFF3FF 100%)'
                    : 'linear-gradient(180deg, #BAE6FD 0%, #E7F7EE 100%)',
              }}
            >
              <button
                type="button"
                onClick={() => setValleyModalOpen(false)}
                aria-label="Đóng"
                className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#5A4E43] shadow-xs hover:bg-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3.5">
                {/* Inline Cozy Hot Air Balloon SVG */}
                <div className="animate-balloon-sway flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-white/80 bg-white/75 shadow-sm">
                  <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
                    <ellipse cx="32" cy="24" rx="18" ry="20" fill="#F97316" />
                    <path
                      d="M32 4C24 4 21 14 21 24c0 9 4 17 11 19 7-2 11-10 11-19C43 14 40 4 32 4z"
                      fill="#FDBA74"
                    />
                    <path
                      d="M32 4c-4 0-5 10-5 20s1 17 5 19c4-2 5-9 5-19S36 4 32 4z"
                      fill="#EA580C"
                    />
                    <line x1="25" y1="43" x2="27" y2="50" stroke="#7C4B2C" strokeWidth="2" />
                    <line x1="39" y1="43" x2="37" y2="50" stroke="#7C4B2C" strokeWidth="2" />
                    <rect x="24" y="50" width="16" height="9" rx="2.5" fill="#B45309" />
                    <rect x="23" y="49" width="18" height="3" rx="1.5" fill="#D97706" />
                  </svg>
                </div>

                <div className="min-w-0 pr-6">
                  <span className="inline-block rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#C25E3A] shadow-2xs">
                    TRẠM KHINH KHÍ CẦU
                  </span>
                  <h2 className="mt-1 font-display text-lg font-extrabold leading-tight text-[#24303C]">
                    {worldMap === 'valley' ? 'Đảo Mây Thị Trấn' : 'Thung Lũng Nông Trại'}
                  </h2>
                  <p className="mt-0.5 text-[11px] font-bold text-[#485E72]">
                    {worldMap === 'valley'
                      ? 'Trở về quảng trường nhộn nhịp'
                      : 'Nông trại xanh mát dưới chân đảo'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4">
              {/* Route Visualizer */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#EFE2CE] bg-[#FAF3E6] px-3 py-2 text-[11px] font-extrabold text-[#3B3128]">
                <span className="rounded-lg bg-white px-2.5 py-1 shadow-2xs">
                  {worldMap === 'valley' ? 'Thung Lũng' : 'Đảo Mây'}
                </span>
                <span className="flex items-center gap-1 text-[#E07A42]">
                  <span className="h-0.5 w-4 rounded-full bg-[#FDBA74]" />
                  <Navigation className="h-3.5 w-3.5 rotate-45" />
                  <span className="h-0.5 w-4 rounded-full bg-[#FDBA74]" />
                </span>
                <span className="rounded-lg bg-[#FFF0E6] px-2.5 py-1 text-[#C25E3A] shadow-2xs">
                  {worldMap === 'valley' ? 'Đảo Mây' : 'Thung Lũng'}
                </span>
              </div>

              {/* Destination highlights */}
              <p className="rounded-xl bg-[#F7F1E8] px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-[#5C4B3B]">
                {worldMap === 'valley'
                  ? 'Quảng trường 9 cửa hàng dân làng, xưởng rèn Bruno, tiệm thời trang & bãi biển câu cá đang chờ bạn.'
                  : '48 ô đất trồng rau & hoa đột biến rực rỡ, chuồng bò gà cừu, tổ ong & bụi hoa mật và căn bếp ấm cúng.'}
              </p>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    handleTravelToMap(worldMap === 'valley' ? 'island' : 'valley')
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#E07A42] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#C9642E] active:scale-95"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>
                    {worldMap === 'valley'
                      ? 'Cất cánh về Đảo Mây'
                      : 'Cất cánh sang Thung Lũng'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setValleyModalOpen(false)}
                  className="rounded-2xl border border-[#DFD2BD] bg-[#FAF4E8] px-4 py-2.5 text-xs font-bold text-[#5A4E43] hover:bg-[#F1E8D8] active:scale-95"
                >
                  Ở lại
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Cloud Boat Sky Voyage Modal (Styled like Hot Air Balloon Travel Modal) */}
      {cloudBoatModalOpen && (worldMap === 'island' || worldMap === 'coral') && !inCave && (
        <div
          onPointerDown={() => setCloudBoatModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2218]/45 p-4"
        >
          <section
            aria-label="Bến Thuyền Mây"
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-[395px] overflow-hidden rounded-3xl border-[3px] border-[#38BDF8] bg-[#FFFDF7] shadow-2xl"
          >
            {/* Illustrated Sky & Cloud Boat Header */}
            <div
              className="relative overflow-hidden px-4 pt-4 pb-3"
              style={{
                background: 'linear-gradient(180deg, #BAE6FD 0%, #E0F7FA 100%)',
              }}
            >
              <button
                type="button"
                onClick={() => setCloudBoatModalOpen(false)}
                aria-label="Đóng"
                className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#5A4E43] shadow-xs hover:bg-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3.5">
                {/* Inline Cozy Cloud Boat + Oars SVG */}
                <div className="animate-balloon-sway flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-white/85 bg-white/80 shadow-sm">
                  <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
                    {/* Oar */}
                    <line
                      x1="44"
                      y1="20"
                      x2="26"
                      y2="52"
                      stroke="#A86E42"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <ellipse
                      cx="24"
                      cy="53"
                      rx="4.2"
                      ry="7"
                      transform="rotate(28 24 53)"
                      fill="#38BDF8"
                      stroke="#EAC053"
                      strokeWidth="1.4"
                    />
                    {/* Cloud boat hull */}
                    <path
                      d="M10 34c-2-7 5-12 10-8 2-6 10-7 13-2 4-4 12-3 14 3 5-3 10 3 7 9-3 6-11 9-22 9-12 0-19-4-22-11z"
                      fill="#FFFFFF"
                      stroke="#7DD3FC"
                      strokeWidth="2"
                    />
                    {/* Gold rail & turquoise cushion */}
                    <ellipse cx="32" cy="31" rx="13" ry="3.6" fill="#41B3C9" />
                    <path
                      d="M16 32c5 4 27 4 32 0"
                      fill="none"
                      stroke="#EAC053"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Bow lantern */}
                    <circle cx="53" cy="24" r="3.2" fill="#FDE047" stroke="#C89235" strokeWidth="1.3" />
                  </svg>
                </div>

                <div className="min-w-0 pr-6">
                  <span className="inline-block rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#0284C7] shadow-2xs">
                    {worldMap === 'coral' ? 'BẾN THUYỀN ĐẢO SAN HÔ' : 'BẾN THUYỀN MÂY'}
                  </span>
                  <h2 className="mt-1 font-display text-lg font-extrabold leading-tight text-[#1E3A5F]">
                    {worldMap === 'coral'
                      ? 'Trở Về Đảo Mây Thị Trấn'
                      : 'Hải Trình Vùng Đất Mới'}
                  </h2>
                  <p className="mt-0.5 text-[11px] font-bold text-[#486581]">
                    {worldMap === 'coral'
                      ? 'Dong buồm mang chiến lợi phẩm về quảng trường'
                      : 'Chọn bến dừng trên tầng mây & biển khơi'}
                  </p>
                </div>
              </div>
            </div>

            {worldMap === 'coral' ? (
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-[11px] font-extrabold text-[#1E3A5F]">
                  <span className="rounded-lg bg-white px-2.5 py-1 shadow-2xs">Đảo San Hô</span>
                  <span className="flex items-center gap-1 text-[#0284C7]">
                    <span className="h-0.5 w-4 rounded-full bg-[#7DD3FC]" />
                    <Navigation className="h-3.5 w-3.5 rotate-45" />
                    <span className="h-0.5 w-4 rounded-full bg-[#7DD3FC]" />
                  </span>
                  <span className="rounded-lg bg-[#E0F2FE] px-2.5 py-1 text-[#0369A1] shadow-2xs">
                    Đảo Mây
                  </span>
                </div>

                <p className="rounded-xl bg-[#F7F1E8] px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-[#5C4B3B]">
                  Quảng trường 9 cửa hàng, Jacob thu mua sinh vật biển giá cao và xưởng rèn Bruno đang chờ bạn trở về.
                </p>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleTravelToMap('island')}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#0284C7] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#0369A1] active:scale-95"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Dong buồm về Đảo Mây</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCloudBoatModalOpen(false)}
                    className="rounded-2xl border border-[#DFD2BD] bg-[#FAF4E8] px-4 py-2.5 text-xs font-bold text-[#5A4E43] hover:bg-[#F1E8D8] active:scale-95"
                  >
                    Ở lại
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 p-4">
                {(
                  [
                    {
                      id: 'coral',
                      title: 'Đảo San Hô',
                      subtitle:
                        'Rạn san hô rực rỡ, lặn biển bắt 14 loài sinh vật biển & câu cá đại dương',
                      accentBorder: '#0EA5E9',
                      accentBg: '#E0F2FE',
                      badgeText: '#FFFFFF',
                      available: true,
                    },
                    {
                      id: 'temple',
                      title: 'Di Tích Đền Mây',
                      subtitle:
                        'Đền cổ trên tầng mây, giải đố công tắc đá & săn cổ vật huyền thoại',
                      accentBorder: '#F59E0B',
                      accentBg: '#FFFBEB',
                      badgeText: '#B45309',
                      available: false,
                    },
                    {
                      id: 'snow',
                      title: 'Thung Lũng Tuyết',
                      subtitle:
                        'Đỉnh thông phủ tuyết trắng, hồ băng trượt patin & câu cá lỗ băng',
                      accentBorder: '#818CF8',
                      accentBg: '#EEF2FF',
                      badgeText: '#4338CA',
                      available: false,
                    },
                  ] as const
                ).map((dest) => {
                  const picked = selectedCloudBoatDest === dest.id;
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => {
                        if (dest.available) {
                          handleTravelToMap('coral');
                          return;
                        }
                        setSelectedCloudBoatDest(dest.id);
                        soundFX.sparkle();
                        showToast(
                          `${dest.title} đang hoàn thiện bến thuyền (Coming Soon) — Sẽ sớm ra mắt!`,
                        );
                      }}
                      style={{
                        borderColor: dest.available
                          ? '#0EA5E9'
                          : picked
                            ? dest.accentBorder
                            : '#E6DAC6',
                        backgroundColor: dest.available
                          ? '#F0F9FF'
                          : picked
                            ? dest.accentBg
                            : '#FAF4E8',
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition-colors hover:brightness-[0.99] active:scale-[0.99]"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white shadow-2xs">
                        {dest.id === 'coral' && (
                          <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                            <path
                              d="M18 30V18m0 0c-3-4-7-5-8-10m8 10c3-4 7-5 8-10m-8 4c-2-3-2-6-1-9m1 9c2-3 4-5 6-7"
                              fill="none"
                              stroke="#F43F5E"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                            />
                            <path
                              d="M6 29c4-2 8-2 12 0 4-2 8-2 12 0"
                              fill="none"
                              stroke="#0EA5E9"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                            />
                          </svg>
                        )}
                        {dest.id === 'temple' && (
                          <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                            <path
                              d="M7 14h22L18 7 7 14zm3 3v10m5-10v10m6-10v10m5-10v10M6 29h24"
                              fill="none"
                              stroke="#D97706"
                              strokeWidth="2.3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                        {dest.id === 'snow' && (
                          <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                            <path
                              d="M18 6v24M7.6 12l20.8 12M28.4 12L7.6 24M15 8l3 3 3-3M15 28l3-3 3 3"
                              fill="none"
                              stroke="#4F46E5"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-extrabold text-[#1E3A5F]">
                            {dest.title}
                          </span>
                          {dest.available ? (
                            <span className="shrink-0 rounded-full bg-[#0284C7] px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-white shadow-2xs">
                              Khám phá ngay
                            </span>
                          ) : (
                            <span
                              style={{ color: dest.badgeText }}
                              className="shrink-0 rounded-full border border-current/25 bg-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wide"
                            >
                              Coming Soon
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10.5px] font-medium leading-snug text-[#486581]">
                          {dest.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}

                <div className="rounded-xl border border-dashed border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-center text-[10.5px] font-bold text-[#0369A1]">
                  Chọn Đảo San Hô để căng buồm ra khơi ngay! Các bến còn lại sẽ mở ở bản cập nhật tới.
                </div>

                <button
                  type="button"
                  onClick={() => setCloudBoatModalOpen(false)}
                  className="w-full rounded-2xl border border-[#DFD2BD] bg-[#FAF4E8] py-2.5 text-xs font-extrabold text-[#5A4E43] hover:bg-[#F1E8D8] active:scale-95"
                >
                  Ở lại Đảo Mây
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Valley Targeted Farm Plot Status Pill */}
      {worldMap === 'valley' &&
        !inHouse &&
        nearbyFarmPlot &&
        !farmTrayMode &&
        !phoneOpen &&
        !backpackOpen &&
        !kitchenModalOpen &&
        !artisanModalOpen &&
        !feedMillModalOpen &&
        !farmerModalOpen &&
        !activeAnimalModal &&
        !heldShowcaseCritter &&
        (() => {
          const def = nearbyFarmPlot.cropId
            ? getCropById(nearbyFarmPlot.cropId)
            : null;
          let statusText = 'Ô cỏ trống — Cầm Cuốc vườn để cuốc';
          if (nearbyFarmPlot.stage === 'tilled') {
            const fertTag = nearbyFarmPlot.fertilized ? ' · Bón phân' : '';
            statusText = nearbyFarmPlot.watered
              ? `Đất đã cuốc & tưới${fertTag} · Chạm đất để gieo`
              : `Đất đã cuốc${fertTag} · Chạm đất để gieo hạt`;
          } else if (nearbyFarmPlot.stage === 'planted' && def) {
            const mult =
              (nearbyFarmPlot.watered ? def.waterSpeedMultiplier : 1) *
              (nearbyFarmPlot.fertilized ? FERTILIZER_SPEED_MULTIPLIER : 1);
            const remSec = Math.max(
              1,
              Math.ceil((def.growSeconds - nearbyFarmPlot.elapsedSec) / mult),
            );
            statusText = `${def.harvestName} (${remSec}s)${
              nearbyFarmPlot.watered ? ' · Đã tưới' : ''
            }${nearbyFarmPlot.fertilized ? ' · Bón phân' : ''}`;
          } else if (nearbyFarmPlot.stage === 'ready' && def) {
            statusText = `${def.harvestName} chín rồi! Chạm cây để kéo Lưỡi hái`;
          }
          return (
            <div className="pointer-events-none fixed bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-[#A8D5BA] bg-[#FFFDF7] px-3 py-1 text-[11px] font-extrabold text-[#2B5D3F] shadow-md sm:bottom-6">
              {statusText}
            </div>
          );
        })()}

      {/* Hay Day Drag-to-Plant Seed Bag Tray & Drag-to-Harvest Sickle Tray */}
      {worldMap === 'valley' &&
        !inHouse &&
        farmTrayMode &&
        !phoneOpen &&
        !backpackOpen &&
        !kitchenModalOpen &&
        !artisanModalOpen &&
        !feedMillModalOpen &&
        !farmerModalOpen &&
        !activeAnimalModal && (
          <div className="fixed bottom-4 left-1/2 z-30 w-[min(450px,calc(100vw-24px))] -translate-x-1/2 rounded-3xl border-[3px] border-[#4E9653] bg-[#FFFDF7] p-2.5 shadow-2xl">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-extrabold text-[#2D2620]">
                {farmTrayMode === 'seed'
                  ? 'Kéo túi hạt qua các ô đất để gieo'
                  : 'Kéo lưỡi hái qua cây chín để thu hoạch'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSweepDragItem(null);
                  setFarmTrayMode(null);
                }}
                aria-label="Đóng khay nông trại"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F3E9D8] text-[#5A4E43] hover:bg-[#E7D8BE]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {farmTrayMode === 'seed' ? (
              ownedSeedList.length === 0 &&
              (townState.inventory.item_fertilizer ?? 0) <= 0 ? (
                <div className="flex items-center justify-between rounded-2xl bg-[#FAF4E8] px-3 py-2 text-xs font-bold text-[#6B5D50]">
                  <span>Chưa có hạt giống nào.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFarmTrayMode(null);
                      setFarmerModalOpen(true);
                    }}
                    className="rounded-xl bg-[#4E9653] px-3 py-1 text-[11px] font-extrabold text-white"
                  >
                    Ghé Bác Tom
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {ownedSeedList.map((crop) => {
                    const qty = townState.inventory[crop.seedId] ?? 0;
                    const isDragging =
                      sweepDragItem?.kind === 'seed' &&
                      sweepDragItem.seedId === crop.seedId;
                    return (
                      <div
                        key={crop.seedId}
                        role="button"
                        tabIndex={0}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          sweptPlotsRef.current.clear();
                          sweepArmedRef.current = false;
                          setSelectedSeedId(crop.seedId);
                          setSweepDragItem({
                            kind: 'seed',
                            seedId: crop.seedId,
                            label: crop.seedName,
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }}
                        className={`flex w-20 shrink-0 cursor-grab touch-none select-none flex-col items-center rounded-2xl border-2 p-1.5 transition-transform ${
                          isDragging
                            ? 'scale-95 border-[#4E9653] bg-[#EAF7EC] opacity-60'
                            : selectedSeedId === crop.seedId
                              ? 'border-[#4E9653] bg-[#F2FBF4]'
                              : 'border-[#E2D4BD] bg-[#FAF4E8] hover:border-[#4E9653]'
                        }`}
                      >
                        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFDF7]">
                          <Item3DIcon itemId={crop.seedId} className="h-9 w-9" />
                          <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                            x{qty}
                          </span>
                        </div>
                        <span className="mt-1 w-full truncate text-center text-[9.5px] font-extrabold text-[#2D2620]">
                          {crop.harvestName}
                        </span>
                      </div>
                    );
                  })}

                  {(townState.inventory.item_fertilizer ?? 0) > 0 && (
                    <div
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        sweptPlotsRef.current.clear();
                        sweepArmedRef.current = false;
                        setSweepDragItem({
                          kind: 'fertilizer',
                          label: 'Phân bón',
                          x: e.clientX,
                          y: e.clientY,
                        });
                      }}
                      className={`flex w-20 shrink-0 cursor-grab touch-none select-none flex-col items-center rounded-2xl border-2 p-1.5 transition-transform ${
                        sweepDragItem?.kind === 'fertilizer'
                          ? 'scale-95 border-[#2E7D32] bg-[#E8F5E9] opacity-60'
                          : 'border-[#B6E0C8] bg-[#ECF9F1] hover:border-[#2E7D32]'
                      }`}
                    >
                      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFDF7]">
                        <Item3DIcon itemId="item_fertilizer" className="h-9 w-9" />
                        <span className="absolute -bottom-1 -right-1 rounded bg-[#2D2620] px-1 text-[9px] font-extrabold tabular-nums text-white">
                          x{townState.inventory.item_fertilizer ?? 0}
                        </span>
                      </div>
                      <span className="mt-1 w-full truncate text-center text-[9.5px] font-extrabold text-[#236544]">
                        Phân bón
                      </span>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="flex items-center justify-center py-1">
                <div
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    sweptPlotsRef.current.clear();
                    sweepArmedRef.current = false;
                    setSweepDragItem({
                      kind: 'harvest',
                      label: 'Lưỡi hái',
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  className={`flex cursor-grab touch-none select-none items-center gap-3 rounded-2xl border-2 px-5 py-2 transition-transform ${
                    sweepDragItem?.kind === 'harvest'
                      ? 'scale-95 border-[#D97706] bg-[#FEF3C7] opacity-60'
                      : 'border-[#D97706] bg-[#FFF8EB] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <svg
                    viewBox="0 0 36 36"
                    className="h-9 w-9 shrink-0"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 29 L22 14"
                      stroke="#8D5524"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M21 15 C26 9, 32 9, 33 14 C27 13, 24 16, 22 19 Z"
                      fill="#CBD5E1"
                      stroke="#475569"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="text-left">
                    <p className="text-xs font-extrabold text-[#92400E]">
                      Lưỡi Hái Thu Hoạch
                    </p>
                    <p className="text-[10px] font-bold text-[#B45309]">
                      Giữ & kéo lên cây chín
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      {/* Valley Terraforming Toolbar */}
      {worldMap === 'valley' &&
        !inHouse &&
        terraformMode &&
        !farmTrayMode &&
        !placingNectarBush &&
        !phoneOpen &&
        !backpackOpen &&
        !activeAnimalModal && (
          <div className="fixed bottom-4 left-1/2 z-30 w-[min(460px,calc(100vw-20px))] -translate-x-1/2 rounded-3xl border-[3px] border-[#C87442] bg-[#FFFDF7] p-2.5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-extrabold text-[#3D2F23]">
                Chạm nền cỏ trong Thung Lũng hoặc bấm nút lát tại chỗ
              </span>
              <button
                type="button"
                onClick={() => setTerraformMode(false)}
                className="rounded-xl bg-[#F3E9D8] px-2.5 py-1 text-[10.5px] font-extrabold text-[#5A4E43] hover:bg-[#E7D8BE] active:scale-95"
              >
                Xong
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TERRAFORM_PATH_SPECS.map((spec) => {
                const active = terraformBrush === spec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setTerraformBrush(spec.id);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-1.5 py-1.5 text-center transition-colors active:scale-95 ${
                      active
                        ? 'border-[#C87442] bg-[#FFF1E6] text-[#8F3F14]'
                        : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#4E4135] hover:bg-[#F2E6D2]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-7 rounded-md border border-black/15"
                      style={{ backgroundColor: spec.color }}
                    />
                    <span className="text-[10px] font-extrabold leading-tight">
                      {spec.name}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setTerraformBrush('erase');
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1.5 py-1.5 text-center transition-colors active:scale-95 ${
                  terraformBrush === 'erase'
                    ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                    : 'border-[#E6DAC6] bg-[#FAF4E8] text-[#4E4135] hover:bg-[#F2E6D2]'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                <span className="text-[10px] font-extrabold leading-tight">
                  Xóa lát
                </span>
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStampTerraformSignal((n) => n + 1)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#469B6C] py-2 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#3A845B] active:scale-95"
              >
                <Footprints className="h-3.5 w-3.5" />
                <span>Lát dưới chân</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setBridgePickerOpen(true);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#A67044] bg-[#FFF4E5] py-1.5 text-[11px] font-extrabold text-[#784820] shadow-sm hover:bg-[#FDE6C6] active:scale-95"
              >
                <Paintbrush className="h-3.5 w-3.5" />
                <span>Đổi mẫu cầu</span>
              </button>
            </div>
          </div>
        )}

      {/* Nectar Bush Placement Banner in Valley */}
      {worldMap === 'valley' &&
        placingNectarBush &&
        !phoneOpen &&
        !backpackOpen &&
        !activeAnimalModal && (
          <div className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-2xl border-2 border-[#4E9653] bg-[#FFFDF7]/95 px-3.5 py-2 shadow-xl sm:bottom-6">
            <Flower2 className="h-4 w-4 shrink-0 text-[#4E9653]" />
            <span className="text-xs font-extrabold whitespace-nowrap text-[#2D2620]">
              Chạm vùng cỏ trong vòng vàng để đặt Bụi Hoa Mật (còn x
              {townState.inventory.item_nectar_bush ?? 0})
            </span>
            <button
              type="button"
              onClick={() => setPlacingNectarBush(false)}
              className="rounded-xl bg-[#F3E9D8] px-2.5 py-1 text-[11px] font-extrabold text-[#5A4E43] hover:bg-[#E7D8BE] active:scale-95"
            >
              Xong
            </button>
          </div>
        )}

      {/* Floating Ghost Icon Following Finger/Mouse During Hay Day Drag Sweep */}
      {sweepDragItem && (
        <div
          style={{
            transform: `translate3d(${sweepDragItem.x}px, ${sweepDragItem.y}px, 0) translate(-50%, -65%)`,
          }}
          className="pointer-events-none fixed left-0 top-0 z-50 flex flex-col items-center"
        >
          <div className="flex h-14 w-14 -rotate-12 items-center justify-center rounded-2xl border-2 border-[#4E9653] bg-[#FFFDF7] shadow-xl">
            {sweepDragItem.kind === 'harvest' ? (
              <svg viewBox="0 0 36 36" className="h-10 w-10" fill="none">
                <path
                  d="M8 29 L22 14"
                  stroke="#8D5524"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d="M21 15 C26 9, 32 9, 33 14 C27 13, 24 16, 22 19 Z"
                  fill="#CBD5E1"
                  stroke="#475569"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            ) : sweepDragItem.kind === 'fertilizer' ? (
              <Item3DIcon itemId="item_fertilizer" className="h-11 w-11" />
            ) : (
              <Item3DIcon
                itemId={sweepDragItem.seedId ?? 'seed_strawberry'}
                className="h-11 w-11"
              />
            )}
          </div>
        </div>
      )}

      {/* Close-up Caught Fish / Bug / Sea Creature Banner */}
      <FishingCatchBanner
        caught={caughtFish ?? caughtBug ?? caughtSea}
        kind={caughtSea ? 'sea' : caughtBug ? 'bug' : 'fish'}
        isNewRecord={caughtIsNewRecord}
        onConfirm={
          caughtSea
            ? handleDismissCaughtSea
            : caughtBug
              ? handleDismissCaughtBug
              : handleDismissCaughtFish
        }
      />

      {/* Mobile / Touch Action + Jump / Dive Buttons (bottom-right corner) */}
      {!caughtFish && !caughtBug && !caughtSea && fishingPhase !== 'caught' && (
        <div className="fixed bottom-5 right-4 z-10 flex flex-col items-end gap-2.5 sm:right-6">
          {/* Valley Hoe Single Tile + Hoe ALL Tiles ("Cuốc mọi ô") */}
          {worldMap === 'valley' &&
            !inHouse &&
            equippedDef &&
            isHoeTool(equippedDef.id) &&
            !farmTrayMode &&
            !phoneOpen &&
            !backpackOpen &&
            !kitchenModalOpen &&
            !artisanModalOpen &&
            !feedMillModalOpen &&
            !farmerModalOpen &&
            !activeAnimalModal && (
              <div className="flex items-center gap-2">
                {hasGrassPlot && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      triggerFarmAction('hoe_all');
                    }}
                    aria-label="Cuốc mọi ô"
                    className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#B45309] bg-[#FFF4E5] px-1 text-center text-[#92400E] shadow-md active:scale-95 active:bg-[#D97706] active:text-white"
                  >
                    <LayoutGrid className="h-4.5 w-4.5" />
                    <span className="mt-0.5 text-[8.5px] font-extrabold leading-[1.05]">
                      Cuốc
                      <br />
                      mọi ô
                    </span>
                  </button>
                )}
                {nearbyFarmPlot?.stage === 'grass' && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      triggerFarmAction('hoe');
                    }}
                    aria-label="Cuốc ô"
                    className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#C98548] bg-[#FFF8EB] text-[#8F4D1C] shadow-md active:scale-95 active:bg-[#D97A38] active:text-white"
                  >
                    <Pickaxe className="h-5 w-5" />
                    <span className="mt-0.5 text-[9.5px] font-extrabold leading-none">
                      Cuốc ô
                    </span>
                  </button>
                )}
              </div>
            )}

          {/* Valley Watering Can Button */}
          {worldMap === 'valley' &&
            !inHouse &&
            holdingWateringCan &&
            nearbyFarmPlot &&
            nearbyFarmPlot.stage !== 'grass' &&
            !nearbyFarmPlot.watered &&
            !farmTrayMode &&
            !phoneOpen &&
            !backpackOpen &&
            !kitchenModalOpen &&
            !artisanModalOpen &&
            !feedMillModalOpen &&
            !farmerModalOpen &&
            !activeAnimalModal && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerFarmAction('water');
                }}
                aria-label="Tưới nước"
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#0284C7] bg-[#E0F2FE] text-[#0369A1] shadow-md active:scale-95 active:bg-[#0284C7] active:text-white"
              >
                <Droplets className="h-5 w-5" />
                <span className="mt-0.5 text-[9.5px] font-extrabold leading-none">
                  Tưới nước
                </span>
              </button>
            )}

          {/* Valley Fertilize Plot Button */}
          {worldMap === 'valley' &&
            !inHouse &&
            nearbyFarmPlot &&
            (nearbyFarmPlot.stage === 'tilled' || nearbyFarmPlot.stage === 'planted') &&
            !nearbyFarmPlot.fertilized &&
            (townState.inventory.item_fertilizer ?? 0) > 0 &&
            !farmTrayMode &&
            !phoneOpen &&
            !backpackOpen &&
            !kitchenModalOpen &&
            !artisanModalOpen &&
            !feedMillModalOpen &&
            !farmerModalOpen &&
            !activeAnimalModal && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerFarmAction('fertilize');
                }}
                aria-label="Bón phân"
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#3B8742] bg-[#EAF7EB] text-[#265E2B] shadow-md active:scale-95 active:bg-[#3B8742] active:text-white"
              >
                <Sparkles className="h-4.5 w-4.5" />
                <span className="mt-0.5 text-[9px] font-extrabold leading-tight">
                  Bón ({townState.inventory.item_fertilizer ?? 0})
                </span>
              </button>
            )}

          {(worldMap === 'island' || worldMap === 'valley' || worldMap === 'coral') &&
            !inHouse &&
            !divingState.isDiving &&
            equippedDef?.id === 'tool_rod_wood' &&
            (canFish || fishingPhase !== 'idle') &&
            !phoneOpen &&
            !backpackOpen &&
            !kitchenModalOpen &&
            !artisanModalOpen &&
            !feedMillModalOpen &&
            !farmerModalOpen &&
            !activeAnimalModal &&
            !activeTownNpcId && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerFishingAction();
                }}
                aria-label="Câu cá"
                className={`flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 shadow-md active:scale-95 ${
                  fishingPhase === 'biting' || fishingPhase === 'pulling'
                    ? 'animate-pulse border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                    : fishingPhase === 'idle'
                      ? 'border-[#2B82A6] bg-[#EAF7FC] text-[#1D5E7A]'
                      : 'border-[#5BA8C7] bg-[#F4FAFD] text-[#2B82A6]'
                }`}
              >
                <Fish className="h-5 w-5" />
                <span className="mt-0.5 text-[9.5px] font-extrabold leading-none">
                  {fishingPhase === 'biting' || fishingPhase === 'pulling'
                    ? 'Kéo!'
                    : fishingPhase === 'idle'
                      ? 'Câu cá'
                      : 'Thu cần'}
                </span>
              </button>
            )}

          {(worldMap === 'island' || worldMap === 'valley') &&
            !inHouse &&
            equippedDef?.id === 'tool_net_wood' &&
            !phoneOpen &&
            !backpackOpen &&
            !kitchenModalOpen &&
            !artisanModalOpen &&
            !feedMillModalOpen &&
            !farmerModalOpen &&
            !activeAnimalModal &&
            !activeTownNpcId &&
            !jacobOpen && (
              <button
                type="button"
                disabled={netCooldownRemaining > 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerNetCatchAction();
                }}
                aria-label="Bắt bọ"
                className={`flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 shadow-md transition-transform ${
                  netCooldownRemaining > 0
                    ? 'border-[#C5D6CC] bg-[#EEF5F1] text-[#6B8577]'
                    : 'border-[#2B7A57] bg-[#ECFDF5] text-[#1E5E42] active:scale-95 active:bg-[#2B7A57] active:text-white'
                }`}
              >
                <Bug className="h-5 w-5" />
                <span className="mt-0.5 text-[9px] font-extrabold tabular-nums leading-none">
                  {netCooldownRemaining > 0 ? `${netCooldownRemaining}s` : 'Bắt'}
                </span>
              </button>
            )}

          {worldMap === 'coral' &&
            !inHouse &&
            equippedDef?.id === 'tool_tongs_wood' &&
            !phoneOpen &&
            !backpackOpen &&
            !kitchenModalOpen &&
            !artisanModalOpen &&
            !feedMillModalOpen &&
            !farmerModalOpen &&
            !activeAnimalModal &&
            !activeTownNpcId &&
            !jacobOpen && (
              <button
                type="button"
                disabled={tongsCooldownRemaining > 0}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerTongsCatchAction();
                }}
                aria-label="Dùng Kẹp biển"
                className={`flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 shadow-md transition-transform ${
                  tongsCooldownRemaining > 0
                    ? 'border-[#B8DCE0] bg-[#ECF7F8] text-[#6A8E93]'
                    : 'border-[#0E7490] bg-[#ECFEFF] text-[#155E75] active:scale-95 active:bg-[#0E7490] active:text-white'
                }`}
              >
                <Scissors className="h-5 w-5" />
                <span className="mt-0.5 text-[9px] font-extrabold tabular-nums leading-none">
                  {tongsCooldownRemaining > 0 ? `${tongsCooldownRemaining}s` : 'Kẹp'}
                </span>
              </button>
            )}

          {worldMap === 'island' &&
            nearbyHarvestNode &&
            (nearbyHarvestNode.kind === 'bamboo_shoot' ||
              (equippedDef &&
                (equippedDef.category === 'axe' || equippedDef.category === 'pickaxe'))) &&
            !phoneOpen &&
            !backpackOpen &&
            !activeTownNpcId && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  tryTriggerHarvestNode();
                }}
                aria-label={
                  nearbyHarvestNode.kind === 'bamboo_shoot'
                    ? 'Hái măng'
                    : nearbyHarvestNode.kind === 'mushroom'
                      ? 'Hái nấm'
                      : nearbyHarvestNode.kind === 'bamboo'
                        ? 'Chặt tre'
                        : nearbyHarvestNode.kind === 'tree'
                          ? 'Chặt gỗ'
                          : nearbyHarvestNode.plateau === 'cave'
                            ? 'Đào quặng'
                            : 'Cuốc đá'
                }
                className={`flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 shadow-md active:scale-95 ${
                  nearbyHarvestNode.kind === 'mushroom'
                    ? 'border-[#DC2626] bg-[#FFF1F2] text-[#9F1239] active:bg-[#DC2626] active:text-white'
                    : nearbyHarvestNode.kind === 'bamboo' ||
                        nearbyHarvestNode.kind === 'bamboo_shoot'
                      ? 'border-[#16A34A] bg-[#ECFDF5] text-[#166534] active:bg-[#16A34A] active:text-white'
                      : 'border-[#C98548] bg-[#FFF8EB] text-[#8F4D1C] active:bg-[#D97A38] active:text-white'
                }`}
              >
                {nearbyHarvestNode.kind === 'mushroom' ||
                nearbyHarvestNode.kind === 'bamboo_shoot' ? (
                  <Sparkles className="h-5 w-5" />
                ) : nearbyHarvestNode.kind === 'tree' ||
                  nearbyHarvestNode.kind === 'bamboo' ? (
                  <Axe className="h-5 w-5" />
                ) : (
                  <Pickaxe className="h-5 w-5" />
                )}
                <span className="mt-0.5 text-[9.5px] font-extrabold leading-none">
                  {nearbyHarvestNode.kind === 'bamboo_shoot'
                    ? 'Hái măng'
                    : nearbyHarvestNode.kind === 'mushroom'
                      ? 'Hái nấm'
                      : nearbyHarvestNode.kind === 'bamboo'
                        ? 'Chặt tre'
                        : nearbyHarvestNode.kind === 'tree'
                          ? 'Chặt gỗ'
                          : nearbyHarvestNode.plateau === 'cave'
                            ? 'Đào quặng'
                            : 'Cuốc đá'}
                </span>
              </button>
            )}

          {(worldMap === 'island' || worldMap === 'coral') &&
            !inCave &&
            nearbyFruitTree &&
            !phoneOpen &&
            !backpackOpen &&
            !activeTownNpcId &&
            !jacobOpen && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  tryTriggerPickFruit();
                }}
                aria-label={
                  nearbyFruitTree.fruitKind === 'coconut'
                    ? 'Hái dừa'
                    : nearbyFruitTree.fruitKind === 'berry'
                      ? 'Hái quả mọng'
                      : 'Hái táo'
                }
                className={`flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 px-1 text-center shadow-md active:scale-95 ${
                  nearbyFruitTree.fruitKind === 'coconut'
                    ? 'border-[#65A30D] bg-[#F7FEE7] text-[#3F6212] active:bg-[#65A30D] active:text-white'
                    : nearbyFruitTree.fruitKind === 'berry'
                      ? 'border-[#6366F1] bg-[#EEF2FF] text-[#3730A3] active:bg-[#6366F1] active:text-white'
                      : 'border-[#E11D48] bg-[#FFF1F2] text-[#9F1239] active:bg-[#E11D48] active:text-white'
                }`}
              >
                {nearbyFruitTree.fruitKind === 'coconut' ? (
                  <Sparkles className="h-5 w-5" />
                ) : nearbyFruitTree.fruitKind === 'berry' ? (
                  <Cherry className="h-5 w-5" />
                ) : (
                  <Apple className="h-5 w-5" />
                )}
                <span className="mt-0.5 text-[8px] font-extrabold leading-[1.05]">
                  {nearbyFruitTree.fruitKind === 'coconut' ? (
                    'Hái dừa'
                  ) : nearbyFruitTree.fruitKind === 'berry' ? (
                    <>
                      Hái quả
                      <br />
                      mọng
                    </>
                  ) : (
                    'Hái táo'
                  )}
                </span>
              </button>
            )}

          {currentOutfit.mount === 'dragon-poke' && !inHouse ? (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  flyVerticalRef.current = 1;
                }}
                onPointerUp={() => {
                  if (flyVerticalRef.current === 1) flyVerticalRef.current = 0;
                }}
                onPointerLeave={() => {
                  if (flyVerticalRef.current === 1) flyVerticalRef.current = 0;
                }}
                onPointerCancel={() => {
                  if (flyVerticalRef.current === 1) flyVerticalRef.current = 0;
                }}
                aria-label="Bay lên"
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#0D9488] bg-[#E6FFFA]/95 text-[#0F766E] shadow-md active:scale-95 active:bg-[#0D9488] active:text-white"
              >
                <ArrowUp className="h-5 w-5" />
                <span className="text-[9.5px] font-extrabold leading-none">Bay lên</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  flyVerticalRef.current = -1;
                }}
                onPointerUp={() => {
                  if (flyVerticalRef.current === -1) flyVerticalRef.current = 0;
                }}
                onPointerLeave={() => {
                  if (flyVerticalRef.current === -1) flyVerticalRef.current = 0;
                }}
                onPointerCancel={() => {
                  if (flyVerticalRef.current === -1) flyVerticalRef.current = 0;
                }}
                aria-label="Hạ xuống"
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#EA580C] bg-[#FFF7ED]/95 text-[#9A3412] shadow-md active:scale-95 active:bg-[#EA580C] active:text-white"
              >
                <ArrowDown className="h-5 w-5" />
                <span className="text-[9.5px] font-extrabold leading-none">Hạ xuống</span>
              </button>
            </div>
          ) : worldMap === 'coral' && !inHouse && (divingState.inWater || divingState.isDiving) ? (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  diveVerticalRef.current = 1;
                }}
                onPointerUp={() => {
                  if (diveVerticalRef.current === 1) diveVerticalRef.current = 0;
                }}
                onPointerLeave={() => {
                  if (diveVerticalRef.current === 1) diveVerticalRef.current = 0;
                }}
                onPointerCancel={() => {
                  if (diveVerticalRef.current === 1) diveVerticalRef.current = 0;
                }}
                aria-label="Ngoi lên"
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#0284C7] bg-[#E0F2FE]/95 text-[#0369A1] shadow-md active:scale-95 active:bg-[#0284C7] active:text-white"
              >
                <ArrowUp className="h-5 w-5" />
                <span className="text-[9.5px] font-extrabold leading-none">Ngoi lên</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  diveVerticalRef.current = -1;
                }}
                onPointerUp={() => {
                  if (diveVerticalRef.current === -1) diveVerticalRef.current = 0;
                }}
                onPointerLeave={() => {
                  if (diveVerticalRef.current === -1) diveVerticalRef.current = 0;
                }}
                onPointerCancel={() => {
                  if (diveVerticalRef.current === -1) diveVerticalRef.current = 0;
                }}
                aria-label="Lặn xuống"
                className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#0E7490] bg-[#ECFEFF]/95 text-[#155E75] shadow-md active:scale-95 active:bg-[#0E7490] active:text-white"
              >
                <ArrowDown className="h-5 w-5" />
                <span className="text-[9.5px] font-extrabold leading-none">Lặn xuống</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setJumpSignal((n) => n + 1);
              }}
              aria-label="Nhảy"
              className="flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full border-2 border-[#D9CCB8] bg-[#FFFDF7]/90 text-[#4B3F35] shadow-sm active:scale-95 active:bg-[#E07A42] active:text-white"
            >
              <ArrowUp className="h-5 w-5" />
              <span className="text-[10px] font-bold leading-none">Nhảy</span>
            </button>
          )}
        </div>
      )}

      {/* Calm Sleep Fade Curtain when resting on Valley Bedroom Bed */}
      {sleepingCurtain && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#152036]/90 p-6 text-center text-white transition-opacity">
          <Moon className="mb-3 h-12 w-12 animate-pulse text-[#FDE68A]" />
          <p className="font-display text-base font-extrabold">
            Đang nghỉ ngơi trên giường êm ái...
          </p>
          <p className="mt-1 text-xs font-semibold text-white/80">
            Hồi phục 100% Năng lượng
          </p>
        </div>
      )}

      {/* Pastel Cloud Balloon Transition Curtain */}
      {travelMsg && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden p-6 text-center"
          style={{
            background:
              'linear-gradient(180deg, #9AD8FF 0%, #D9F2FF 55%, #FFF8EC 100%)',
          }}
        >
          {/* Floating clouds */}
          <div className="animate-cloud-drift pointer-events-none flex w-full max-w-[420px] items-center justify-between px-4 opacity-90">
            <Cloud className="h-12 w-12 fill-white text-white drop-shadow-sm" />
            <Cloud className="h-9 w-9 fill-white text-white drop-shadow-sm" />
          </div>

          {/* Center Swaying Hot Air Balloon */}
          <div className="animate-balloon-sway relative my-2 flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/80 bg-white/55 shadow-xl">
            <svg viewBox="0 0 64 64" className="h-20 w-20" aria-hidden="true">
              <ellipse cx="32" cy="24" rx="19" ry="21" fill="#F97316" />
              <path
                d="M32 3C24 3 20 13 20 24c0 9 5 18 12 20 7-2 12-11 12-20C44 13 40 3 32 3z"
                fill="#FDBA74"
              />
              <path
                d="M32 3c-4 0-5 10-5 21s1 18 5 20c4-2 5-9 5-20S36 3 32 3z"
                fill="#EA580C"
              />
              <line x1="25" y1="44" x2="27" y2="51" stroke="#7C4B2C" strokeWidth="2.2" />
              <line x1="39" y1="44" x2="37" y2="51" stroke="#7C4B2C" strokeWidth="2.2" />
              <rect x="23" y="51" width="18" height="9" rx="2.5" fill="#B45309" />
              <rect x="22" y="50" width="20" height="3" rx="1.5" fill="#D97706" />
            </svg>
          </div>

          <div className="mt-3 w-full max-w-[300px] rounded-3xl border-2 border-white/90 bg-[#FFFDF8] px-5 py-3.5 shadow-lg">
            <p className="font-display text-sm font-extrabold text-[#2D2620]">
              {travelMsg}
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFE3D2]">
              <div className="animate-flight-progress h-full w-full rounded-full bg-[#E07A42]" />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
