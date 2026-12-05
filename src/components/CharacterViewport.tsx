import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ActionType,
  CameraPreset,
  CharacterSpecies,
  OutfitConfig,
} from '../types/character';
import { createCompatibleRenderer } from '../engine/rendererSetup';
import { CritterCharacterRig } from '../characters/characterRig';
import { JACOB_INITIAL_SPAWN, JacobBearNpc } from '../characters/jacobNpc';
import { MonkiNpc } from '../characters/monkiNpc';
import { PetCompanion } from '../characters/petCompanion';
import { EggPetCompanion } from '../characters/eggPetCompanion';
import { TownNpcManager } from '../characters/townNpcs';
import { createVillagerManager, type VillagerManager } from '../characters/villagers';
import type {
  BridgeStyleId,
  TerraformBrushTool,
  TerraformPathKind,
} from '../features/terraforming/terraformingCatalog';
import type { VillagerSpec } from '../features/villagers/villagerCatalog';
import {
  createSkyIslandStage,
  FERRIS_SEAT_ID,
  FruitTreeInfo,
  HarvestNodeInfo,
  ONSEN_SEAT_IDS,
  PicnicSeatInfo,
  SurfaceType,
  SWING_SEAT_ID,
  SwingSeatHandle,
  WestParkFerrisSeatHandle,
  WestParkSpringHorseHandle,
} from '../worlds/skyIslandStage';
import {
  createValleyStage,
  ValleyInteractAnchor,
  ValleyStage,
} from '../worlds/valleyStage';
import {
  CORAL_SURFACE_Y,
  CoralIslandStage,
  createCoralIslandStage,
} from '../worlds/coralIslandStage';
import { disposeSharedMaterialResources, createToonMaterial } from '../engine/materials';
import {
  isAxeTool,
  isPickaxeTool,
  type CaughtBugEntry,
  type CaughtFishEntry,
  type CaughtSeaEntry,
  type ToolId,
  type TownBuildingId,
  type TownNpcSpec,
} from '../types/townSystem';
import type {
  AnimalCareEntry,
  AnimalGroupKey,
  CropMutationVariant,
  FarmPlotState,
  NectarBushEntry,
} from '../features/farming/farmingCatalog';
import { buildItem3DMesh } from '../utils/item3dPreview';
import {
  playBobberSplashSound,
  playCastWhooshSound,
  playCatchFanfareSound,
  playElevatorArriveSound,
  playElevatorMoveSound,
  playFishBiteSound,
  playFishNibbleSound,
  playHoeDigSound,
  playNetSwingSound,
  playPickupSound,
  playPlantSeedSound,
  playReelSplashSound,
  playRockMineSound,
  playWaterPourSound,
  playWoodChopSound,
} from '../utils/soundEffects';
import {
  buildBobberMesh,
  buildFishShadowMesh,
} from '../features/fishing/fishingAssets';
import { FishDef, rollFishCatch } from '../features/fishing/fishingCatalog';
import {
  findWaterFishingSpot,
  isOpenWaterPoint,
  WaterFishingSpot,
} from '../features/fishing/waterSpotFinder';
import { BugWorldManager } from '../features/bugs/bugManager';
import { SeaCreatureManager } from '../features/sea/seaManager';
import {
  getSeaDef,
  getSeaPullDurationSec,
  getSeaShadowScale,
  pickRandomSeaCatch,
  type SeaCreatureDef,
} from '../features/sea/seaCatalog';
import {
  buildHouseStage,
  HOUSE_ENTRY_SPAWN,
  HouseStageWorld,
} from '../worlds/houseStage';
import {
  FURNITURE_BY_ID,
  isPointOnFurnitureSurface,
} from '../data/furnitureCatalog';
import { snapPointToNearestWall } from '../three/housePlacement';
import type { PlacedFurniture } from '../types/furniture';
import { soundFX } from '../utils/soundEffects';

export type FishingPhase =
  | 'idle'
  | 'casting'
  | 'waiting_spawn'
  | 'approaching'
  | 'nibbling'
  | 'biting'
  | 'pulling'
  | 'caught';

export type FarmActionSignal = {
  kind: 'hoe' | 'hoe_all' | 'water' | 'plant' | 'harvest' | 'fertilize';
  seedId?: string;
  seq: number;
};

interface CharacterViewportProps {
  worldMap?: 'island' | 'valley' | 'coral';
  species: CharacterSpecies;
  outfit: OutfitConfig;
  action: ActionType;
  cameraPreset: CameraPreset;
  moveInputRef: React.MutableRefObject<{ x: number; y: number }>;
  resetPoseSignal: number;
  jumpSignal: number;
  balloonLabelRef: React.RefObject<HTMLDivElement | null>;
  cloudBoatLabelRef?: React.RefObject<HTMLDivElement | null>;
  jacobLabelRef: React.RefObject<HTMLDivElement | null>;
  monkiLabelRef?: React.RefObject<HTMLDivElement | null>;
  questBoardLabelRef: React.RefObject<HTMLDivElement | null>;
  caveSignLabelRef?: React.RefObject<HTMLDivElement | null>;
  soupPotLabelRef?: React.RefObject<HTMLDivElement | null>;
  fossilCenterLabelRef?: React.RefObject<HTMLDivElement | null>;
  cloudGalleryLabelRef?: React.RefObject<HTMLDivElement | null>;
  ferrisWheelLabelRef?: React.RefObject<HTMLDivElement | null>;
  elevatorLabelRef?: React.RefObject<HTMLDivElement | null>;
  townNpcLabelRef: React.RefObject<HTMLDivElement | null>;
  valleyHomeLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyKitchenLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyFarmerLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyCowLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyCoopLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleySheepLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyHiveLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyArtisanLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyFeedMillLabelRef?: React.RefObject<HTMLDivElement | null>;
  valleyWellCanLabelRef?: React.RefObject<HTMLDivElement | null>;
  seatButtonRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  selectedPicnicSeat?: number | null;
  picnicSeatSignal?: number;
  jacobOpen?: boolean;
  jacobWaveSignal?: number;
  monkiOpen?: boolean;
  monkiWaveSignal?: number;
  activeTownNpcId?: TownBuildingId | null;
  townNpcWaveSignal?: { id: TownBuildingId; seq: number } | null;
  elevatorRideSignal?: number;
  onActionCancel?: () => void;
  onSurfaceChange?: (surface: SurfaceType) => void;
  onInCaveChange?: (inCave: boolean) => void;
  onBalloonProximityChange?: (near: boolean) => void;
  onCloudBoatProximityChange?: (near: boolean) => void;
  onInteractCloudBoat?: () => void;
  onPicnicProximityChange?: (near: boolean, seats: PicnicSeatInfo[]) => void;
  onActivePicnicSeatChange?: (seatId: number | null) => void;
  onJacobProximityChange?: (near: boolean) => void;
  onInteractJacob?: () => void;
  onMonkiProximityChange?: (near: boolean) => void;
  onInteractMonki?: () => void;
  onQuestBoardProximityChange?: (near: boolean) => void;
  onInteractQuestBoard?: () => void;
  onCaveSignProximityChange?: (near: boolean) => void;
  onInteractCaveSign?: () => void;
  onSoupPotProximityChange?: (near: boolean) => void;
  onInteractSoupPot?: () => void;
  onWestParkProximityChange?: (state: {
    nearFossilCenter: boolean;
    nearCloudGallery: boolean;
    nearFerrisWheel: boolean;
    nearElevator: 'bottom' | 'top' | null;
    ridingElevator: boolean;
  }) => void;
  onInteractFossilCenter?: () => void;
  onInteractCloudGallery?: () => void;
  onInteractFerrisWheel?: () => void;
  onNearestTownNpcChange?: (spec: TownNpcSpec | null) => void;
  onInteractTownNpc?: (id: TownBuildingId) => void;
  equippedToolId?: ToolId | null;
  holdingWateringCan?: boolean;
  harvestSignal?: number;
  onNearbyHarvestChange?: (target: HarvestNodeInfo | null) => void;
  onHarvestImpact?: (
    node: HarvestNodeInfo,
    yieldedItemId: string | null,
    bonusItems?: string[],
  ) => void;
  pickFruitSignal?: number;
  onNearbyFruitChange?: (target: FruitTreeInfo | null) => void;
  onCollectDropItem?: (itemId: string) => void;
  activePetId?: string | null;
  petJoySignal?: number;
  petWhistleSignal?: number;
  petMenuOpen?: boolean;
  petMenuAnchorRef?: React.RefObject<HTMLDivElement | null>;
  onInteractPet?: () => void;
  onClosePetMenu?: () => void;
  activeEggPet?: { id: string; stage: 0 | 1 | 2 } | null;
  eggPetJoySignal?: number;
  eggPetWhistleSignal?: number;
  eggPetMenuOpen?: boolean;
  onInteractEggPet?: () => void;
  flyVerticalRef?: React.MutableRefObject<-1 | 0 | 1>;
  diveVerticalRef?: React.MutableRefObject<-1 | 0 | 1>;
  onDivingChange?: (state: { inWater: boolean; isDiving: boolean }) => void;
  fishingActionSignal?: number;
  fishingDismissSignal?: number;
  onCanFishChange?: (canFish: boolean) => void;
  onFishingStateChange?: (phase: FishingPhase, caught: CaughtFishEntry | null) => void;
  netCatchSignal?: number;
  tongsCatchSignal?: number;
  bugDismissSignal?: number;
  onBugCaught?: (caught: CaughtBugEntry) => void;
  seaDismissSignal?: number;
  onSeaCaught?: (caught: CaughtSeaEntry) => void;
  onBugAlert?: (msg: string) => void;
  onDockGuideProximityChange?: (near: boolean) => void;
  heldShowcaseCritter?: {
    kind: 'fish' | 'bug' | 'sea' | 'dish' | 'crop' | 'mushroom' | 'fossil';
    id: string;
    carryMode: 'hand' | 'hug';
    mutation?: CropMutationVariant;
  } | null;
  farmPlots?: Record<string, FarmPlotState>;
  farmActionSignal?: FarmActionSignal | null;
  farmTileFxSignal?: {
    plotId: string;
    kind: 'hoe' | 'water' | 'plant' | 'harvest' | 'fertilize';
    seq: number;
  } | null;
  isFarmSweepActiveRef?: React.MutableRefObject<boolean>;
  activeHighlightedPlotIdRef?: React.MutableRefObject<string | null>;
  pickFarmPlotAtClientPosRef?: React.MutableRefObject<
    ((clientX: number, clientY: number) => string | null) | null
  >;
  nectarBushes?: NectarBushEntry[];
  placingNectarBush?: boolean;
  onPlaceNectarBush?: (x: number, z: number) => void;
  cowMilkReady?: boolean;
  coopEggCount?: number;
  sheepWoolReady?: boolean;
  hiveHoneyReady?: boolean;
  artisanActive?: boolean;
  feedMillActive?: boolean;
  animalCare?: Record<AnimalGroupKey, AnimalCareEntry>;
  onNearbyFarmPlotChange?: (plot: FarmPlotState | null) => void;
  onTapFarmPlot?: (plotId: string) => void;
  onFarmPlotAction?: (
    plotId: string,
    kind: 'hoe' | 'hoe_all' | 'water' | 'plant' | 'harvest' | 'fertilize',
    seedId?: string,
  ) => void;
  onNearWellCanChange?: (near: boolean) => void;
  onInteractWellCan?: () => void;
  onValleyProximityChange?: (state: {
    nearHome: boolean;
    nearKitchen: boolean;
    nearFarmer: boolean;
    nearCow: boolean;
    nearCoop: boolean;
    nearSheep: boolean;
    nearHive: boolean;
    nearArtisan: boolean;
    nearFeedMill: boolean;
  }) => void;
  onInteractHome?: () => void;
  onInteractKitchen?: () => void;
  onInteractFarmer?: () => void;
  onInteractCow?: () => void;
  onInteractCoop?: () => void;
  onInteractSheep?: () => void;
  onInteractHive?: () => void;
  onInteractArtisan?: () => void;
  onInteractFeedMill?: () => void;
  terraformMode?: boolean;
  terraformBrush?: TerraformBrushTool;
  valleyTerraformTiles?: Record<string, TerraformPathKind>;
  valleyBridgeStyle?: BridgeStyleId;
  stampTerraformSignal?: number;
  onApplyTerraformTile?: (
    gx: number,
    gz: number,
    brush: TerraformBrushTool,
  ) => void;
  onInteractBridge?: () => void;
  villagerLabelRef?: React.RefObject<HTMLDivElement | null>;
  activeVillagerId?: string | null;
  villagerWaveSignal?: { id: string; seq: number } | null;
  onNearestVillagerChange?: (villager: VillagerSpec | null) => void;
  onInteractVillager?: (villagerId: string) => void;
  inHouse?: boolean;
  placedFurniture?: PlacedFurniture[];
  editFurnitureMode?: boolean;
  selectedFurnitureId?: string | null;
  houseLightsOn?: boolean;
  openDoors?: Record<string, boolean>;
  lampStates?: Record<string, boolean>;
  onExitHouse?: () => void;
  onSelectFurniture?: (instanceId: string | null) => void;
  onMoveFurniture?: (
    instanceId: string,
    x: number,
    z: number,
    rotY?: number,
    y?: number,
  ) => void;
  onOpenWardrobe?: () => void;
  onOpenFurnitureDisplay?: (furnitureId: string) => void;
  onHouseInteractBoost?: (
    deltaEnergy: number,
    deltaHappiness: number,
    toastMsg?: string,
  ) => void;
  onHouseEnvChange?: (next: {
    houseLightsOn: boolean;
    openDoors: Record<string, boolean>;
    lampStates: Record<string, boolean>;
  }) => void;
  onHomeSpotChange?: (x: number, z: number) => void;
  onNearbyHouseDoorChange?: (
    door: { id: string; label: string; isOpen: boolean } | null,
  ) => void;
  houseDoorToggleSignal?: number;
  onNearbyHouseLampChange?: (
    lamp: { id: string; label: string; isOn: boolean } | null,
  ) => void;
  houseLampToggleSignal?: number;
  onHousePoseChange?: (pose: 'sit' | 'sleep' | 'bath' | null) => void;
  houseStandSignal?: number;
}

const _moveVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _balloonProj = new THREE.Vector3();
const _jacobProj = new THREE.Vector3();
const _jacobHead = new THREE.Vector3();
const _monkiProj = new THREE.Vector3();
const _monkiHead = new THREE.Vector3();
const _townNpcProj = new THREE.Vector3();
const _townNpcHead = new THREE.Vector3();
const _villagerProj = new THREE.Vector3();
const _villagerHead = new THREE.Vector3();
const _petPeerPos = { x: 0, z: 0 };
const _eggPeerPos = { x: 0, z: 0 };
const _petProj = new THREE.Vector3();
const _petAnchor = new THREE.Vector3();
const _seatProj = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _rodTipPos = new THREE.Vector3();
const _bobberLinePos = new THREE.Vector3();

export const CharacterViewport: React.FC<CharacterViewportProps> = ({
  worldMap = 'island',
  species,
  outfit,
  action,
  cameraPreset,
  moveInputRef,
  resetPoseSignal,
  jumpSignal,
  balloonLabelRef,
  cloudBoatLabelRef,
  jacobLabelRef,
  monkiLabelRef,
  questBoardLabelRef,
  caveSignLabelRef,
  soupPotLabelRef,
  fossilCenterLabelRef,
  cloudGalleryLabelRef,
  ferrisWheelLabelRef,
  elevatorLabelRef,
  townNpcLabelRef,
  valleyHomeLabelRef,
  valleyKitchenLabelRef,
  valleyFarmerLabelRef,
  valleyCowLabelRef,
  valleyCoopLabelRef,
  valleySheepLabelRef,
  valleyHiveLabelRef,
  valleyArtisanLabelRef,
  valleyFeedMillLabelRef,
  valleyWellCanLabelRef,
  seatButtonRefs,
  selectedPicnicSeat = null,
  picnicSeatSignal = 0,
  jacobOpen = false,
  jacobWaveSignal = 0,
  monkiOpen = false,
  monkiWaveSignal = 0,
  activeTownNpcId = null,
  townNpcWaveSignal = null,
  elevatorRideSignal = 0,
  onActionCancel,
  onSurfaceChange,
  onInCaveChange,
  onBalloonProximityChange,
  onCloudBoatProximityChange,
  onInteractCloudBoat,
  onPicnicProximityChange,
  onActivePicnicSeatChange,
  onJacobProximityChange,
  onInteractJacob,
  onMonkiProximityChange,
  onInteractMonki,
  onQuestBoardProximityChange,
  onInteractQuestBoard,
  onCaveSignProximityChange,
  onInteractCaveSign,
  onSoupPotProximityChange,
  onInteractSoupPot,
  onWestParkProximityChange,
  onInteractFossilCenter,
  onInteractCloudGallery,
  onInteractFerrisWheel,
  onNearestTownNpcChange,
  onInteractTownNpc,
  equippedToolId = null,
  holdingWateringCan = false,
  harvestSignal = 0,
  onNearbyHarvestChange,
  onHarvestImpact,
  pickFruitSignal = 0,
  onNearbyFruitChange,
  onCollectDropItem,
  activePetId = 'pet_mouse',
  petJoySignal = 0,
  petWhistleSignal = 0,
  petMenuOpen = false,
  petMenuAnchorRef,
  onInteractPet,
  onClosePetMenu,
  activeEggPet = null,
  eggPetJoySignal = 0,
  eggPetWhistleSignal = 0,
  eggPetMenuOpen = false,
  onInteractEggPet,
  flyVerticalRef,
  diveVerticalRef,
  onDivingChange,
  fishingActionSignal = 0,
  fishingDismissSignal = 0,
  onCanFishChange,
  onFishingStateChange,
  netCatchSignal = 0,
  tongsCatchSignal = 0,
  bugDismissSignal = 0,
  onBugCaught,
  seaDismissSignal = 0,
  onSeaCaught,
  onBugAlert,
  onDockGuideProximityChange,
  heldShowcaseCritter = null,
  farmPlots,
  farmActionSignal = null,
  farmTileFxSignal = null,
  isFarmSweepActiveRef,
  activeHighlightedPlotIdRef,
  pickFarmPlotAtClientPosRef,
  nectarBushes,
  placingNectarBush = false,
  onPlaceNectarBush,
  cowMilkReady = false,
  coopEggCount = 0,
  sheepWoolReady = false,
  hiveHoneyReady = false,
  artisanActive = false,
  feedMillActive = false,
  animalCare,
  onNearbyFarmPlotChange,
  onTapFarmPlot,
  onFarmPlotAction,
  onNearWellCanChange,
  onInteractWellCan,
  onValleyProximityChange,
  onInteractHome,
  onInteractKitchen,
  onInteractFarmer,
  onInteractCow,
  onInteractCoop,
  onInteractSheep,
  onInteractHive,
  onInteractArtisan,
  onInteractFeedMill,
  terraformMode = false,
  terraformBrush = 'dirt',
  valleyTerraformTiles = {},
  valleyBridgeStyle = 'classic',
  stampTerraformSignal = 0,
  onApplyTerraformTile,
  onInteractBridge,
  villagerLabelRef,
  activeVillagerId = null,
  villagerWaveSignal = null,
  onNearestVillagerChange,
  onInteractVillager,
  inHouse = false,
  placedFurniture = [],
  editFurnitureMode = false,
  selectedFurnitureId = null,
  houseLightsOn = true,
  openDoors = {},
  lampStates = {},
  onExitHouse,
  onSelectFurniture,
  onMoveFurniture,
  onOpenWardrobe,
  onOpenFurnitureDisplay,
  onHouseInteractBoost,
  onHouseEnvChange,
  onHomeSpotChange,
  onNearbyHouseDoorChange,
  houseDoorToggleSignal = 0,
  onNearbyHouseLampChange,
  houseLampToggleSignal = 0,
  onHousePoseChange,
  houseStandSignal = 0,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const rigRef = useRef<CritterCharacterRig | null>(null);
  const jacobRef = useRef<JacobBearNpc | null>(null);
  const monkiRef = useRef<MonkiNpc | null>(null);
  const petRef = useRef<PetCompanion | null>(null);
  const eggPetRef = useRef<EggPetCompanion | null>(null);
  const townNpcManagerRef = useRef<TownNpcManager | null>(null);
  const villagerManagerRef = useRef<VillagerManager | null>(null);
  const stageRef = useRef<ReturnType<typeof createSkyIslandStage> | null>(null);
  const valleyStageRef = useRef<ValleyStage | null>(null);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const isTransitioningCamRef = useRef<boolean>(true);
  const speciesRef = useRef<CharacterSpecies>(species);
  const outfitRef = useRef<OutfitConfig>(outfit);
  const actionRef = useRef<ActionType>(action);
  const jacobOpenRef = useRef<boolean>(jacobOpen);
  jacobOpenRef.current = jacobOpen;
  const monkiOpenRef = useRef<boolean>(monkiOpen);
  monkiOpenRef.current = monkiOpen;
  const activeTownNpcIdRef = useRef<TownBuildingId | null>(activeTownNpcId);
  activeTownNpcIdRef.current = activeTownNpcId;
  const selectedPicnicSeatRef = useRef<number | null>(selectedPicnicSeat);
  selectedPicnicSeatRef.current = selectedPicnicSeat;
  const onActionCancelRef = useRef(onActionCancel);
  onActionCancelRef.current = onActionCancel;
  const onSurfaceChangeRef = useRef(onSurfaceChange);
  onSurfaceChangeRef.current = onSurfaceChange;
  const onInCaveChangeRef = useRef(onInCaveChange);
  onInCaveChangeRef.current = onInCaveChange;
  const onBalloonProximityRef = useRef(onBalloonProximityChange);
  onBalloonProximityRef.current = onBalloonProximityChange;
  const onCloudBoatProximityRef = useRef(onCloudBoatProximityChange);
  onCloudBoatProximityRef.current = onCloudBoatProximityChange;
  const onInteractCloudBoatRef = useRef(onInteractCloudBoat);
  onInteractCloudBoatRef.current = onInteractCloudBoat;
  const onPicnicProximityRef = useRef(onPicnicProximityChange);
  onPicnicProximityRef.current = onPicnicProximityChange;
  const onActivePicnicSeatRef = useRef(onActivePicnicSeatChange);
  onActivePicnicSeatRef.current = onActivePicnicSeatChange;
  const onJacobProximityRef = useRef(onJacobProximityChange);
  onJacobProximityRef.current = onJacobProximityChange;
  const onInteractJacobRef = useRef(onInteractJacob);
  onInteractJacobRef.current = onInteractJacob;
  const onMonkiProximityRef = useRef(onMonkiProximityChange);
  onMonkiProximityRef.current = onMonkiProximityChange;
  const onInteractMonkiRef = useRef(onInteractMonki);
  onInteractMonkiRef.current = onInteractMonki;
  const onQuestBoardProximityRef = useRef(onQuestBoardProximityChange);
  onQuestBoardProximityRef.current = onQuestBoardProximityChange;
  const onInteractQuestBoardRef = useRef(onInteractQuestBoard);
  onInteractQuestBoardRef.current = onInteractQuestBoard;
  const onCaveSignProximityRef = useRef(onCaveSignProximityChange);
  onCaveSignProximityRef.current = onCaveSignProximityChange;
  const onInteractCaveSignRef = useRef(onInteractCaveSign);
  onInteractCaveSignRef.current = onInteractCaveSign;
  const onSoupPotProximityRef = useRef(onSoupPotProximityChange);
  onSoupPotProximityRef.current = onSoupPotProximityChange;
  const onInteractSoupPotRef = useRef(onInteractSoupPot);
  onInteractSoupPotRef.current = onInteractSoupPot;
  const onWestParkProximityRef = useRef(onWestParkProximityChange);
  onWestParkProximityRef.current = onWestParkProximityChange;
  const onInteractFossilCenterRef = useRef(onInteractFossilCenter);
  onInteractFossilCenterRef.current = onInteractFossilCenter;
  const onInteractCloudGalleryRef = useRef(onInteractCloudGallery);
  onInteractCloudGalleryRef.current = onInteractCloudGallery;
  const onInteractFerrisWheelRef = useRef(onInteractFerrisWheel);
  onInteractFerrisWheelRef.current = onInteractFerrisWheel;
  const onNearestTownNpcRef = useRef(onNearestTownNpcChange);
  onNearestTownNpcRef.current = onNearestTownNpcChange;
  const onInteractTownNpcRef = useRef(onInteractTownNpc);
  onInteractTownNpcRef.current = onInteractTownNpc;
  const equippedToolIdRef = useRef<ToolId | null>(equippedToolId);
  equippedToolIdRef.current = equippedToolId;
  const onNearbyHarvestRef = useRef(onNearbyHarvestChange);
  onNearbyHarvestRef.current = onNearbyHarvestChange;
  const onHarvestImpactRef = useRef(onHarvestImpact);
  onHarvestImpactRef.current = onHarvestImpact;
  const onNearbyFruitRef = useRef(onNearbyFruitChange);
  onNearbyFruitRef.current = onNearbyFruitChange;
  const onCollectDropItemRef = useRef(onCollectDropItem);
  onCollectDropItemRef.current = onCollectDropItem;
  const activePetIdRef = useRef<string | null>(activePetId);
  activePetIdRef.current = activePetId;
  const petMenuOpenRef = useRef<boolean>(petMenuOpen);
  petMenuOpenRef.current = petMenuOpen;
  const onInteractPetRef = useRef(onInteractPet);
  onInteractPetRef.current = onInteractPet;
  const activeEggPetRef = useRef(activeEggPet);
  activeEggPetRef.current = activeEggPet;
  const eggPetMenuOpenRef = useRef<boolean>(eggPetMenuOpen);
  eggPetMenuOpenRef.current = eggPetMenuOpen;
  const onInteractEggPetRef = useRef(onInteractEggPet);
  onInteractEggPetRef.current = onInteractEggPet;
  const onClosePetMenuRef = useRef(onClosePetMenu);
  onClosePetMenuRef.current = onClosePetMenu;
  const onCanFishChangeRef = useRef(onCanFishChange);
  onCanFishChangeRef.current = onCanFishChange;
  const onFishingStateChangeRef = useRef(onFishingStateChange);
  onFishingStateChangeRef.current = onFishingStateChange;
  const onDivingChangeRef = useRef(onDivingChange);
  onDivingChangeRef.current = onDivingChange;
  const onBugCaughtRef = useRef(onBugCaught);
  onBugCaughtRef.current = onBugCaught;
  const onSeaCaughtRef = useRef(onSeaCaught);
  onSeaCaughtRef.current = onSeaCaught;
  const onBugAlertRef = useRef(onBugAlert);
  onBugAlertRef.current = onBugAlert;
  const onDockGuideProximityRef = useRef(onDockGuideProximityChange);
  onDockGuideProximityRef.current = onDockGuideProximityChange;
  const heldShowcaseCritterRef = useRef(heldShowcaseCritter);
  heldShowcaseCritterRef.current = heldShowcaseCritter;
  const farmPlotsRef = useRef(farmPlots);
  farmPlotsRef.current = farmPlots;
  const cowMilkReadyRef = useRef(cowMilkReady);
  cowMilkReadyRef.current = cowMilkReady;
  const coopEggCountRef = useRef(coopEggCount);
  coopEggCountRef.current = coopEggCount;
  const sheepWoolReadyRef = useRef(sheepWoolReady);
  sheepWoolReadyRef.current = sheepWoolReady;
  const hiveHoneyReadyRef = useRef(hiveHoneyReady);
  hiveHoneyReadyRef.current = hiveHoneyReady;
  const artisanActiveRef = useRef(artisanActive);
  artisanActiveRef.current = artisanActive;
  const feedMillActiveRef = useRef(feedMillActive);
  feedMillActiveRef.current = feedMillActive;
  const animalCareRef = useRef(animalCare);
  animalCareRef.current = animalCare;
  const onNearbyFarmPlotRef = useRef(onNearbyFarmPlotChange);
  onNearbyFarmPlotRef.current = onNearbyFarmPlotChange;
  const onTapFarmPlotRef = useRef(onTapFarmPlot);
  onTapFarmPlotRef.current = onTapFarmPlot;
  const onFarmPlotActionRef = useRef(onFarmPlotAction);
  onFarmPlotActionRef.current = onFarmPlotAction;
  const holdingWateringCanRef = useRef(holdingWateringCan);
  holdingWateringCanRef.current = holdingWateringCan;
  const onNearWellCanChangeRef = useRef(onNearWellCanChange);
  onNearWellCanChangeRef.current = onNearWellCanChange;
  const onInteractWellCanRef = useRef(onInteractWellCan);
  onInteractWellCanRef.current = onInteractWellCan;
  const onValleyProximityRef = useRef(onValleyProximityChange);
  onValleyProximityRef.current = onValleyProximityChange;
  const onInteractHomeRef = useRef(onInteractHome);
  onInteractHomeRef.current = onInteractHome;
  const onInteractKitchenRef = useRef(onInteractKitchen);
  onInteractKitchenRef.current = onInteractKitchen;
  const onInteractFarmerRef = useRef(onInteractFarmer);
  onInteractFarmerRef.current = onInteractFarmer;
  const onInteractCowRef = useRef(onInteractCow);
  onInteractCowRef.current = onInteractCow;
  const onInteractCoopRef = useRef(onInteractCoop);
  onInteractCoopRef.current = onInteractCoop;
  const onInteractSheepRef = useRef(onInteractSheep);
  onInteractSheepRef.current = onInteractSheep;
  const onInteractHiveRef = useRef(onInteractHive);
  onInteractHiveRef.current = onInteractHive;
  const onInteractArtisanRef = useRef(onInteractArtisan);
  onInteractArtisanRef.current = onInteractArtisan;
  const onInteractFeedMillRef = useRef(onInteractFeedMill);
  onInteractFeedMillRef.current = onInteractFeedMill;
  const nectarBushesRef = useRef(nectarBushes);
  nectarBushesRef.current = nectarBushes;
  const placingNectarBushRef = useRef(placingNectarBush);
  placingNectarBushRef.current = placingNectarBush;
  const terraformModeRef = useRef(terraformMode);
  terraformModeRef.current = terraformMode;
  const terraformBrushRef = useRef<TerraformBrushTool>(terraformBrush);
  terraformBrushRef.current = terraformBrush;
  const valleyTerraformTilesRef = useRef(valleyTerraformTiles);
  valleyTerraformTilesRef.current = valleyTerraformTiles;
  const valleyBridgeStyleRef = useRef<BridgeStyleId>(valleyBridgeStyle);
  valleyBridgeStyleRef.current = valleyBridgeStyle;
  const onApplyTerraformTileRef = useRef(onApplyTerraformTile);
  onApplyTerraformTileRef.current = onApplyTerraformTile;
  const onInteractBridgeRef = useRef(onInteractBridge);
  onInteractBridgeRef.current = onInteractBridge;
  const activeVillagerIdRef = useRef<string | null>(activeVillagerId);
  activeVillagerIdRef.current = activeVillagerId;
  const onNearestVillagerRef = useRef(onNearestVillagerChange);
  onNearestVillagerRef.current = onNearestVillagerChange;
  const onInteractVillagerRef = useRef(onInteractVillager);
  onInteractVillagerRef.current = onInteractVillager;
  const onPlaceNectarBushRef = useRef(onPlaceNectarBush);
  onPlaceNectarBushRef.current = onPlaceNectarBush;

  const inHouseRef = useRef(inHouse);
  inHouseRef.current = inHouse;
  const placedFurnitureRef = useRef(placedFurniture);
  placedFurnitureRef.current = placedFurniture;
  const editFurnitureModeRef = useRef(editFurnitureMode);
  editFurnitureModeRef.current = editFurnitureMode;
  const selectedFurnitureIdRef = useRef(selectedFurnitureId);
  selectedFurnitureIdRef.current = selectedFurnitureId;
  const houseLightsOnRef = useRef(houseLightsOn);
  houseLightsOnRef.current = houseLightsOn;
  const openDoorsRef = useRef<Record<string, boolean>>(openDoors);
  openDoorsRef.current = openDoors;
  const lampStatesRef = useRef<Record<string, boolean>>(lampStates);
  lampStatesRef.current = lampStates;
  const onExitHouseRef = useRef(onExitHouse);
  onExitHouseRef.current = onExitHouse;
  const onSelectFurnitureRef = useRef(onSelectFurniture);
  onSelectFurnitureRef.current = onSelectFurniture;
  const onMoveFurnitureRef = useRef(onMoveFurniture);
  onMoveFurnitureRef.current = onMoveFurniture;
  const onOpenWardrobeRef = useRef(onOpenWardrobe);
  onOpenWardrobeRef.current = onOpenWardrobe;
  const onOpenFurnitureDisplayRef = useRef(onOpenFurnitureDisplay);
  onOpenFurnitureDisplayRef.current = onOpenFurnitureDisplay;
  const onHouseInteractBoostRef = useRef(onHouseInteractBoost);
  onHouseInteractBoostRef.current = onHouseInteractBoost;
  const onHouseEnvChangeRef = useRef(onHouseEnvChange);
  onHouseEnvChangeRef.current = onHouseEnvChange;
  const onHomeSpotChangeRef = useRef(onHomeSpotChange);
  onHomeSpotChangeRef.current = onHomeSpotChange;
  const onNearbyHouseDoorChangeRef = useRef(onNearbyHouseDoorChange);
  onNearbyHouseDoorChangeRef.current = onNearbyHouseDoorChange;
  const onNearbyHouseLampChangeRef = useRef(onNearbyHouseLampChange);
  onNearbyHouseLampChangeRef.current = onNearbyHouseLampChange;
  const onHousePoseChangeRef = useRef(onHousePoseChange);
  onHousePoseChangeRef.current = onHousePoseChange;

  const houseSyncTickRef = useRef<(() => void) | null>(null);
  const houseEnvSyncRef = useRef<(() => void) | null>(null);
  const pendingHouseDoorToggleRef = useRef(false);
  const pendingHouseLampToggleRef = useRef(false);
  const pendingHouseStandRef = useRef(false);

  // Physics refs synced from React signals
  const pendingJumpRef = useRef<boolean>(false);
  const pendingResetRef = useRef<boolean>(false);
  const pendingPicnicSeatRef = useRef<boolean>(false);
  const pendingElevatorRideRef = useRef<boolean>(false);
  const pendingHarvestRef = useRef<boolean>(false);
  const pendingPickFruitRef = useRef<boolean>(false);
  const pendingPetJoyRef = useRef<boolean>(false);
  const pendingPetWhistleRef = useRef<boolean>(false);
  const pendingEggPetJoyRef = useRef<boolean>(false);
  const pendingEggPetWhistleRef = useRef<boolean>(false);
  const pendingFishingActionRef = useRef<boolean>(false);
  const pendingFishingDismissRef = useRef<boolean>(false);
  const pendingNetCatchRef = useRef<boolean>(false);
  const pendingTongsCatchRef = useRef<boolean>(false);
  const pendingBugDismissRef = useRef<boolean>(false);
  const pendingSeaDismissRef = useRef<boolean>(false);
  const pendingFarmActionRef = useRef<FarmActionSignal | null>(null);
  const pendingFarmTileFxQueueRef = useRef<
    Array<{
      plotId: string;
      kind: 'hoe' | 'water' | 'plant' | 'harvest' | 'fertilize';
    }>
  >([]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) {
      speciesRef.current = species;
      outfitRef.current = outfit;
      return;
    }
    if (speciesRef.current !== species) {
      speciesRef.current = species;
      outfitRef.current = outfit;
      rig.rebuildCharacter(species, outfit);
    } else if (outfitRef.current !== outfit) {
      outfitRef.current = outfit;
      rig.applyOutfit(outfit);
    }
  }, [species, outfit]);

  useEffect(() => {
    actionRef.current = action;
    rigRef.current?.setAction(action);
  }, [action]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    isTransitioningCamRef.current = true;
  }, [cameraPreset]);

  useEffect(() => {
    if (resetPoseSignal > 0) {
      pendingResetRef.current = true;
      isTransitioningCamRef.current = true;
    }
  }, [resetPoseSignal]);

  useEffect(() => {
    if (jumpSignal > 0) {
      pendingJumpRef.current = true;
    }
  }, [jumpSignal]);

  useEffect(() => {
    if (picnicSeatSignal > 0) {
      pendingPicnicSeatRef.current = true;
    }
  }, [picnicSeatSignal]);

  useEffect(() => {
    if (elevatorRideSignal > 0) {
      pendingElevatorRideRef.current = true;
    }
  }, [elevatorRideSignal]);

  useEffect(() => {
    if (jacobWaveSignal > 0) {
      jacobRef.current?.triggerWave();
    }
  }, [jacobWaveSignal]);

  useEffect(() => {
    if (monkiWaveSignal > 0) {
      monkiRef.current?.triggerWave();
    }
  }, [monkiWaveSignal]);

  useEffect(() => {
    if (townNpcWaveSignal) {
      townNpcManagerRef.current?.triggerWave(townNpcWaveSignal.id);
    }
  }, [townNpcWaveSignal]);

  useEffect(() => {
    if (villagerWaveSignal) {
      villagerManagerRef.current?.triggerWave(villagerWaveSignal.id);
    }
  }, [villagerWaveSignal]);

  useEffect(() => {
    if (stampTerraformSignal > 0 && valleyStageRef.current && rigRef.current) {
      const snapped = valleyStageRef.current.snapTerraformCell(
        rigRef.current.root.position.x,
        rigRef.current.root.position.z,
      );
      if (snapped.valid) {
        onApplyTerraformTileRef.current?.(
          snapped.gx,
          snapped.gz,
          terraformBrushRef.current,
        );
      } else {
        onBugAlertRef.current?.(
          'Không thể lát đường ngay trên ruộng, dưới suối hoặc sát nhà cửa!',
        );
      }
    }
  }, [stampTerraformSignal]);

  useEffect(() => {
    rigRef.current?.setEquippedTool(equippedToolId ?? null);
  }, [equippedToolId]);

  useEffect(() => {
    rigRef.current?.setHoldingWorldWateringCan(Boolean(holdingWateringCan));
  }, [holdingWateringCan]);

  useEffect(() => {
    if (harvestSignal > 0) {
      pendingHarvestRef.current = true;
    }
  }, [harvestSignal]);

  useEffect(() => {
    if (pickFruitSignal > 0) {
      pendingPickFruitRef.current = true;
    }
  }, [pickFruitSignal]);

  useEffect(() => {
    petRef.current?.setPetType(activePetId ?? null);
  }, [activePetId]);

  useEffect(() => {
    if (petJoySignal > 0) {
      pendingPetJoyRef.current = true;
    }
  }, [petJoySignal]);

  useEffect(() => {
    if (petWhistleSignal > 0) {
      pendingPetWhistleRef.current = true;
    }
  }, [petWhistleSignal]);

  useEffect(() => {
    eggPetRef.current?.setCreature(activeEggPet ?? null);
  }, [activeEggPet]);

  useEffect(() => {
    if (eggPetJoySignal > 0) {
      pendingEggPetJoyRef.current = true;
    }
  }, [eggPetJoySignal]);

  useEffect(() => {
    if (eggPetWhistleSignal > 0) {
      pendingEggPetWhistleRef.current = true;
    }
  }, [eggPetWhistleSignal]);

  useEffect(() => {
    if (fishingActionSignal > 0) {
      pendingFishingActionRef.current = true;
    }
  }, [fishingActionSignal]);

  useEffect(() => {
    if (fishingDismissSignal > 0) {
      pendingFishingDismissRef.current = true;
    }
  }, [fishingDismissSignal]);

  useEffect(() => {
    if (netCatchSignal > 0) {
      pendingNetCatchRef.current = true;
    }
  }, [netCatchSignal]);

  useEffect(() => {
    if (tongsCatchSignal > 0) {
      pendingTongsCatchRef.current = true;
    }
  }, [tongsCatchSignal]);

  useEffect(() => {
    if (bugDismissSignal > 0) {
      pendingBugDismissRef.current = true;
    }
  }, [bugDismissSignal]);

  useEffect(() => {
    if (seaDismissSignal > 0) {
      pendingSeaDismissRef.current = true;
    }
  }, [seaDismissSignal]);

  useEffect(() => {
    if (farmActionSignal) {
      pendingFarmActionRef.current = farmActionSignal;
    }
  }, [farmActionSignal]);

  useEffect(() => {
    if (farmTileFxSignal) {
      pendingFarmTileFxQueueRef.current.push({
        plotId: farmTileFxSignal.plotId,
        kind: farmTileFxSignal.kind,
      });
    }
  }, [farmTileFxSignal]);

  useEffect(() => {
    houseSyncTickRef.current?.();
  }, [worldMap, inHouse, placedFurniture, editFurnitureMode]);

  useEffect(() => {
    houseEnvSyncRef.current?.();
  }, [houseLightsOn, openDoors, lampStates]);

  useEffect(() => {
    if (houseDoorToggleSignal > 0) {
      pendingHouseDoorToggleRef.current = true;
    }
  }, [houseDoorToggleSignal]);

  useEffect(() => {
    if (houseLampToggleSignal > 0) {
      pendingHouseLampToggleRef.current = true;
    }
  }, [houseLampToggleSignal]);

  useEffect(() => {
    if (houseStandSignal > 0) {
      pendingHouseStandRef.current = true;
    }
  }, [houseStandSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let controls: OrbitControls | null = null;
    let stage: ReturnType<typeof createSkyIslandStage> | null = null;
    let valleyStage: ValleyStage | null = null;
    let coralStage: CoralIslandStage | null = null;
    let houseStage: HouseStageWorld | null = null;
    let rig: CritterCharacterRig | null = null;
    let jacob: JacobBearNpc | null = null;
    let monki: MonkiNpc | null = null;
    let pet: PetCompanion | null = null;
    let eggPet: EggPetCompanion | null = null;
    let townNpcs: TownNpcManager | null = null;
    let villagerManager: VillagerManager | null = null;
    let bugManager: BugWorldManager | null = null;
    let seaManager: SeaCreatureManager | null = null;
    const isValleyMap = worldMap === 'valley';
    const isCoralMap = worldMap === 'coral';

    const keysPressed: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysPressed[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };

    try {
      const init = createCompatibleRenderer(container);
      renderer = init.renderer;
      const { canvas, isSoftwareGl, isWebGL2 } = init;

      scene = new THREE.Scene();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 240);

      if (isValleyMap) {
        valleyStage = createValleyStage(scene);
        valleyStageRef.current = valleyStage;
        stageRef.current = null;
      } else if (isCoralMap) {
        coralStage = createCoralIslandStage(scene);
        valleyStageRef.current = null;
        stageRef.current = null;
      } else {
        stage = createSkyIslandStage(scene);
        stageRef.current = stage;
        valleyStageRef.current = null;
      }

      const activeGroundHeight = (x: number, z: number, curY?: number): number =>
        houseStage
          ? 0
          : valleyStage
            ? valleyStage.getGroundHeight(x, z, curY)
            : coralStage
              ? coralStage.getGroundHeight(x, z, curY)
              : stage
                ? stage.getGroundHeight(x, z, curY)
                : 0;

      const activeResolveCollision = (
        x: number,
        z: number,
        actorRadius = 0.36,
        curY = 0,
        airHeight = 0,
        isDragonFlying = false,
      ) =>
        houseStage
          ? houseStage.resolveCollision(x, z, actorRadius)
          : valleyStage
            ? valleyStage.resolveCollision(x, z, actorRadius, curY, airHeight, isDragonFlying)
            : coralStage
              ? coralStage.resolveCollision(x, z, actorRadius, curY, airHeight, isDragonFlying)
              : stage
                ? stage.resolveCollision(x, z, actorRadius, curY, airHeight, isDragonFlying)
                : { x, z };

      const spawn = valleyStage
        ? valleyStage.getSpawnPoint()
        : coralStage
          ? coralStage.getSpawnPoint()
          : stage!.getSpawnPoint();
      const vineZone = stage ? stage.getVineZone() : null;
      const balloonAnchor = valleyStage
        ? valleyStage.getBalloonAnchor()
        : stage
          ? stage.getBalloonAnchor()
          : null;
      const cloudBoatAnchor = coralStage
        ? coralStage.getCloudBoatAnchor()
        : stage
          ? stage.getCloudBoatAnchor()
          : null;
      const dockSignPos = coralStage ? coralStage.getDockSignPos() : null;
      const cloudBoatRayTargets = coralStage
        ? coralStage.getCloudBoatRayTargets()
        : stage
          ? stage.getCloudBoatRayTargets()
          : [];
      const fruitTreeNodes = stage
        ? stage.getFruitTreeNodes()
        : coralStage
          ? coralStage.getFruitTreeNodes()
          : [];
      const picnicSeats = stage
        ? stage.getPicnicSeats()
        : coralStage
          ? coralStage.getPicnicSeats()
          : [];
      const picnicCenter = stage
        ? stage.getPicnicCenter()
        : coralStage
          ? coralStage.getPicnicCenter()
          : { x: 0, z: 0 };
      const swingSeat: SwingSeatHandle | null = stage ? stage.getSwingSeat() : null;
      const springHorseSeats: WestParkSpringHorseHandle[] = stage
        ? stage.getUpperSpringHorses()
        : [];
      const springHorsesCenter = stage
        ? stage.getSpringHorsesCenter()
        : { x: -23.2, z: -16.4 };
      const ferrisSeat: WestParkFerrisSeatHandle | null = stage
        ? stage.getUpperFerrisSeat()
        : null;
      const clearSpringHorses = () => {
        for (const h of springHorseSeats) h.setOccupied(false);
      };
      const diningSeats = stage ? stage.getDiningSeats() : [];
      const diningTables = stage ? stage.getDiningTables() : [];
      const onsenSeats = stage ? stage.getOnsenSeats() : [];
      const onsenCenter = stage ? stage.getOnsenCenter() : null;
      const allSeats: PicnicSeatInfo[] = [
        ...picnicSeats,
        ...diningSeats,
        ...(swingSeat ? [swingSeat] : []),
        ...springHorseSeats,
        ...(ferrisSeat ? [ferrisSeat] : []),
      ];
      const questBoardAnchor = stage ? stage.getQuestBoardAnchor() : null;
      const questBoardRayTargets = stage ? stage.getQuestBoardRayTargets() : [];
      const caveSignAnchor = stage ? stage.getCaveSignAnchor() : null;
      const caveSignRayTargets = stage ? stage.getCaveSignRayTargets() : [];
      const soupPotAnchor = stage ? stage.getSoupPotAnchor() : null;
      const soupPotRayTargets = stage ? stage.getSoupPotRayTargets() : [];
      const westPark = stage ? stage.getWestPark() : null;
      const observatoryElevator = stage ? stage.getObservatoryElevator() : null;

      const valleyHomeAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getHomeAnchor()
        : null;
      const valleyHomeRayTargets = valleyStage
        ? valleyStage.getHomeRayTargets()
        : [];
      const valleyKitchenAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getKitchenAnchor()
        : null;
      const valleyKitchenRayTargets = valleyStage
        ? valleyStage.getKitchenRayTargets()
        : [];
      const valleyFarmerAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getFarmerAnchor()
        : null;
      const valleyFarmerRayTargets = valleyStage
        ? valleyStage.getFarmerRayTargets()
        : [];
      const valleyCowAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getCowAnchor()
        : null;
      const valleyCowRayTargets = valleyStage
        ? valleyStage.getCowRayTargets()
        : [];
      const valleyCoopAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getCoopAnchor()
        : null;
      const valleyCoopRayTargets = valleyStage
        ? valleyStage.getCoopRayTargets()
        : [];
      const valleySheepRayTargets = valleyStage
        ? valleyStage.getSheepRayTargets()
        : [];
      const valleyHiveAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getHiveAnchor()
        : null;
      const valleyHiveRayTargets = valleyStage
        ? valleyStage.getHiveRayTargets()
        : [];
      const valleyArtisanAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getArtisanAnchor()
        : null;
      const valleyArtisanRayTargets = valleyStage
        ? valleyStage.getArtisanRayTargets()
        : [];
      const valleyFeedMillAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getFeedMillAnchor()
        : null;
      const valleyFeedMillRayTargets = valleyStage
        ? valleyStage.getFeedMillRayTargets()
        : [];
      const valleyWellCanAnchor: ValleyInteractAnchor | null = valleyStage
        ? valleyStage.getWellCanAnchor()
        : null;
      const valleyWellCanRayTargets = valleyStage
        ? valleyStage.getWellCanRayTargets()
        : [];
      const valleyFarmPlotRayTargets = valleyStage
        ? valleyStage.getFarmPlotRayTargets()
        : [];

      if (pickFarmPlotAtClientPosRef) {
        pickFarmPlotAtClientPosRef.current = valleyStage
          ? (clientX: number, clientY: number): string | null => {
              const rect = canvas.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) return null;
              _pointerNdc.set(
                ((clientX - rect.left) / rect.width) * 2 - 1,
                -((clientY - rect.top) / rect.height) * 2 + 1,
              );
              _raycaster.setFromCamera(_pointerNdc, camera);
              const hits = _raycaster.intersectObjects(valleyFarmPlotRayTargets, false);
              if (hits.length === 0) return null;
              const pid = hits[0].object.userData.farmPlotId as string | undefined;
              return pid ?? null;
            }
          : null;
      }

      onInCaveChangeRef.current?.(false);
      onPicnicProximityRef.current?.(false, picnicSeats);
      onWestParkProximityRef.current?.({
        nearFossilCenter: false,
        nearCloudGallery: false,
        nearFerrisWheel: false,
        nearElevator: null,
        ridingElevator: false,
      });
      onNearWellCanChangeRef.current?.(false);
      onValleyProximityRef.current?.({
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
      onNearbyFarmPlotRef.current?.(null);

      camera.position.set(spawn.x, spawn.y + 4.35, spawn.z + 7.2);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI * 0.46; // Keep camera strictly above terrain so map rotation never clips underground
      controls.minDistance = 2.0;
      controls.maxDistance = 58;
      controls.target.set(spawn.x, spawn.y + 0.72, spawn.z);
      controls.update();

      let isUserDraggingCam = false;
      let manualCamCooldown = 0;

      controls.addEventListener('start', () => {
        isTransitioningCamRef.current = false;
        isUserDraggingCam = true;
        manualCamCooldown = 1.4;
      });
      controls.addEventListener('end', () => {
        isUserDraggingCam = false;
        manualCamCooldown = 1.4;
      });

      rig = new CritterCharacterRig(speciesRef.current, outfitRef.current);
      rig.setAction(actionRef.current);
      rig.setEquippedTool(equippedToolIdRef.current ?? null);
      rig.setHoldingWorldWateringCan(Boolean(holdingWateringCanRef.current));
      rig.root.position.set(spawn.x, spawn.y, spawn.z);
      rigRef.current = rig;
      scene.add(rig.root);

      const harvestNodes = stage ? stage.getHarvestNodes() : [];
      const nodeCharges = new Map<
        string,
        { remainingDrops: number; hitsLeftForNextDrop: number; rechargeAt: number }
      >();
      const randomHitsNeeded = () => 2 + Math.floor(Math.random() * 3); // 2, 3, or 4 hits randomly

      // Pooled chip burst particles (zero runtime allocations!)
      interface ChipParticle {
        mesh: THREE.Mesh;
        kind: 'wood' | 'stone';
        active: boolean;
        age: number;
        life: number;
        vx: number;
        vy: number;
        vz: number;
        rx: number;
        rz: number;
      }
      const woodChipGeo = new THREE.BoxGeometry(0.11, 0.032, 0.055);
      const woodChipMat = createToonMaterial('#D29258');
      const stoneChipGeo = new THREE.DodecahedronGeometry(0.05, 0);
      const stoneChipMat = createToonMaterial('#94A3B8');
      const chipPool: ChipParticle[] = [];
      for (let i = 0; i < 18; i++) {
        const wm = new THREE.Mesh(woodChipGeo, woodChipMat);
        wm.visible = false;
        scene.add(wm);
        chipPool.push({ mesh: wm, kind: 'wood', active: false, age: 0, life: 0.5, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0 });
        const sm = new THREE.Mesh(stoneChipGeo, stoneChipMat);
        sm.visible = false;
        scene.add(sm);
        chipPool.push({ mesh: sm, kind: 'stone', active: false, age: 0, life: 0.5, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0 });
      }

      const spawnChipBurst = (
        kind: 'tree' | 'rock',
        ox: number,
        oy: number,
        oz: number,
        awayX: number,
        awayZ: number,
      ) => {
        const want = kind === 'tree' ? 'wood' : 'stone';
        let spawned = 0;
        for (let i = 0; i < chipPool.length && spawned < 10; i++) {
          const p = chipPool[i];
          if (p.kind !== want || p.active) continue;
          p.active = true;
          p.age = 0;
          p.life = 0.42 + Math.random() * 0.22;
          const spread = (Math.random() - 0.5) * 2.2;
          const out = 1.6 + Math.random() * 2.2;
          p.vx = awayX * out - awayZ * spread;
          p.vz = awayZ * out + awayX * spread;
          p.vy = 2.4 + Math.random() * 2.6;
          p.rx = (Math.random() - 0.5) * 14;
          p.rz = (Math.random() - 0.5) * 14;
          p.mesh.position.set(
            ox + (Math.random() - 0.5) * 0.16,
            oy + (Math.random() - 0.5) * 0.14,
            oz + (Math.random() - 0.5) * 0.16,
          );
          p.mesh.scale.setScalar(0.85 + Math.random() * 0.5);
          p.mesh.visible = true;
          spawned++;
        }
      };

      // Pooled 3D ground drops (pop out on hit/pick, bounce, then swoosh into backpack)
      const DROP_ITEM_IDS = [
        'mat_wood',
        'mat_stone',
        'mat_bamboo',
        'mat_bamboo_shoot',
        'ing_apple',
        'ing_berry',
        'ing_coconut',
        'ore_iron',
        'ore_gold',
        'mat_diamond',
        'mat_fossil_shell',
        'mat_fossil_clam',
        'mushroom_common',
        'mushroom_glow_lantern',
        'mushroom_coral_shelf',
        'mushroom_golden_trumpet',
        'mushroom_amethyst_cluster',
        'mushroom_cave_jelly',
        'mushroom_cave_moonbell',
      ] as const;

      interface GroundDropSlot {
        group: THREE.Group;
        meshes: Record<string, THREE.Group>;
        active: boolean;
        itemId: string;
        phase: 'arc' | 'rest' | 'magnet';
        t: number;
        startX: number;
        startY: number;
        startZ: number;
        landX: number;
        landY: number;
        landZ: number;
      }
      const dropPool: GroundDropSlot[] = [];
      for (let i = 0; i < 16; i++) {
        const dg = new THREE.Group();
        const meshes: Record<string, THREE.Group> = {};
        for (const id of DROP_ITEM_IDS) {
          const m = buildItem3DMesh(id);
          m.scale.setScalar(
            id.startsWith('mushroom_')
              ? 1.05
              : id === 'ing_apple' || id === 'ing_berry' || id === 'ing_coconut'
                ? 0.95
                : 0.85,
          );
          m.visible = false;
          dg.add(m);
          meshes[id] = m;
        }
        dg.visible = false;
        scene.add(dg);
        dropPool.push({
          group: dg,
          meshes,
          active: false,
          itemId: 'mat_wood',
          phase: 'arc',
          t: 0,
          startX: 0,
          startY: 0,
          startZ: 0,
          landX: 0,
          landY: 0,
          landZ: 0,
        });
      }

      const spawnGroundDrop = (
        itemId: string,
        sx: number,
        sy: number,
        sz: number,
        lx: number,
        lz: number,
        refY: number,
      ) => {
        const slot = dropPool.find((d) => !d.active);
        if (!slot) {
          playPickupSound();
          onCollectDropItemRef.current?.(itemId);
          return;
        }
        const safeLanding = !houseStage
          ? activeResolveCollision(lx, lz, 0.18, refY, 0)
          : { x: lx, z: lz };
        slot.active = true;
        slot.itemId = itemId;
        slot.phase = 'arc';
        slot.t = 0;
        slot.startX = sx;
        slot.startY = sy;
        slot.startZ = sz;
        slot.landX = safeLanding.x;
        slot.landZ = safeLanding.z;
        slot.landY = activeGroundHeight(safeLanding.x, safeLanding.z, refY) + 0.06;
        for (const id of DROP_ITEM_IDS) {
          if (slot.meshes[id]) {
            slot.meshes[id].visible = id === itemId;
          }
        }
        slot.group.position.set(sx, sy, sz);
        slot.group.scale.setScalar(0.95);
        slot.group.visible = true;
      };

      // Pooled water droplets, soft dust puff & dirt chips
      const splashGeo = new THREE.SphereGeometry(0.052, 6, 5);
      const splashMat = createToonMaterial('#E6F9FF');
      const dustMat = createToonMaterial('#E7DFCE');
      const dirtMat = createToonMaterial('#7C4E29');
      interface SplashDrop {
        mesh: THREE.Mesh;
        active: boolean;
        age: number;
        life: number;
        vx: number;
        vy: number;
        vz: number;
        gravity: number;
      }
      const splashPool: SplashDrop[] = [];
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(splashGeo, splashMat);
        m.visible = false;
        scene.add(m);
        splashPool.push({
          mesh: m,
          active: false,
          age: 0,
          life: 0.45,
          vx: 0,
          vy: 0,
          vz: 0,
          gravity: 11.5,
        });
      }

      const spawnWaterSplashes = (
        wx: number,
        wy: number,
        wz: number,
        count: number,
        power: number,
        kind: boolean | 'dirt' = false,
      ) => {
        const isDirt = kind === 'dirt';
        const isDust = kind === true;
        let spawned = 0;
        for (let i = 0; i < splashPool.length && spawned < count; i++) {
          const p = splashPool[i];
          if (p.active) continue;
          p.active = true;
          p.age = 0;
          p.life = isDust ? 0.36 + Math.random() * 0.14 : 0.38 + Math.random() * 0.2;
          const a = Math.random() * Math.PI * 2;
          const spd = (0.45 + Math.random() * 0.95) * power;
          p.vx = Math.cos(a) * spd;
          p.vz = Math.sin(a) * spd;
          p.vy = isDust
            ? 0.8 + Math.random() * 0.9
            : (1.55 + Math.random() * 1.45) * Math.min(1.4, power);
          p.gravity = isDust ? 2.4 : 11.5;
          p.mesh.material = isDirt ? dirtMat : isDust ? dustMat : splashMat;
          p.mesh.position.set(
            wx + (Math.random() - 0.5) * 0.12,
            wy + 0.04,
            wz + (Math.random() - 0.5) * 0.12,
          );
          p.mesh.scale.setScalar(isDust ? 1.15 : 0.75 + Math.random() * 0.55);
          p.mesh.visible = true;
          spawned++;
        }
      };

      const ringGeo = new THREE.RingGeometry(0.11, 0.16, 18);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      interface WaterRing {
        mesh: THREE.Mesh;
        active: boolean;
        age: number;
        life: number;
        maxScale: number;
      }
      const ringPool: WaterRing[] = [];
      for (let i = 0; i < 6; i++) {
        const rm = new THREE.Mesh(ringGeo, ringMat.clone());
        rm.visible = false;
        rm.renderOrder = 4;
        scene.add(rm);
        ringPool.push({ mesh: rm, active: false, age: 0, life: 0.7, maxScale: 3.0 });
      }

      const spawnWaterRing = (wx: number, wy: number, wz: number, maxScale = 3.0, life = 0.68) => {
        for (let i = 0; i < ringPool.length; i++) {
          const r = ringPool[i];
          if (r.active) continue;
          r.active = true;
          r.age = 0;
          r.life = life;
          r.maxScale = maxScale;
          r.mesh.position.set(wx, wy + 0.025, wz);
          r.mesh.scale.setScalar(0.65);
          (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.78;
          r.mesh.visible = true;
          return;
        }
      };

      // Dual-track pooled roller-skate ground trail (4 triangles per stamp, zero GC)
      const skateTrailGeo = new THREE.BufferGeometry();
      const tw = 0.021;
      const tl = 0.17;
      const tx = 0.135;
      skateTrailGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array([
            -tx - tw, 0, -tl,
            -tx + tw, 0, -tl,
            -tx + tw, 0, tl,
            -tx - tw, 0, tl,
            tx - tw, 0, -tl,
            tx + tw, 0, -tl,
            tx + tw, 0, tl,
            tx - tw, 0, tl,
          ]),
          3,
        ),
      );
      skateTrailGeo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
      skateTrailGeo.computeVertexNormals();
      const skateTrailBaseMat = new THREE.MeshBasicMaterial({
        color: '#F1F5F9',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      interface SkateTrailStamp {
        mesh: THREE.Mesh;
        active: boolean;
        age: number;
        life: number;
      }
      const skateTrailPool: SkateTrailStamp[] = [];
      let skateTrailCursor = 0;
      for (let i = 0; i < 24; i++) {
        const tm = new THREE.Mesh(skateTrailGeo, skateTrailBaseMat.clone());
        tm.visible = false;
        tm.renderOrder = 3;
        scene.add(tm);
        skateTrailPool.push({ mesh: tm, active: false, age: 0, life: 0.34 });
      }
      const clearSkateTrails = () => {
        for (let i = 0; i < skateTrailPool.length; i++) {
          skateTrailPool[i].active = false;
          skateTrailPool[i].mesh.visible = false;
        }
      };
      const spawnSkateTrail = (wx: number, wy: number, wz: number, yaw: number) => {
        const stamp = skateTrailPool[skateTrailCursor];
        skateTrailCursor = (skateTrailCursor + 1) % skateTrailPool.length;
        stamp.active = true;
        stamp.age = 0;
        stamp.life = 0.34;
        stamp.mesh.position.set(wx, wy + 0.022, wz);
        stamp.mesh.rotation.set(0, yaw, 0);
        stamp.mesh.scale.set(1, 1, 1);
        (stamp.mesh.material as THREE.MeshBasicMaterial).opacity = 0.32;
        stamp.mesh.visible = true;
      };

      // World-space Fishing Bobber, Swimming Fish Shadow & Live Line
      const bobberMesh = buildBobberMesh('wood_classic');
      bobberMesh.visible = false;
      scene.add(bobberMesh);

      const fishShadow = buildFishShadowMesh();
      fishShadow.group.visible = false;
      fishShadow.group.renderOrder = 2;
      scene.add(fishShadow.group);

      const fishingLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const fishingLineMat = new THREE.LineBasicMaterial({
        color: '#F8FAFC',
        transparent: true,
        opacity: 0.9,
      });
      const fishingLine = new THREE.Line(fishingLineGeo, fishingLineMat);
      fishingLine.visible = false;
      fishingLine.frustumCulled = false;
      scene.add(fishingLine);

      if (!isValleyMap && stage) {
        const jacobStartY = stage.getGroundHeight(
          JACOB_INITIAL_SPAWN.x,
          JACOB_INITIAL_SPAWN.z,
          0,
        );
        jacob = new JacobBearNpc(
          JACOB_INITIAL_SPAWN.x,
          jacobStartY,
          JACOB_INITIAL_SPAWN.z,
        );
        jacobRef.current = jacob;
        scene.add(jacob.root);

        monki = new MonkiNpc(10.6);
        monkiRef.current = monki;
        scene.add(monki.root);
      } else {
        jacobRef.current = null;
        monkiRef.current = null;
      }

      pet = new PetCompanion(activePetIdRef.current ?? 'pet_mouse');
      pet.setPetType(activePetIdRef.current ?? null);
      pet.resetNearPlayer(
        spawn.x,
        spawn.y,
        spawn.z,
        0,
        activeGroundHeight,
        activeResolveCollision,
      );
      petRef.current = pet;
      scene.add(pet.root);

      eggPet = new EggPetCompanion();
      eggPet.setCreature(activeEggPetRef.current ?? null);
      eggPet.resetNearPlayer(
        spawn.x,
        spawn.y,
        spawn.z,
        0,
        activeGroundHeight,
        activeResolveCollision,
      );
      eggPetRef.current = eggPet;
      scene.add(eggPet.root);

      if (!isValleyMap && stage) {
        townNpcs = new TownNpcManager();
        townNpcManagerRef.current = townNpcs;
        scene.add(townNpcs.root);

        villagerManager = createVillagerManager(scene, stage.getGroundHeight);
        villagerManagerRef.current = villagerManager;

        bugManager = new BugWorldManager(stage.getGroundHeight, stage.resolveCollision);
        scene.add(bugManager.root);
      } else {
        townNpcManagerRef.current = null;
        villagerManagerRef.current = null;
      }

      if (coralStage) {
        seaManager = new SeaCreatureManager(coralStage.getSeabedHeight);
        scene.add(seaManager.group);
      }

      let playerY = spawn.y;
      let prevGroundY = spawn.y;
      let velY = 0;
      let isAirborne = false;
      let isDiving = false;
      let lastDivingEmitKey = '';
      let isClimbing = false;
      let climbProgress = 0;
      let climbAnimPhase = 0;
      let vineCooldown = 0;
      let activeSeatId: number | null = null;
      let lastNearBalloon = false;
      let lastNearCloudBoat = false;
      let lastNearDockGuide = false;
      let lastSeatZoneKey = '';
      let activeZoneSeats: PicnicSeatInfo[] = [];
      let lastNearJacob = false;
      let lastNearMonki = false;
      let lastNearQuestBoard = false;
      let lastNearCaveSign = false;
      let lastNearSoupPot = false;
      let lastWestParkProx: {
        nearFossilCenter: boolean;
        nearCloudGallery: boolean;
        nearFerrisWheel: boolean;
        nearElevator: 'bottom' | 'top' | null;
        ridingElevator: boolean;
      } = {
        nearFossilCenter: false,
        nearCloudGallery: false,
        nearFerrisWheel: false,
        nearElevator: null,
        ridingElevator: false,
      };
      let elevRideState: 'idle' | 'going-up' | 'going-down' = 'idle';
      let elevRideProgress = 0;
      let lastNearestTownNpcId: TownBuildingId | null = null;
      let lastNearestVillagerId: string | null = null;
      let lastNearbyHarvestId: string | null = null;
      let activeNearestHarvest: HarvestNodeInfo | null = null;
      let lastNearbyFruitKey = '';
      let activeNearestFruit: FruitTreeInfo | null = null;
      let lastNearbyPlotKey = '';
      let lastNearWellCan = false;
      let lastWellCanHeld: boolean | null = null;
      let inCaveRuntime = false;
      const _swingPos = new THREE.Vector3();
      let lastValleyProx = {
        nearHome: false,
        nearKitchen: false,
        nearFarmer: false,
        nearCow: false,
        nearCoop: false,
        nearSheep: false,
        nearHive: false,
        nearArtisan: false,
        nearFeedMill: false,
      };
      let swingLockTimer = 0;
      let swingTargetYaw = 0;
      let pendingNetDust: { timer: number; x: number; y: number; z: number } | null = null;
      let pendingTongsImpact: {
        timer: number;
        x: number;
        y: number;
        z: number;
        diving: boolean;
      } | null = null;
      let netCooldownTimer = 0;
      let tongsCooldownTimer = 0;

      // Fishing runtime state
      let fishingPhase: FishingPhase = 'idle';
      let lastCanFish = false;
      let activeWaterSpot: WaterFishingSpot | null = null;
      let castWaterSpot: WaterFishingSpot | null = null;
      let fishPhaseTimer = 0;
      let fishCastStartX = 0;
      let fishCastStartY = 0;
      let fishCastStartZ = 0;
      let fishShadowX = 0;
      let fishShadowZ = 0;
      let fishShadowStartX = 0;
      let fishShadowStartZ = 0;
      let fishShadowYaw = 0;
      let totalNibbles = 3;
      let nibbleIndex = 0;
      let nibbleSubState: 'pause' | 'dip' = 'pause';
      let nibbleSubTimer = 0;
      let pullElapsed = 0;
      let pullSpeedBoost = 1;
      let reelSplashAccum = 0;
      let reelRingAccum = 0;
      let reelSfxAccum = 0;
      let pendingFishRoll: { def: FishDef; weightKg: number; xuValue: number } | null = null;
      let pendingSeaRoll: { def: SeaCreatureDef; weightKg: number; xuValue: number } | null = null;

      let activeCaughtBug: CaughtBugEntry | null = null;
      let activeCaughtSea: CaughtSeaEntry | null = null;
      let lastSyncedShowcaseKey = '';
      let currentPlayerSpeed = 0;
      let cavePortalCooldown = 0;
      let lastMoveWorldAngle = 0;
      let lastStickNormX = 0;
      let lastStickNormZ = 0;
      let lastMoveInputLen = 0;
      let portalInputLock: {
        stickX: number;
        stickZ: number;
        worldAngle: number;
        remainingSec: number;
      } | null = null;
      let skateTrailDistAccum = 0;
      let prevSkatePosX = spawn.x;
      let prevSkatePosZ = spawn.z;
      let dragonBankingRoll = 0;

      // House interior dynamic runtime state (embedded cleanly inside Valley scene)
      const selectionRingGeo = new THREE.RingGeometry(0.84, 1.0, 28);
      selectionRingGeo.rotateX(-Math.PI / 2);
      const selectionRingMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const selectionRing = new THREE.Mesh(selectionRingGeo, selectionRingMat);
      selectionRing.visible = false;
      selectionRing.renderOrder = 6;
      scene.add(selectionRing);

      let wasInHouse = false;
      let houseExitDispatched = false;
      let valleyReturnPos: { x: number; y: number; z: number } | null = null;
      let housePoseState: {
        kind: 'sit' | 'sleep' | 'bath';
        x: number;
        y: number;
        z: number;
        rotY: number;
        standX: number;
        standZ: number;
        furnitureId: string | null;
      } | null = null;
      let activeBedId: string | null = null;
      let activeBathtubId: string | null = null;
      let lastHomeSpotX = HOUSE_ENTRY_SPAWN.x;
      let lastHomeSpotZ = HOUSE_ENTRY_SPAWN.z;
      let lastHouseDoorKey = '';
      let lastHouseLampKey = '';
      let nearbyHouseDoorId: string | null = null;
      let nearbyHouseLampId: string | null = null;
      const houseDarkBg = new THREE.Color('#000000');
      let savedValleyBg: THREE.Color | THREE.Texture | null = null;
      let savedValleyFog: THREE.Fog | THREE.FogExp2 | null = null;
      let manualDoorLock: Record<string, 'open' | 'closed'> = {};

      const syncHouseEnvInPlace = () => {
        if (!houseStage) return;
        houseStage.setHouseLightsOn(houseLightsOnRef.current);
        const curDoors = openDoorsRef.current ?? {};
        for (const door of houseStage.doors) {
          const wantOpen = Boolean(curDoors[door.id]);
          if (door.isOpen !== wantOpen) {
            door.setOpen(wantOpen);
          }
        }
        const curLamps = lampStatesRef.current ?? {};
        for (const lamp of houseStage.getHouseLamps()) {
          const wantOn = curLamps[lamp.id] ?? true;
          houseStage.setLampOn(lamp.id, wantOn);
        }
      };

      const syncHouseWorld = () => {
        if (!scene || !rig) return;
        const wantHouse = Boolean(isValleyMap && inHouseRef.current && valleyStage);
        if (!wantHouse) {
          if (houseStage) {
            scene.remove(houseStage.group);
            houseStage.dispose();
            houseStage = null;
          }
          selectionRing.visible = false;
          if (wasInHouse) {
            wasInHouse = false;
            houseExitDispatched = false;
            housePoseState = null;
            activeBedId = null;
            activeBathtubId = null;
            nearbyHouseDoorId = null;
            nearbyHouseLampId = null;
            lastHouseDoorKey = '';
            lastHouseLampKey = '';
            manualDoorLock = {};
            if (savedValleyBg) {
              scene.background = savedValleyBg;
              savedValleyBg = null;
            }
            if (savedValleyFog) {
              scene.fog = savedValleyFog;
              savedValleyFog = null;
            }
            onHousePoseChangeRef.current?.(null);
            onNearbyHouseDoorChangeRef.current?.(null);
            onNearbyHouseLampChangeRef.current?.(null);
            if (valleyStage) {
              valleyStage.group.visible = true;
            }
            const ret =
              valleyReturnPos ??
              (valleyHomeAnchor
                ? {
                    x: valleyHomeAnchor.groundX,
                    y: valleyStage
                      ? valleyStage.getGroundHeight(
                          valleyHomeAnchor.groundX,
                          valleyHomeAnchor.groundZ,
                        )
                      : 0,
                    z: valleyHomeAnchor.groundZ + 0.55,
                  }
                : valleyStage?.getSpawnPoint() ?? { x: 0, y: 0, z: 0 });
            rig.root.position.set(ret.x, ret.y, ret.z);
            rig.root.rotation.set(0, 0, 0);
            playerY = ret.y;
            prevGroundY = ret.y;
            velY = 0;
            isAirborne = false;
            pet?.resetNearPlayer(
              ret.x,
              ret.y,
              ret.z,
              0,
              activeGroundHeight,
              activeResolveCollision,
            );
            controls!.maxDistance = 58;
            isTransitioningCamRef.current = true;
            clearSkateTrails();
            prevSkatePosX = ret.x;
            prevSkatePosZ = ret.z;
            skateTrailDistAccum = 0;
            if (lastMoveInputLen > 0.1) {
              portalInputLock = {
                stickX: lastStickNormX,
                stickZ: lastStickNormZ,
                worldAngle: lastMoveWorldAngle,
                remainingSec: 2.0,
              };
            }
          }
          return;
        }

        const enteringNow = !wasInHouse;
        if (enteringNow) {
          valleyReturnPos = valleyHomeAnchor
            ? {
                x: valleyHomeAnchor.groundX,
                y: valleyStage
                  ? valleyStage.getGroundHeight(
                      valleyHomeAnchor.groundX,
                      valleyHomeAnchor.groundZ,
                    )
                  : 0,
                z: valleyHomeAnchor.groundZ + 0.55,
              }
            : { x: rig.root.position.x, y: playerY, z: rig.root.position.z };
          wasInHouse = true;
          houseExitDispatched = false;
          housePoseState = null;
          activeBedId = null;
          activeBathtubId = null;
          lastHouseDoorKey = '';
          lastHouseLampKey = '';
          manualDoorLock = {};
          if (!savedValleyBg) {
            savedValleyBg = scene.background as THREE.Color | THREE.Texture | null;
          }
          if (!savedValleyFog && scene.fog) {
            savedValleyFog = scene.fog as THREE.Fog | THREE.FogExp2;
          }
          scene.background = houseDarkBg;
          scene.fog = null;
          onHousePoseChangeRef.current?.(null);
          valleyStage!.group.visible = false;
          cancelFishingSession(true);
          cancelBugShowcase(true);
        }

        if (houseStage) {
          scene.remove(houseStage.group);
          houseStage.dispose();
          houseStage = null;
        }

        houseStage = buildHouseStage({
          placedFurniture: placedFurnitureRef.current ?? [],
          editFurnitureMode: Boolean(editFurnitureModeRef.current),
          houseLightsOn: houseLightsOnRef.current,
          openDoors: openDoorsRef.current,
          lampStates: lampStatesRef.current,
        });
        scene.add(houseStage.group);

        if (activeBedId) {
          houseStage.setActiveBed(activeBedId);
        }
        if (activeBathtubId) {
          houseStage.setActiveBathtub(activeBathtubId);
        }

        if (enteringNow) {
          rig.root.position.set(HOUSE_ENTRY_SPAWN.x, 0, HOUSE_ENTRY_SPAWN.z);
          rig.root.rotation.set(0, Math.PI, 0);
          playerY = 0;
          prevGroundY = 0;
          velY = 0;
          isAirborne = false;
          lastHomeSpotX = HOUSE_ENTRY_SPAWN.x;
          lastHomeSpotZ = HOUSE_ENTRY_SPAWN.z;
          onHomeSpotChangeRef.current?.(HOUSE_ENTRY_SPAWN.x, HOUSE_ENTRY_SPAWN.z);
          pet?.resetNearPlayer(
            HOUSE_ENTRY_SPAWN.x,
            0,
            HOUSE_ENTRY_SPAWN.z,
            Math.PI,
            activeGroundHeight,
            activeResolveCollision,
          );
          if (controls) {
            controls.maxDistance = 26;
            camera.position.set(
              HOUSE_ENTRY_SPAWN.x,
              4.35,
              HOUSE_ENTRY_SPAWN.z + 7.2,
            );
            controls.target.set(HOUSE_ENTRY_SPAWN.x, 0.72, HOUSE_ENTRY_SPAWN.z);
            controls.update();
          }
          isTransitioningCamRef.current = false;
        }
      };

      houseSyncTickRef.current = syncHouseWorld;
      houseEnvSyncRef.current = syncHouseEnvInPlace;
      if (isValleyMap && inHouseRef.current) {
        syncHouseWorld();
      }

      const triggerElevatorRide = () => {
        if (!observatoryElevator || elevRideState !== 'idle' || isClimbing || inCaveRuntime) {
          return;
        }
        if (playerY >= observatoryElevator.deckY - 3.5) {
          const distTop = Math.hypot(
            rig!.root.position.x - observatoryElevator.boardTopX,
            rig!.root.position.z - observatoryElevator.boardTopZ,
          );
          if (distTop < 3.6) {
            clearActiveAction();
            activeSeatId = null;
            swingSeat?.setOccupied(false);
            clearSpringHorses();
            ferrisSeat?.setOccupied(false);
            isAirborne = false;
            velY = 0;
            elevRideState = 'going-down';
            elevRideProgress = 1;
            observatoryElevator.setProgress(1);
            rig!.root.rotation.y = Math.PI / 2;
            rig!.root.rotation.x = 0;
            playElevatorMoveSound('down', 3.6);
          }
        } else if (playerY >= 10.0 && playerY < 16.0) {
          const distBot = Math.hypot(
            rig!.root.position.x - observatoryElevator.cabinX,
            rig!.root.position.z - observatoryElevator.cabinZ,
          );
          if (distBot < 3.6) {
            clearActiveAction();
            activeSeatId = null;
            swingSeat?.setOccupied(false);
            clearSpringHorses();
            ferrisSeat?.setOccupied(false);
            isAirborne = false;
            velY = 0;
            elevRideState = 'going-up';
            elevRideProgress = 0;
            observatoryElevator.setProgress(0);
            rig!.root.rotation.y = -Math.PI / 2;
            rig!.root.rotation.x = 0;
            playElevatorMoveSound('up', 3.6);
          }
        }
      };

      const cancelBugShowcase = (resetCam = false) => {
        if (!activeCaughtBug) return;
        activeCaughtBug = null;
        rig?.setCaughtBug(null);
        if (resetCam) {
          isTransitioningCamRef.current = true;
        }
      };

      const cancelSeaShowcase = (resetCam = false) => {
        if (!activeCaughtSea) return;
        activeCaughtSea = null;
        rig?.setCaughtSea(null);
        if (resetCam) {
          isTransitioningCamRef.current = true;
        }
      };

      const cancelFishingSession = (resetCam = false) => {
        if (fishingPhase === 'idle') return;
        const wasCaught = fishingPhase === 'caught';
        fishingPhase = 'idle';
        castWaterSpot = null;
        pendingFishRoll = null;
        pendingSeaRoll = null;
        bobberMesh.visible = false;
        fishShadow.group.visible = false;
        fishingLine.visible = false;
        rig?.setCaughtFish(null);
        rig?.setCaughtSea(null);
        rig?.setFishingPose('none', 0);
        if (wasCaught || resetCam) {
          isTransitioningCamRef.current = true;
        }
        onFishingStateChangeRef.current?.('idle', null);
      };

      let pendingImpact: {
        node: HarvestNodeInfo;
        timer: number;
        hitDirX: number;
        hitDirZ: number;
        toolId: string;
      } | null = null;
      let lastSurface: SurfaceType = stage
        ? stage.getSurfaceType(spawn.x, spawn.z, playerY)
        : 'grass';
      onSurfaceChangeRef.current?.(lastSurface);

      const clearActiveAction = () => {
        if (actionRef.current !== 'idle' && rig) {
          actionRef.current = 'idle';
          rig.setAction('idle');
          onActionCancelRef.current?.();
        }
      };

      let manualTargetPlotId: string | null = null;
      let bushHoverPos: { x: number; z: number } | null = null;
      let terraHoverPos: { x: number; z: number } | null = null;
      const valleyGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const groundHitPt = new THREE.Vector3();

      // Exact 3D body raycast + Hay Day plot click selection & nectar bush placement & Terraforming
      let downX = 0;
      let downY = 0;
      let downTime = 0;
      let downId = -1;
      const onCanvasPointerMove = (e: PointerEvent) => {
        if (!valleyStage) return;
        const needBush = placingNectarBushRef.current;
        const needTerra = terraformModeRef.current;
        if (!needBush && !needTerra) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        _pointerNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        _raycaster.setFromCamera(_pointerNdc, camera);
        if (needTerra) {
          const hits = _raycaster.intersectObject(valleyStage.getTerrainRayMesh(), false);
          if (hits.length > 0) {
            terraHoverPos = { x: hits[0].point.x, z: hits[0].point.z };
          }
        }
        if (needBush && _raycaster.ray.intersectPlane(valleyGroundPlane, groundHitPt)) {
          bushHoverPos = { x: groundHitPt.x, z: groundHitPt.z };
        }
      };
      const onCanvasPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
        downTime = performance.now();
        downId = e.pointerId;

        if (valleyStage && !placingNectarBushRef.current && valleyFarmPlotRayTargets.length > 0) {
          const rect = canvas.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            _pointerNdc.set(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            );
            _raycaster.setFromCamera(_pointerNdc, camera);
            const plotHits = _raycaster.intersectObjects(valleyFarmPlotRayTargets, false);
            if (plotHits.length > 0) {
              const pid = plotHits[0].object.userData.farmPlotId as string | undefined;
              if (pid) {
                manualTargetPlotId = pid;
                if (activeHighlightedPlotIdRef) {
                  activeHighlightedPlotIdRef.current = pid;
                }
              }
            }
          }
        }
      };
      const onCanvasPointerUp = (e: PointerEvent) => {
        if (e.pointerId !== downId) return;
        downId = -1;
        if (!rig) return;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 9) return;
        if (performance.now() - downTime > 380) return;
        if (isClimbing) return;

        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        _pointerNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        _raycaster.setFromCamera(_pointerNdc, camera);

        if (valleyStage && placingNectarBushRef.current) {
          if (_raycaster.ray.intersectPlane(valleyGroundPlane, groundHitPt)) {
            const gx = groundHitPt.x;
            const gz = groundHitPt.z;
            bushHoverPos = { x: gx, z: gz };
            if (valleyStage.isValidNectarBushPos(gx, gz)) {
              onPlaceNectarBushRef.current?.(gx, gz);
            } else {
              onBugAlertRef.current?.(
                'Hãy chạm vào bãi cỏ trống trong vòng tròn quanh Cây Tổ Ong để đặt Bụi Hoa Mật!',
              );
            }
          }
          return;
        }

        if (valleyStage && terraformModeRef.current) {
          const bridgeTargets = valleyStage.getBridgeRayTargets();
          if (bridgeTargets.length > 0 && _raycaster.intersectObjects(bridgeTargets, false).length > 0) {
            soundFX.tap();
            onInteractBridgeRef.current?.();
            return;
          }
          const tHits = _raycaster.intersectObject(valleyStage.getTerrainRayMesh(), false);
          if (tHits.length > 0) {
            const pt = tHits[0].point;
            terraHoverPos = { x: pt.x, z: pt.z };
            const snapped = valleyStage.snapTerraformCell(pt.x, pt.z);
            if (snapped.valid) {
              soundFX.tap();
              onApplyTerraformTileRef.current?.(
                snapped.gx,
                snapped.gz,
                terraformBrushRef.current,
              );
            } else {
              onBugAlertRef.current?.(
                'Hãy chạm vào bãi cỏ trống ngoài ruộng, suối & nhà cửa để lát đường!',
              );
            }
          }
          return;
        }

        // Strictly check exact 3D pet & egg/creature pet body meshes
        if (pet && pet.root.visible) {
          const petHits = _raycaster.intersectObjects(pet.rayTargets, false);
          if (petHits.length > 0) {
            onInteractPetRef.current?.();
            return;
          }
        }
        if (eggPet && eggPet.root.visible) {
          const eggHits = _raycaster.intersectObjects(eggPet.rayTargets, false);
          if (eggHits.length > 0) {
            onInteractEggPetRef.current?.();
            return;
          }
        }

        if (houseStage) {
          if (editFurnitureModeRef.current) {
            const hits = _raycaster.intersectObjects(houseStage.clickTargets, true);
            const selId = selectedFurnitureIdRef.current;
            const placedList = placedFurnitureRef.current ?? [];
            const selPlaced = selId
              ? placedList.find((p) => p.instanceId === selId) ?? null
              : null;
            const selCat = selPlaced ? FURNITURE_BY_ID[selPlaced.catalogId] : null;
            const isSelStackable = Boolean(
              selCat &&
                !selCat.wallMount &&
                !selCat.walkable &&
                selCat.kind !== 'floor_paint' &&
                selCat.kind !== 'wall_paint' &&
                selCat.kind !== 'kitchen_l_counter',
            );
            let firstWallHitPoint: THREE.Vector3 | null = null;
            let firstWallHitId: string | undefined;

            for (const h of hits) {
              let obj: THREE.Object3D | null = h.object;
              while (obj && (!obj.userData || !obj.userData.kind)) {
                obj = obj.parent;
              }
              if (obj && obj.userData.furnitureId) {
                const hitFid = obj.userData.furnitureId as string;
                if (selId && isSelStackable && hitFid !== selId) {
                  const hitPlaced = placedList.find((p) => p.instanceId === hitFid);
                  const hitCat = hitPlaced ? FURNITURE_BY_ID[hitPlaced.catalogId] : null;
                  if (
                    hitPlaced &&
                    hitCat &&
                    !hitCat.wallMount &&
                    hitCat.surfaceHeight &&
                    isPointOnFurnitureSurface(h.point.x, h.point.z, hitPlaced, hitCat)
                  ) {
                    soundFX.tap();
                    onMoveFurnitureRef.current?.(selId, h.point.x, h.point.z);
                    return;
                  }
                }
                soundFX.tap();
                onSelectFurnitureRef.current?.(hitFid);
                return;
              }
              if (!firstWallHitPoint && obj && obj.userData.kind === 'house_wall') {
                firstWallHitPoint = h.point;
                firstWallHitId = obj.userData.wallId as string | undefined;
              }
            }

            if (selId) {
              if (selCat?.wallMount && selPlaced) {
                let refPt = firstWallHitPoint;
                if (!refPt && houseStage.groundMesh) {
                  const gHits = _raycaster.intersectObject(houseStage.groundMesh, false);
                  if (gHits.length > 0) refPt = gHits[0].point;
                }
                if (refPt) {
                  const snapped = snapPointToNearestWall(
                    refPt.x,
                    refPt.z,
                    selCat,
                    camera.position,
                    houseStage.wallSurfaces,
                    placedList,
                    selId,
                    firstWallHitPoint ? firstWallHitId : undefined,
                    firstWallHitPoint ? firstWallHitPoint.y : undefined,
                    selPlaced.y,
                  );
                  if (snapped.blocked) {
                    soundFX.tap();
                    onBugAlertRef.current?.(
                      'Chỗ tường này đang có vật cản (cửa hoặc đồ cao)!',
                    );
                  } else {
                    soundFX.tap();
                    onMoveFurnitureRef.current?.(
                      selId,
                      snapped.x,
                      snapped.z,
                      snapped.rotY,
                      snapped.y,
                    );
                  }
                }
              } else if (houseStage.groundMesh) {
                const gHits = _raycaster.intersectObject(houseStage.groundMesh, false);
                if (gHits.length > 0) {
                  const pt = gHits[0].point;
                  soundFX.tap();
                  onMoveFurnitureRef.current?.(selId, pt.x, pt.z);
                }
              }
            }
            return;
          }

          // Normal Mode inside 3D House
          const houseHits = _raycaster.intersectObjects(houseStage.clickTargets, true);
          for (const h of houseHits) {
            let obj: THREE.Object3D | null = h.object;
            while (obj && (!obj.userData || !obj.userData.kind)) {
              obj = obj.parent;
            }
            if (!obj || !obj.userData.kind) continue;
            const data = obj.userData;
            const kind = data.kind as string;
            if (kind === 'house_wall') continue;

            if (kind === 'exit') {
              soundFX.enterDoor();
              houseExitDispatched = true;
              onExitHouseRef.current?.();
              return;
            }
            if (kind === 'house_door') {
              const doorId = data.doorId as string;
              const door = houseStage.doors.find((d) => d.id === doorId);
              if (door) {
                const nextOpen = !door.isOpen;
                door.setOpen(nextOpen);
                manualDoorLock[door.id] = nextOpen ? 'open' : 'closed';
                openDoorsRef.current = {
                  ...openDoorsRef.current,
                  [door.id]: nextOpen,
                };
                onHouseEnvChangeRef.current?.({
                  houseLightsOn: houseLightsOnRef.current,
                  openDoors: { ...openDoorsRef.current },
                  lampStates: { ...lampStatesRef.current },
                });
                soundFX.enterDoor();
              }
              return;
            }
            if (kind === 'lamp') {
              const fid = data.furnitureId as string;
              const label = (data.label as string) || 'Đèn';
              const nextOn = !(lampStatesRef.current[fid] ?? true);
              lampStatesRef.current = { ...lampStatesRef.current, [fid]: nextOn };
              houseStage.setLampOn(fid, nextOn);
              onHouseEnvChangeRef.current?.({
                houseLightsOn: houseLightsOnRef.current,
                openDoors: { ...openDoorsRef.current },
                lampStates: { ...lampStatesRef.current },
              });
              soundFX.tap();
              onHouseInteractBoostRef.current?.(
                0,
                0,
                nextOn ? `Đã bật ${label}!` : `Đã tắt ${label}.`,
              );
              return;
            }
            if (kind === 'sofa') {
              activeBedId = null;
              activeBathtubId = null;
              houseStage.setActiveBed(null);
              houseStage.setActiveBathtub(null);
              housePoseState = {
                kind: 'sit',
                x: (data.seatX as number) ?? -2.38,
                y: (data.seatY as number) ?? 0.52,
                z: (data.seatZ as number) ?? 1.3,
                rotY: (data.sitRotY as number) ?? Math.PI / 2,
                standX: (data.tx as number) ?? rig.root.position.x,
                standZ: (data.tz as number) ?? rig.root.position.z,
                furnitureId: (data.furnitureId as string) ?? null,
              };
              soundFX.sparkle();
              onHousePoseChangeRef.current?.('sit');
              onHouseInteractBoostRef.current?.(
                0,
                6,
                'Ngồi thư giãn thật êm ái! (+Vui vẻ)',
              );
              return;
            }
            if (kind === 'bed') {
              const bedId =
                typeof data.furnitureId === 'string' ? data.furnitureId : null;
              activeBathtubId = null;
              houseStage.setActiveBathtub(null);
              activeBedId = bedId;
              houseStage.setActiveBed(bedId);
              housePoseState = {
                kind: 'sleep',
                x: (data.seatX as number) ?? 2.35,
                y: (data.seatY as number) ?? 0.65,
                z: (data.seatZ as number) ?? -3.1,
                rotY: (data.sitRotY as number) ?? 0,
                standX: (data.tx as number) ?? rig.root.position.x,
                standZ: (data.tz as number) ?? rig.root.position.z,
                furnitureId: bedId,
              };
              soundFX.nap();
              onHousePoseChangeRef.current?.('sleep');
              onHouseInteractBoostRef.current?.(
                100,
                10,
                (data.sleepMessage as string | undefined) ||
                  'Ngủ một giấc thật ngon! (+Đầy Năng lượng)',
              );
              return;
            }
            if (kind === 'bathtub') {
              const tubId =
                typeof data.furnitureId === 'string' ? data.furnitureId : null;
              activeBedId = null;
              houseStage.setActiveBed(null);
              activeBathtubId = tubId;
              houseStage.setActiveBathtub(tubId);
              housePoseState = {
                kind: 'bath',
                x: (data.seatX as number) ?? 9.2,
                y: (data.seatY as number) ?? 0.245,
                z: (data.seatZ as number) ?? -7.8,
                rotY: (data.sitRotY as number) ?? Math.PI / 2,
                standX: (data.tx as number) ?? rig.root.position.x,
                standZ: (data.tz as number) ?? rig.root.position.z,
                furnitureId: tubId,
              };
              soundFX.splash();
              onHousePoseChangeRef.current?.('bath');
              onHouseInteractBoostRef.current?.(
                5,
                12,
                'Ngâm bồn tắm nước ấm thật sảng khoái! (+Vui vẻ)',
              );
              return;
            }
            if (kind === 'wardrobe') {
              soundFX.sparkle();
              onOpenWardrobeRef.current?.();
              return;
            }
            if (
              kind === 'microwave' ||
              kind === 'mini_oven' ||
              kind === 'kitchen_counter'
            ) {
              soundFX.sparkle();
              onInteractKitchenRef.current?.();
              return;
            }
            if (
              kind === 'doll_display' ||
              kind === 'aquarium_display' ||
              kind === 'insect_display'
            ) {
              const fid = data.furnitureId as string;
              soundFX.sparkle();
              onOpenFurnitureDisplayRef.current?.(fid);
              return;
            }
          }
          if (petMenuOpenRef.current) {
            onClosePetMenuRef.current?.();
          }
          return;
        }

        if (valleyStage) {
          if (valleyHomeAnchor) {
            const hd = Math.hypot(
              rig.root.position.x - valleyHomeAnchor.groundX,
              rig.root.position.z - valleyHomeAnchor.groundZ,
            );
            if (hd <= 4.2 && _raycaster.intersectObjects(valleyHomeRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractHomeRef.current?.();
              return;
            }
          }
          if (valleyKitchenAnchor) {
            const kd = Math.hypot(
              rig.root.position.x - valleyKitchenAnchor.groundX,
              rig.root.position.z - valleyKitchenAnchor.groundZ,
            );
            if (kd <= 4.4 && _raycaster.intersectObjects(valleyKitchenRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractKitchenRef.current?.();
              return;
            }
          }
          if (valleyFarmerAnchor) {
            const fd = Math.hypot(
              rig.root.position.x - valleyFarmerAnchor.groundX,
              rig.root.position.z - valleyFarmerAnchor.groundZ,
            );
            if (fd <= 4.4 && _raycaster.intersectObjects(valleyFarmerRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractFarmerRef.current?.();
              return;
            }
          }
          const liveCowAnchor = valleyStage.getCowAnchor();
          const cd = Math.hypot(
            rig.root.position.x - liveCowAnchor.groundX,
            rig.root.position.z - liveCowAnchor.groundZ,
          );
          if (cd <= 4.8 && _raycaster.intersectObjects(valleyCowRayTargets, false).length > 0) {
            onClosePetMenuRef.current?.();
            onInteractCowRef.current?.();
            return;
          }
          const liveSheepAnchor = valleyStage.getSheepAnchor();
          const sd = Math.hypot(
            rig.root.position.x - liveSheepAnchor.groundX,
            rig.root.position.z - liveSheepAnchor.groundZ,
          );
          if (sd <= 4.8 && _raycaster.intersectObjects(valleySheepRayTargets, false).length > 0) {
            onClosePetMenuRef.current?.();
            onInteractSheepRef.current?.();
            return;
          }
          if (valleyCoopAnchor) {
            const cod = Math.hypot(
              rig.root.position.x - valleyCoopAnchor.groundX,
              rig.root.position.z - valleyCoopAnchor.groundZ,
            );
            if (cod <= 4.8 && _raycaster.intersectObjects(valleyCoopRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractCoopRef.current?.();
              return;
            }
          }
          if (valleyHiveAnchor) {
            const hd = Math.hypot(
              rig.root.position.x - valleyHiveAnchor.groundX,
              rig.root.position.z - valleyHiveAnchor.groundZ,
            );
            if (hd <= 4.6 && _raycaster.intersectObjects(valleyHiveRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractHiveRef.current?.();
              return;
            }
          }
          if (valleyArtisanAnchor) {
            const ad = Math.hypot(
              rig.root.position.x - valleyArtisanAnchor.groundX,
              rig.root.position.z - valleyArtisanAnchor.groundZ,
            );
            if (ad <= 4.6 && _raycaster.intersectObjects(valleyArtisanRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractArtisanRef.current?.();
              return;
            }
          }
          if (valleyFeedMillAnchor) {
            const fmd = Math.hypot(
              rig.root.position.x - valleyFeedMillAnchor.groundX,
              rig.root.position.z - valleyFeedMillAnchor.groundZ,
            );
            if (fmd <= 4.6 && _raycaster.intersectObjects(valleyFeedMillRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractFeedMillRef.current?.();
              return;
            }
          }
          if (valleyWellCanAnchor) {
            const wd = Math.hypot(
              rig.root.position.x - valleyWellCanAnchor.groundX,
              rig.root.position.z - valleyWellCanAnchor.groundZ,
            );
            if (wd <= 4.0 && _raycaster.intersectObjects(valleyWellCanRayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              onInteractWellCanRef.current?.();
              return;
            }
          }
          const bushRayTargets = valleyStage.getNectarBushRayTargets();
          if (bushRayTargets.length > 0) {
            const bushHits = _raycaster.intersectObjects(bushRayTargets, false);
            if (bushHits.length > 0) {
              const bid = bushHits[0].object.userData.nectarBushId as string | undefined;
              if (bid) {
                onInteractHiveRef.current?.();
                return;
              }
            }
          }
          if (valleyFarmPlotRayTargets.length > 0) {
            const plotHits = _raycaster.intersectObjects(valleyFarmPlotRayTargets, false);
            if (plotHits.length > 0) {
              const pid = plotHits[0].object.userData.farmPlotId as string | undefined;
              if (pid) {
                manualTargetPlotId = pid;
                if (activeHighlightedPlotIdRef) {
                  activeHighlightedPlotIdRef.current = pid;
                }
                onClosePetMenuRef.current?.();
                onTapFarmPlotRef.current?.(pid);
                return;
              }
            }
          }
          const bridgeTargets = valleyStage.getBridgeRayTargets();
          if (bridgeTargets.length > 0) {
            const brHits = _raycaster.intersectObjects(bridgeTargets, false);
            if (brHits.length > 0) {
              const bx = brHits[0].point.x;
              const bz = brHits[0].point.z;
              if (Math.hypot(rig.root.position.x - bx, rig.root.position.z - bz) <= 4.6) {
                soundFX.tap();
                onInteractBridgeRef.current?.();
                return;
              }
            }
          }
          manualTargetPlotId = null;
        } else if (!inCaveRuntime) {
          if (cloudBoatAnchor && playerY < 8.5) {
            const cbDist = Math.hypot(
              rig.root.position.x - cloudBoatAnchor.groundX,
              rig.root.position.z - cloudBoatAnchor.groundZ,
            );
            if (cbDist <= 4.8) {
              const cbHits = _raycaster.intersectObjects(cloudBoatRayTargets, false);
              if (cbHits.length > 0) {
                onClosePetMenuRef.current?.();
                onInteractCloudBoatRef.current?.();
                return;
              }
            }
          }

          if (soupPotAnchor && playerY < 5.5) {
            const spDist = Math.hypot(
              rig.root.position.x - soupPotAnchor.x,
              rig.root.position.z - soupPotAnchor.z,
            );
            if (spDist <= 3.6) {
              const hits = _raycaster.intersectObjects(soupPotRayTargets, false);
              if (hits.length > 0) {
                onClosePetMenuRef.current?.();
                onInteractSoupPotRef.current?.();
                return;
              }
            }
          }

          if (jacob && playerY < 5.5) {
            const dist = Math.hypot(
              rig.root.position.x - jacob.root.position.x,
              rig.root.position.z - jacob.root.position.z,
            );
            if (dist <= 3.6) {
              const hits = _raycaster.intersectObjects(jacob.rayTargets, false);
              if (hits.length > 0) {
                onClosePetMenuRef.current?.();
                onInteractJacobRef.current?.();
                return;
              }
            }
          }

          if (villagerManager) {
            const vHits = _raycaster.intersectObjects(villagerManager.allRayTargets, false);
            if (vHits.length > 0) {
              const vid = vHits[0].object.userData.villagerId as string | undefined;
              const vInst = villagerManager.getVillagers().find((v) => v.spec.id === vid);
              if (
                vInst &&
                Math.abs(playerY - vInst.root.position.y) <= 4.2 &&
                Math.hypot(rig.root.position.x - vInst.x, rig.root.position.z - vInst.z) <= 4.5
              ) {
                onClosePetMenuRef.current?.();
                onInteractVillagerRef.current?.(vInst.spec.id);
                return;
              }
            }
          }

          if (questBoardAnchor && playerY >= 9.5 && playerY < 16.5) {
            if (monki) {
              const mDist = Math.hypot(
                rig.root.position.x - monki.monkiGroup.position.x,
                rig.root.position.z - monki.monkiGroup.position.z,
              );
              if (mDist <= 4.3) {
                const monkiHits = _raycaster.intersectObjects(monki.rayTargets, false);
                if (monkiHits.length > 0) {
                  onClosePetMenuRef.current?.();
                  onInteractMonkiRef.current?.();
                  return;
                }
              }
            }

            if (townNpcs) {
              const npcHits = _raycaster.intersectObjects(townNpcs.allRayTargets, false);
              if (npcHits.length > 0) {
                const hitId = npcHits[0].object.userData.townNpcId as TownBuildingId | undefined;
                if (
                  hitId &&
                  townNpcs.canPlayerInteractWith(
                    hitId,
                    rig.root.position.x,
                    rig.root.position.z,
                    4.3,
                  )
                ) {
                  onClosePetMenuRef.current?.();
                  onInteractTownNpcRef.current?.(hitId);
                  return;
                }
              }
            }

            const qbDist = Math.hypot(
              rig.root.position.x - questBoardAnchor.groundX,
              rig.root.position.z - questBoardAnchor.groundZ,
            );
            if (qbDist <= 4.2) {
              const hits = _raycaster.intersectObjects(questBoardRayTargets, false);
              if (hits.length > 0) {
                onClosePetMenuRef.current?.();
                onInteractQuestBoardRef.current?.();
                return;
              }
            }

            if (westPark && observatoryElevator) {
              const elevDist = Math.hypot(
                rig.root.position.x - observatoryElevator.cabinX,
                rig.root.position.z - observatoryElevator.cabinZ,
              );
              if (elevDist <= 4.2 && _raycaster.intersectObjects(observatoryElevator.rayTargets, false).length > 0) {
                onClosePetMenuRef.current?.();
                triggerElevatorRide();
                return;
              }
              const fcDist = Math.hypot(
                rig.root.position.x - westPark.fossilCenterAnchor.groundX,
                rig.root.position.z - westPark.fossilCenterAnchor.groundZ,
              );
              if (fcDist <= 4.6 && _raycaster.intersectObjects(westPark.fossilCenterRayTargets, false).length > 0) {
                onClosePetMenuRef.current?.();
                onInteractFossilCenterRef.current?.();
                return;
              }
              const cgDist = Math.hypot(
                rig.root.position.x - westPark.cloudGalleryAnchor.groundX,
                rig.root.position.z - westPark.cloudGalleryAnchor.groundZ,
              );
              if (cgDist <= 4.8 && _raycaster.intersectObjects(westPark.cloudGalleryRayTargets, false).length > 0) {
                onClosePetMenuRef.current?.();
                onInteractCloudGalleryRef.current?.();
                return;
              }
              const fwDist = Math.hypot(
                rig.root.position.x - westPark.ferrisWheelAnchor.groundX,
                rig.root.position.z - westPark.ferrisWheelAnchor.groundZ,
              );
              if (fwDist <= 4.8 && _raycaster.intersectObjects(westPark.ferrisWheelRayTargets, false).length > 0) {
                onClosePetMenuRef.current?.();
                onInteractFerrisWheelRef.current?.();
                return;
              }
            }
          } else if (observatoryElevator && playerY >= observatoryElevator.deckY - 3.5) {
            const topElevDist = Math.hypot(
              rig.root.position.x - observatoryElevator.boardTopX,
              rig.root.position.z - observatoryElevator.boardTopZ,
            );
            if (topElevDist <= 4.4 && _raycaster.intersectObjects(observatoryElevator.rayTargets, false).length > 0) {
              onClosePetMenuRef.current?.();
              triggerElevatorRide();
              return;
            }
          }
        } else if (inCaveRuntime && caveSignAnchor) {
          const csDist = Math.hypot(
            rig.root.position.x - caveSignAnchor.x,
            rig.root.position.z - caveSignAnchor.z,
          );
          if (csDist <= 2.1) {
            const hits = _raycaster.intersectObjects(caveSignRayTargets, false);
            if (hits.length > 0) {
              onClosePetMenuRef.current?.();
              onInteractCaveSignRef.current?.();
              return;
            }
          }
        }

        if (petMenuOpenRef.current) {
          onClosePetMenuRef.current?.();
        }
      };
      canvas.addEventListener('pointermove', onCanvasPointerMove);
      canvas.addEventListener('pointerdown', onCanvasPointerDown);
      canvas.addEventListener('pointerup', onCanvasPointerUp);

      const onContextLost = (event: Event) => {
        event.preventDefault();
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      };
      const onContextRestored = () => {
        if (!disposed) tick();
      };

      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      window.addEventListener('resize', handleResize);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const clock = new THREE.Clock();

      const afterDraw = (cb: () => void) => {
        if (!renderer) return;
        if (isWebGL2) {
          const gl = renderer.getContext() as WebGL2RenderingContext;
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync
              ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
              : gl.SIGNALED;
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const tick = () => {
        if (
          disposed ||
          !renderer ||
          !scene ||
          !rig ||
          (!stage && !valleyStage && !coralStage) ||
          !controls
        ) {
          return;
        }

        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();

        vineCooldown = Math.max(0, vineCooldown - delta);
        netCooldownTimer = Math.max(0, netCooldownTimer - delta);
        tongsCooldownTimer = Math.max(0, tongsCooldownTimer - delta);

        // If player switched away from fishing rod / net / tongs mid-session, clean up smoothly
        if (fishingPhase !== 'idle' && equippedToolIdRef.current !== 'tool_rod_wood') {
          cancelFishingSession(true);
        }
        if (activeCaughtBug && equippedToolIdRef.current !== 'tool_net_wood') {
          cancelBugShowcase(true);
        }
        if (
          activeCaughtSea &&
          equippedToolIdRef.current !== 'tool_net_wood' &&
          equippedToolIdRef.current !== 'tool_rod_wood' &&
          equippedToolIdRef.current !== 'tool_tongs_wood'
        ) {
          cancelSeaShowcase(true);
        }

        if (pendingFishingDismissRef.current) {
          pendingFishingDismissRef.current = false;
          if (fishingPhase === 'caught') {
            cancelFishingSession(true);
          }
          if (activeCaughtSea) {
            cancelSeaShowcase(true);
          }
        }

        if (pendingBugDismissRef.current) {
          pendingBugDismissRef.current = false;
          if (activeCaughtBug) {
            cancelBugShowcase(true);
          }
        }

        if (pendingSeaDismissRef.current) {
          pendingSeaDismissRef.current = false;
          if (activeCaughtSea) {
            cancelSeaShowcase(true);
          }
          if (fishingPhase === 'caught') {
            cancelFishingSession(true);
          }
        }

        if (fishingPhase === 'idle' && activeCaughtBug === null && activeCaughtSea === null) {
          const sc = heldShowcaseCritterRef.current;
          const nextShowcaseKey = sc
            ? `${sc.kind}:${sc.id}:${sc.carryMode}:${sc.mutation ?? 'normal'}`
            : '';
          if (nextShowcaseKey !== lastSyncedShowcaseKey) {
            lastSyncedShowcaseKey = nextShowcaseKey;
            if (sc) {
              rig.setCaughtCritter(
                sc.kind,
                sc.id,
                sc.carryMode,
                true,
                sc.mutation ?? 'normal',
              );
            } else {
              rig.setCaughtCritter(null, null, 'hand', false);
            }
          }
        } else {
          lastSyncedShowcaseKey = '';
        }

        if (manualCamCooldown > 0 && !isUserDraggingCam) {
          manualCamCooldown = Math.max(0, manualCamCooldown - delta);
        }
        if (cavePortalCooldown > 0) {
          cavePortalCooldown = Math.max(0, cavePortalCooldown - delta);
        }
        if (portalInputLock) {
          portalInputLock.remainingSec -= delta;
          if (portalInputLock.remainingSec <= 0) {
            portalInputLock = null;
          }
        }

        if (pendingResetRef.current) {
          pendingResetRef.current = false;
          clearSkateTrails();
          portalInputLock = null;
          cancelFishingSession(true);
          cancelBugShowcase(true);
          cancelSeaShowcase(true);
          if (inCaveRuntime && stage) {
            inCaveRuntime = false;
            stage.setInCave(false);
            onInCaveChangeRef.current?.(false);
          }
          if (houseStage) {
            housePoseState = null;
            activeBedId = null;
            activeBathtubId = null;
            houseStage.setActiveBed(null);
            houseStage.setActiveBathtub(null);
            onHousePoseChangeRef.current?.(null);
          }
          const sp = houseStage
            ? HOUSE_ENTRY_SPAWN
            : valleyStage
              ? valleyStage.getSpawnPoint()
              : coralStage
                ? coralStage.getSpawnPoint()
                : stage!.getSpawnPoint();
          rig.root.position.set(sp.x, sp.y, sp.z);
          rig.root.rotation.set(0, houseStage ? Math.PI : 0, 0);
          playerY = sp.y;
          prevGroundY = sp.y;
          velY = 0;
          isAirborne = false;
          isDiving = false;
          isClimbing = false;
          elevRideState = 'idle';
          elevRideProgress = 0;
          observatoryElevator?.setProgress(0);
          vineCooldown = 0.4;
          manualCamCooldown = 0;
          swingSeat?.setOccupied(false);
          clearSpringHorses();
          ferrisSeat?.setOccupied(false);
          if (activeSeatId !== null) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }
          pet?.resetNearPlayer(
            sp.x,
            sp.y,
            sp.z,
            houseStage ? Math.PI : 0,
            activeGroundHeight,
            activeResolveCollision,
          );
          isTransitioningCamRef.current = true;
        }

        if (pendingElevatorRideRef.current) {
          pendingElevatorRideRef.current = false;
          triggerElevatorRide();
        }

        if (pendingPicnicSeatRef.current) {
          pendingPicnicSeatRef.current = false;
          const targetId = selectedPicnicSeatRef.current;
          if (targetId === null || targetId === activeSeatId) {
            if (activeSeatId !== null) {
              const wasFerris = activeSeatId === FERRIS_SEAT_ID;
              activeSeatId = null;
              swingSeat?.setOccupied(false);
              clearSpringHorses();
              ferrisSeat?.setOccupied(false);
              rig.root.rotation.x = 0;
              if (wasFerris && ferrisSeat) {
                const dp = ferrisSeat.getDismountPos();
                rig.root.position.set(dp.x, dp.y, dp.z);
                playerY = dp.y;
                prevGroundY = dp.y;
                velY = 0;
                isAirborne = false;
              }
              onActivePicnicSeatRef.current?.(null);
            }
          } else if (!isClimbing && fishingPhase === 'idle' && elevRideState === 'idle') {
            const seat = allSeats.find((s) => s.id === targetId);
            if (seat) {
              activeSeatId = seat.id;
              isAirborne = false;
              velY = 0;
              swingSeat?.setOccupied(seat.id === SWING_SEAT_ID);
              for (const h of springHorseSeats) h.setOccupied(h.id === seat.id);
              if (seat.id === FERRIS_SEAT_ID && ferrisSeat) {
                ferrisSeat.setOccupied(true);
                const yaw = ferrisSeat.getWorldPose(_swingPos);
                rig.root.position.copy(_swingPos);
                rig.root.rotation.y = yaw;
                rig.root.rotation.x = 0;
                playerY = _swingPos.y;
                prevGroundY = _swingPos.y;
              } else {
                ferrisSeat?.setOccupied(false);
                rig.root.position.set(seat.x, seat.y, seat.z);
                rig.root.rotation.y = seat.yaw;
                rig.root.rotation.x = 0;
                playerY = seat.y;
              }
              onActivePicnicSeatRef.current?.(seat.id);
            }
          }
        }

        if (pendingFishingActionRef.current) {
          pendingFishingActionRef.current = false;
          if (
            equippedToolIdRef.current === 'tool_rod_wood' &&
            !isClimbing &&
            !isAirborne &&
            activeSeatId === null
          ) {
            if (fishingPhase === 'idle' && activeWaterSpot) {
              clearActiveAction();
              castWaterSpot = { ...activeWaterSpot };
              swingTargetYaw = Math.atan2(
                castWaterSpot.waterX - rig.root.position.x,
                castWaterSpot.waterZ - rig.root.position.z,
              );
              rig.root.rotation.y = swingTargetYaw;
              rig.getRodTipWorldPosition(_rodTipPos);
              fishCastStartX = _rodTipPos.x;
              fishCastStartY = _rodTipPos.y;
              fishCastStartZ = _rodTipPos.z;
              if (isCoralMap && Math.random() < 0.56) {
                pendingSeaRoll = pickRandomSeaCatch();
                pendingFishRoll = null;
              } else {
                pendingFishRoll = rollFishCatch(
                  inCaveRuntime,
                  isCoralMap ? 'coral' : isValleyMap ? 'valley' : 'island',
                );
                pendingSeaRoll = null;
              }
              fishingPhase = 'casting';
              fishPhaseTimer = 0;
              rig.setCaughtFish(null);
              rig.setCaughtSea(null);
              rig.setFishingPose('cast', 0);
              playCastWhooshSound();
              onFishingStateChangeRef.current?.('casting', null);
            } else if (
              fishingPhase === 'waiting_spawn' ||
              fishingPhase === 'approaching' ||
              fishingPhase === 'nibbling'
            ) {
              cancelFishingSession(false);
            } else if (fishingPhase === 'biting') {
              fishingPhase = 'pulling';
              pullElapsed = 0;
              pullSpeedBoost = 1.25;
              reelSplashAccum = 0;
              reelRingAccum = 0;
              reelSfxAccum = 0;
              onFishingStateChangeRef.current?.('pulling', null);
            } else if (fishingPhase === 'pulling') {
              pullSpeedBoost = 1.35;
            } else if (fishingPhase === 'caught') {
              cancelSeaShowcase(true);
              cancelFishingSession(true);
            }
          }
        }

        if (pendingNetCatchRef.current) {
          pendingNetCatchRef.current = false;
          if (isCoralMap) {
            onBugAlertRef.current?.(
              'Ở Đảo San Hô hãy dùng Kẹp biển để bắt sinh vật bãi biển/đáy biển, và Cần câu để câu cá biển nhé!',
            );
          } else if (
            equippedToolIdRef.current === 'tool_net_wood' &&
            netCooldownTimer <= 0 &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !activeCaughtBug &&
            !activeCaughtSea &&
            !isClimbing &&
            (!isAirborne || isDiving) &&
            activeSeatId === null
          ) {
            clearActiveAction();
            netCooldownTimer = 3.0;
            swingTargetYaw = rig.root.rotation.y;
            swingLockTimer = 0.68;
            rig.triggerNetCatch();
            playNetSwingSound();
            pendingNetDust = {
              timer: 0.19,
              x: rig.root.position.x + Math.sin(rig.root.rotation.y) * 1.05,
              y: playerY,
              z: rig.root.position.z + Math.cos(rig.root.rotation.y) * 1.05,
            };
          }
        }

        if (pendingTongsCatchRef.current) {
          pendingTongsCatchRef.current = false;
          if (!isCoralMap) {
            onBugAlertRef.current?.(
              'Kẹp biển dùng ở bãi cát & đáy biển Đảo San Hô nhé!',
            );
          } else if (
            equippedToolIdRef.current === 'tool_tongs_wood' &&
            tongsCooldownTimer <= 0 &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !activeCaughtBug &&
            !activeCaughtSea &&
            !isClimbing &&
            (!isAirborne || isDiving) &&
            activeSeatId === null
          ) {
            clearActiveAction();
            tongsCooldownTimer = 1.6;
            swingTargetYaw = rig.root.rotation.y;
            swingLockTimer = 0.62;
            rig.triggerTongsCatch();
            playNetSwingSound();
            pendingTongsImpact = {
              timer: 0.22,
              x: rig.root.position.x + Math.sin(rig.root.rotation.y) * 0.95,
              y: playerY + (isDiving ? 0.12 : 0.04),
              z: rig.root.position.z + Math.cos(rig.root.rotation.y) * 0.95,
              diving: isDiving,
            };
          }
        }

        if (pendingHarvestRef.current) {
          pendingHarvestRef.current = false;
          const toolId = equippedToolIdRef.current;
          if (
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !isClimbing &&
            !isAirborne &&
            activeSeatId === null &&
            activeNearestHarvest
          ) {
            const isAxe = toolId ? isAxeTool(toolId) : false;
            const isPick = toolId ? isPickaxeTool(toolId) : false;
            const isShootForage = activeNearestHarvest.kind === 'bamboo_shoot';
            if (
              isShootForage ||
              (isAxe &&
                (activeNearestHarvest.kind === 'tree' ||
                  activeNearestHarvest.kind === 'bamboo' ||
                  activeNearestHarvest.kind === 'mushroom')) ||
              (isPick && activeNearestHarvest.kind === 'rock')
            ) {
              clearActiveAction();
              const hitDirX = activeNearestHarvest.x - rig.root.position.x;
              const hitDirZ = activeNearestHarvest.z - rig.root.position.z;
              swingTargetYaw = Math.atan2(hitDirX, hitDirZ);
              const isQuickForage =
                activeNearestHarvest.kind === 'mushroom' || isShootForage;
              swingLockTimer = isQuickForage ? 0.5 : 0.62;
              rig.triggerSwing(
                isQuickForage
                  ? 'chop-mushroom'
                  : activeNearestHarvest.kind === 'tree' ||
                      activeNearestHarvest.kind === 'bamboo'
                    ? 'chop'
                    : 'mine',
              );
              pendingImpact = {
                node: activeNearestHarvest,
                timer: isQuickForage ? 0.21 : 0.23,
                hitDirX,
                hitDirZ,
                toolId: toolId ?? '',
              };
            }
          }
        }

        if (pendingPickFruitRef.current) {
          pendingPickFruitRef.current = false;
          const fruitStage = coralStage ?? stage;
          if (
            fruitStage &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !isClimbing &&
            !isAirborne &&
            activeSeatId === null &&
            activeNearestFruit &&
            fruitStage.harvestFruitTree(activeNearestFruit.id)
          ) {
            clearActiveAction();
            const hitDirX = activeNearestFruit.x - rig.root.position.x;
            const hitDirZ = activeNearestFruit.z - rig.root.position.z;
            const len = Math.hypot(hitDirX, hitDirZ) || 1;
            const normX = hitDirX / len;
            const normZ = hitDirZ / len;
            swingTargetYaw = Math.atan2(hitDirX, hitDirZ);
            swingLockTimer = 0.34;
            fruitStage.triggerHarvestHit(activeNearestFruit.id, normX, normZ);
            playWoodChopSound();

            const dropItem: 'ing_apple' | 'ing_berry' | 'ing_coconut' =
              activeNearestFruit.fruitKind === 'coconut'
                ? 'ing_coconut'
                : activeNearestFruit.fruitKind === 'berry'
                  ? 'ing_berry'
                  : 'ing_apple';
            const sideSign = Math.random() > 0.5 ? 1 : -1;
            const landDist = activeNearestFruit.radius + 0.62;
            const landX =
              activeNearestFruit.x + (-normX * 0.55 - normZ * 0.6 * sideSign) * landDist;
            const landZ =
              activeNearestFruit.z + (-normZ * 0.55 + normX * 0.6 * sideSign) * landDist;
            spawnGroundDrop(
              dropItem,
              activeNearestFruit.x - normX * 0.3,
              activeNearestFruit.y + 1.95,
              activeNearestFruit.z - normZ * 0.3,
              landX,
              landZ,
              playerY,
            );
          }
        }

        if (pendingFarmActionRef.current) {
          const req = pendingFarmActionRef.current;
          pendingFarmActionRef.current = null;
          if (
            valleyStage &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !isClimbing &&
            !isAirborne &&
            activeSeatId === null
          ) {
            const targetPlotId =
              manualTargetPlotId ??
              valleyStage.getTargetPlotAtPlayer(
                rig.root.position.x,
                rig.root.position.z,
                rig.root.rotation.y,
              );
            const plotCenter = targetPlotId
              ? valleyStage.getPlotWorldCenter(targetPlotId)
              : null;

            if (req.kind === 'hoe_all') {
              clearActiveAction();
              swingTargetYaw = rig.root.rotation.y;
              swingLockTimer = 0.56;
              rig.triggerFarmAction('hoe');
              playHoeDigSound();
              spawnWaterSplashes(
                rig.root.position.x + Math.sin(rig.root.rotation.y) * 0.6,
                playerY,
                rig.root.position.z + Math.cos(rig.root.rotation.y) * 0.6,
                14,
                1.35,
                'dirt',
              );
              onFarmPlotActionRef.current?.(targetPlotId ?? '', 'hoe_all');
            } else if (targetPlotId && plotCenter) {
              clearActiveAction();
              const dx = plotCenter.x - rig.root.position.x;
              const dz = plotCenter.z - rig.root.position.z;
              if (Math.hypot(dx, dz) > 0.12) {
                swingTargetYaw = Math.atan2(dx, dz);
              } else {
                swingTargetYaw = rig.root.rotation.y;
              }
              if (req.kind === 'hoe') {
                swingLockTimer = 0.54;
                rig.triggerFarmAction('hoe');
                playHoeDigSound();
                spawnWaterSplashes(plotCenter.x, plotCenter.y, plotCenter.z, 9, 1.05, 'dirt');
                onFarmPlotActionRef.current?.(targetPlotId, 'hoe');
              } else if (req.kind === 'water') {
                swingLockTimer = 0.72;
                rig.triggerFarmAction('water');
                playWaterPourSound();
                spawnWaterSplashes(plotCenter.x, plotCenter.y + 0.18, plotCenter.z, 10, 0.9, false);
                onFarmPlotActionRef.current?.(targetPlotId, 'water');
              } else if (req.kind === 'plant') {
                swingLockTimer = 0.25;
                playPlantSeedSound();
                spawnWaterSplashes(plotCenter.x, plotCenter.y + 0.08, plotCenter.z, 6, 0.7, true);
                onFarmPlotActionRef.current?.(targetPlotId, 'plant', req.seedId);
              } else if (req.kind === 'harvest') {
                swingLockTimer = 0.28;
                playPickupSound();
                spawnWaterSplashes(plotCenter.x, plotCenter.y + 0.25, plotCenter.z, 7, 0.85, true);
                onFarmPlotActionRef.current?.(targetPlotId, 'harvest');
              } else if (req.kind === 'fertilize') {
                swingLockTimer = 0.28;
                playPlantSeedSound();
                spawnWaterSplashes(plotCenter.x, plotCenter.y + 0.14, plotCenter.z, 8, 0.85, true);
                onFarmPlotActionRef.current?.(targetPlotId, 'fertilize');
              }
            }
          }
        }

        if (valleyStage && pendingFarmTileFxQueueRef.current.length > 0) {
          const batch = pendingFarmTileFxQueueRef.current.splice(0);
          for (let i = 0; i < batch.length; i++) {
            const fx = batch[i];
            const center = valleyStage.getPlotWorldCenter(fx.plotId);
            if (!center) continue;
            if (fx.kind === 'hoe') {
              playHoeDigSound();
              spawnWaterSplashes(center.x, center.y, center.z, 7, 0.95, 'dirt');
            } else if (fx.kind === 'water') {
              playWaterPourSound();
              spawnWaterSplashes(center.x, center.y + 0.16, center.z, 8, 0.85, false);
            } else if (fx.kind === 'plant') {
              playPlantSeedSound();
              spawnWaterSplashes(center.x, center.y + 0.08, center.z, 5, 0.65, true);
            } else if (fx.kind === 'harvest') {
              playPickupSound();
              spawnWaterSplashes(center.x, center.y + 0.24, center.z, 7, 0.82, true);
            } else if (fx.kind === 'fertilize') {
              playPlantSeedSound();
              spawnWaterSplashes(center.x, center.y + 0.14, center.z, 6, 0.78, true);
            }
          }
        }

        if (pendingJumpRef.current) {
          pendingJumpRef.current = false;
          if (fishingPhase !== 'idle') {
            cancelFishingSession(true);
          }
          clearActiveAction();
          if (housePoseState) {
            const standResolved = activeResolveCollision(
              housePoseState.standX,
              housePoseState.standZ,
              0.36,
              0,
              0,
            );
            rig.root.position.set(standResolved.x, 0, standResolved.z);
            playerY = 0;
            prevGroundY = 0;
            rig.root.rotation.x = 0;
            housePoseState = null;
            activeBedId = null;
            activeBathtubId = null;
            houseStage?.setActiveBed(null);
            houseStage?.setActiveBathtub(null);
            onHousePoseChangeRef.current?.(null);
          } else if (activeSeatId !== null) {
            const wasFerris = activeSeatId === FERRIS_SEAT_ID;
            activeSeatId = null;
            swingSeat?.setOccupied(false);
            clearSpringHorses();
            ferrisSeat?.setOccupied(false);
            rig.root.rotation.x = 0;
            if (wasFerris && ferrisSeat) {
              const dp = ferrisSeat.getDismountPos();
              rig.root.position.set(dp.x, dp.y, dp.z);
              playerY = dp.y;
              prevGroundY = dp.y;
              velY = 0;
              isAirborne = false;
            }
            onActivePicnicSeatRef.current?.(null);
          } else if (elevRideState !== 'idle') {
            // Skip jump while riding observatory elevator
          } else if (isClimbing && vineZone && stage) {
            if (climbProgress > 0.72) {
              const exitY = stage.getGroundHeight(
                vineZone.x,
                vineZone.exitZ,
                vineZone.topY,
              );
              rig.root.position.set(vineZone.x, exitY, vineZone.exitZ);
              playerY = exitY;
            } else {
              rig.root.position.set(
                vineZone.x,
                vineZone.bottomY,
                vineZone.bottomZ + 0.95,
              );
              playerY = vineZone.bottomY;
            }
            isClimbing = false;
            vineCooldown = 0.65;
          } else if (!isAirborne && !isDiving) {
            velY = 6.35;
            isAirborne = true;
          }
        }

        if (pendingHouseStandRef.current) {
          pendingHouseStandRef.current = false;
          if (housePoseState) {
            const standResolved = activeResolveCollision(
              housePoseState.standX,
              housePoseState.standZ,
              0.36,
              0,
              0,
            );
            rig.root.position.set(standResolved.x, 0, standResolved.z);
            playerY = 0;
            prevGroundY = 0;
            rig.root.rotation.x = 0;
            housePoseState = null;
            activeBedId = null;
            activeBathtubId = null;
            houseStage?.setActiveBed(null);
            houseStage?.setActiveBathtub(null);
            onHousePoseChangeRef.current?.(null);
          }
        }

        let inputLen = 0;
        let lookYaw = 0;
        let groundY = playerY;
        let isSneaking = false;

        if (elevRideState !== 'idle' && observatoryElevator) {
          const rideRate = delta / 3.6;
          if (elevRideState === 'going-up') {
            elevRideProgress = Math.min(1, elevRideProgress + rideRate);
          } else {
            elevRideProgress = Math.max(0, elevRideProgress - rideRate);
          }
          const st =
            elevRideProgress * elevRideProgress * (3 - 2 * elevRideProgress);
          observatoryElevator.setProgress(st);
          const cabY = observatoryElevator.getCabinY();
          rig.root.position.set(
            observatoryElevator.cabinX,
            cabY,
            observatoryElevator.cabinZ,
          );
          playerY = cabY;
          prevGroundY = cabY;
          groundY = cabY;
          if (elevRideState === 'going-up' && elevRideProgress >= 1) {
            elevRideState = 'idle';
            playElevatorArriveSound('up');
            rig.root.position.set(
              observatoryElevator.boardTopX,
              observatoryElevator.deckY,
              observatoryElevator.boardTopZ,
            );
            playerY = observatoryElevator.deckY;
            prevGroundY = observatoryElevator.deckY;
            groundY = observatoryElevator.deckY;
            pet?.resetNearPlayer(
              observatoryElevator.boardTopX,
              observatoryElevator.deckY,
              observatoryElevator.boardTopZ,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
            eggPet?.resetNearPlayer(
              observatoryElevator.boardTopX,
              observatoryElevator.deckY,
              observatoryElevator.boardTopZ,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
          } else if (elevRideState === 'going-down' && elevRideProgress <= 0) {
            elevRideState = 'idle';
            playElevatorArriveSound('down');
            const baseLandingY = activeGroundHeight(
              observatoryElevator.boardBottomX,
              observatoryElevator.boardBottomZ,
              observatoryElevator.baseY,
            );
            rig.root.position.set(
              observatoryElevator.boardBottomX,
              baseLandingY,
              observatoryElevator.boardBottomZ,
            );
            playerY = baseLandingY;
            prevGroundY = baseLandingY;
            groundY = baseLandingY;
            pet?.resetNearPlayer(
              observatoryElevator.boardBottomX,
              baseLandingY,
              observatoryElevator.boardBottomZ,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
            eggPet?.resetNearPlayer(
              observatoryElevator.boardBottomX,
              baseLandingY,
              observatoryElevator.boardBottomZ,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
          }
        } else if (isClimbing && vineZone && stage) {
          // Free climb control: up/down with W/S, ArrowUp/ArrowDown, or Joystick Y; pause when idle!
          let climbInput = 0;
          if (keysPressed['KeyW'] || keysPressed['ArrowUp']) climbInput += 1;
          if (keysPressed['KeyS'] || keysPressed['ArrowDown']) climbInput -= 1;
          if (Math.abs(moveInputRef.current.y) > 0.14) {
            climbInput -= moveInputRef.current.y;
          }
          climbInput = THREE.MathUtils.clamp(climbInput, -1, 1);

          climbProgress = THREE.MathUtils.clamp(
            climbProgress + climbInput * 0.28 * delta,
            0,
            1,
          );
          if (Math.abs(climbInput) > 0.12) {
            climbAnimPhase += climbInput * delta * 1.45;
          }

          const cy = THREE.MathUtils.lerp(
            vineZone.bottomY,
            vineZone.topY,
            climbProgress,
          );
          // Check cliff profile across feet, belly, and head/snout height so no part ever clips into cliff or vine
          const safeCliffZ = Math.max(
            vineZone.getCliffZAtY(cy),
            vineZone.getCliffZAtY(cy + 0.45),
            vineZone.getCliffZAtY(cy + 0.95),
          );
          const cz = safeCliffZ + 0.84;

          rig.root.position.set(vineZone.x, cy, cz);
          rig.root.rotation.y = Math.PI; // Face North into the vine & cliff wall
          playerY = cy;
          groundY = cy;

          if (climbProgress >= 0.995 && climbInput > 0.12) {
            isClimbing = false;
            vineCooldown = 0.7;
            const exitY = stage.getGroundHeight(
              vineZone.x,
              vineZone.exitZ,
              vineZone.topY,
            );
            rig.root.position.set(vineZone.x, exitY, vineZone.exitZ);
            playerY = exitY;
            groundY = exitY;
          } else if (climbProgress <= 0.005 && climbInput < -0.12) {
            isClimbing = false;
            vineCooldown = 0.7;
            rig.root.position.set(
              vineZone.x,
              vineZone.bottomY,
              vineZone.bottomZ + 0.95,
            );
            playerY = vineZone.bottomY;
            groundY = vineZone.bottomY;
          }
        } else {
          // Normal walking / running / sneaking / jumping on lower island or upper town plateau
          let ix = moveInputRef.current.x;
          let iy = moveInputRef.current.y;
          const hasKeyboardMove =
            keysPressed['KeyA'] ||
            keysPressed['ArrowLeft'] ||
            keysPressed['KeyD'] ||
            keysPressed['ArrowRight'] ||
            keysPressed['KeyW'] ||
            keysPressed['ArrowUp'] ||
            keysPressed['KeyS'] ||
            keysPressed['ArrowDown'];
          if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) ix -= 1;
          if (keysPressed['KeyD'] || keysPressed['ArrowRight']) ix += 1;
          if (keysPressed['KeyW'] || keysPressed['ArrowUp']) iy -= 1;
          if (keysPressed['KeyS'] || keysPressed['ArrowDown']) iy += 1;

          _moveVec.set(ix, 0, iy);
          inputLen = Math.min(_moveVec.length(), 1);

          const holdingCatchTool =
            equippedToolIdRef.current === 'tool_net_wood' ||
            equippedToolIdRef.current === 'tool_tongs_wood';
          const shiftHeld = Boolean(keysPressed['ShiftLeft'] || keysPressed['ShiftRight']);
          if (holdingCatchTool && hasKeyboardMove && shiftHeld && inputLen > 0.04) {
            inputLen = 0.25;
          }

          const moveDeadzone = holdingCatchTool ? 0.04 : 0.08;

          if (fishingPhase !== 'idle' || activeCaughtBug !== null || activeCaughtSea !== null) {
            // Lock movement during fishing or bug showcase
            if (
              inputLen > 0.22 &&
              (fishingPhase === 'waiting_spawn' ||
                fishingPhase === 'approaching' ||
                fishingPhase === 'nibbling')
            ) {
              cancelFishingSession(false);
            } else {
              inputLen = 0;
            }
          }

          if (housePoseState && inputLen > 0.16) {
            const standResolved = activeResolveCollision(
              housePoseState.standX,
              housePoseState.standZ,
              0.36,
              0,
              0,
            );
            rig.root.position.set(standResolved.x, 0, standResolved.z);
            playerY = 0;
            prevGroundY = 0;
            rig.root.rotation.x = 0;
            housePoseState = null;
            activeBedId = null;
            activeBathtubId = null;
            houseStage?.setActiveBed(null);
            houseStage?.setActiveBathtub(null);
            onHousePoseChangeRef.current?.(null);
          }

          if (activeSeatId !== null && inputLen > 0.14) {
            const wasFerris = activeSeatId === FERRIS_SEAT_ID;
            activeSeatId = null;
            swingSeat?.setOccupied(false);
            clearSpringHorses();
            ferrisSeat?.setOccupied(false);
            rig.root.rotation.x = 0;
            if (wasFerris && ferrisSeat) {
              const dp = ferrisSeat.getDismountPos();
              rig.root.position.set(dp.x, dp.y, dp.z);
              playerY = dp.y;
              prevGroundY = dp.y;
              velY = 0;
              isAirborne = false;
            }
            onActivePicnicSeatRef.current?.(null);
          }

          if (inputLen > moveDeadzone) {
            manualTargetPlotId = null;
          }

          if (inputLen > 0.14) {
            clearActiveAction();
          }

          if (swingLockTimer > 0) {
            swingLockTimer = Math.max(0, swingLockTimer - delta);
            let angleDiff = swingTargetYaw - rig.root.rotation.y;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            rig.root.rotation.y += angleDiff * Math.min(1, delta * 26);
            inputLen = 0;
          }

          currentPlayerSpeed = 0;
          if (housePoseState) {
            rig.root.position.set(housePoseState.x, housePoseState.y, housePoseState.z);
            rig.root.rotation.y = housePoseState.rotY;
            rig.root.rotation.x = 0;
            playerY = housePoseState.y;
            groundY = housePoseState.y;
            inputLen = 0;
          } else if (activeSeatId !== null) {
            if (activeSeatId === FERRIS_SEAT_ID && ferrisSeat) {
              swingSeat?.setOccupied(false);
              clearSpringHorses();
              ferrisSeat.setOccupied(true);
              const ferrisYaw = ferrisSeat.getWorldPose(_swingPos);
              rig.root.rotation.order = 'YXZ';
              rig.root.position.copy(_swingPos);
              rig.root.rotation.y = ferrisYaw;
              rig.root.rotation.x = 0;
              playerY = _swingPos.y;
              groundY = _swingPos.y;
              prevGroundY = _swingPos.y;
            } else if (activeSeatId === SWING_SEAT_ID && swingSeat) {
              swingSeat.setOccupied(true);
              clearSpringHorses();
              ferrisSeat?.setOccupied(false);
              const swingPitch = swingSeat.getWorldPose(_swingPos);
              rig.root.rotation.order = 'YXZ';
              rig.root.position.copy(_swingPos);
              rig.root.rotation.y = swingSeat.yaw;
              rig.root.rotation.x = swingPitch * 0.45;
              playerY = _swingPos.y;
              groundY = _swingPos.y;
            } else {
              const activeHorse = springHorseSeats.find((h) => h.id === activeSeatId);
              if (activeHorse) {
                swingSeat?.setOccupied(false);
                ferrisSeat?.setOccupied(false);
                for (const h of springHorseSeats) h.setOccupied(h.id === activeHorse.id);
                const horsePitch = activeHorse.getWorldPose(_swingPos);
                rig.root.rotation.order = 'YXZ';
                rig.root.position.copy(_swingPos);
                rig.root.rotation.y = activeHorse.yaw;
                rig.root.rotation.x = horsePitch * 0.82;
                playerY = _swingPos.y;
                groundY = _swingPos.y;
              } else {
                swingSeat?.setOccupied(false);
                clearSpringHorses();
                ferrisSeat?.setOccupied(false);
                rig.root.rotation.x = 0;
                const seat = allSeats.find((s) => s.id === activeSeatId);
                if (seat) {
                  rig.root.position.set(seat.x, seat.y, seat.z);
                  rig.root.rotation.y = seat.yaw;
                  playerY = seat.y;
                  groundY = seat.y;
                }
              }
            }
            inputLen = 0;
          } else {
            rig.root.rotation.x = 0;
            swingSeat?.setOccupied(false);
            clearSpringHorses();
            ferrisSeat?.setOccupied(false);
            let moveDirZ = 0;
            if (inputLen <= moveDeadzone || isClimbing || swingLockTimer > 0) {
              portalInputLock = null;
              lastMoveInputLen = 0;
            }

            if (
              inputLen > moveDeadzone &&
              swingLockTimer <= 0 &&
              fishingPhase === 'idle' &&
              !activeCaughtBug &&
              !activeCaughtSea
            ) {
              _moveVec.normalize();
              lastStickNormX = _moveVec.x;
              lastStickNormZ = _moveVec.z;
              lastMoveInputLen = inputLen;

              let worldAngle: number;
              if (portalInputLock) {
                const stickDot =
                  _moveVec.x * portalInputLock.stickX +
                  _moveVec.z * portalInputLock.stickZ;
                if (stickDot > 0.72) {
                  worldAngle = portalInputLock.worldAngle;
                } else {
                  portalInputLock = null;
                  const camYaw = Math.atan2(
                    camera.position.x - controls.target.x,
                    camera.position.z - controls.target.z,
                  );
                  worldAngle = Math.atan2(_moveVec.x, _moveVec.z) + camYaw;
                }
              } else {
                const camYaw = Math.atan2(
                  camera.position.x - controls.target.x,
                  camera.position.z - controls.target.z,
                );
                worldAngle = Math.atan2(_moveVec.x, _moveVec.z) + camYaw;
              }
              lastMoveWorldAngle = worldAngle;
              moveDirZ = Math.cos(worldAngle);

              let speed = inputLen > 0.62 ? 3.7 : 2.05;
              if (holdingCatchTool) {
                if (inputLen < 0.58) {
                  const t = THREE.MathUtils.clamp((inputLen - 0.04) / 0.54, 0, 1);
                  speed = THREE.MathUtils.lerp(0.36, 1.88, t * 0.65 + t * t * 0.35);
                  isSneaking = true;
                } else {
                  const t = (inputLen - 0.58) / 0.42;
                  speed = THREE.MathUtils.lerp(1.95, 3.7, t);
                }
              }
              if (!isSneaking) {
                speed *= rig.getMountSpeedMultiplier();
              }
              currentPlayerSpeed = speed;

              const nx =
                rig.root.position.x + Math.sin(worldAngle) * speed * delta;
              const nz =
                rig.root.position.z + moveDirZ * speed * delta;
              const curAirHeight = isAirborne
                ? Math.max(0, playerY - prevGroundY)
                : 0;
              const canDragonFlyHere =
                outfitRef.current.mount === 'dragon-poke' &&
                !houseStage &&
                !inCaveRuntime &&
                activeSeatId === null &&
                !isClimbing;
              const isDragonFlyingNow =
                canDragonFlyHere && isAirborne && curAirHeight > 0.14;
              let resolved = activeResolveCollision(
                nx,
                nz,
                0.36,
                playerY,
                curAirHeight,
                isDragonFlyingNow,
              );

              // Prevent walking straight through Jacob NPC on lower island or 9 shopkeepers in town (skipped when flying high on dragon)
              if (!isDragonFlyingNow) {
                if (jacob && playerY < 5.5) {
                  const jdx = resolved.x - jacob.root.position.x;
                  const jdz = resolved.z - jacob.root.position.z;
                  const minSep = 0.36 + jacob.radius;
                  const distSq = jdx * jdx + jdz * jdz;
                  if (distSq < minSep * minSep) {
                    const jDist = Math.sqrt(distSq) || 0.001;
                    resolved = activeResolveCollision(
                      jacob.root.position.x + (jdx / jDist) * minSep,
                      jacob.root.position.z + (jdz / jDist) * minSep,
                      0.36,
                      playerY,
                      curAirHeight,
                      false,
                    );
                  }
                } else if (playerY >= 10.2 && playerY < 15.8) {
                  if (townNpcs) {
                    const afterNpc = townNpcs.resolvePlayerCollision(resolved.x, resolved.z, 0.36);
                    if (afterNpc.x !== resolved.x || afterNpc.z !== resolved.z) {
                      resolved = activeResolveCollision(
                        afterNpc.x,
                        afterNpc.z,
                        0.36,
                        playerY,
                        curAirHeight,
                        false,
                      );
                    }
                  }
                  if (monki) {
                    const afterMonki = monki.resolveCollision(resolved.x, resolved.z, 0.36);
                    if (afterMonki.x !== resolved.x || afterMonki.z !== resolved.z) {
                      resolved = activeResolveCollision(
                        afterMonki.x,
                        afterMonki.z,
                        0.36,
                        playerY,
                        curAirHeight,
                        false,
                      );
                    }
                  }
                }
              }

              rig.root.position.x = resolved.x;
              rig.root.position.z = resolved.z;

              let angleDiff = worldAngle - rig.root.rotation.y;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              rig.root.rotation.y += angleDiff * Math.min(1, delta * (isSneaking ? 8 : 12));
              lookYaw = THREE.MathUtils.clamp(angleDiff, -1, 1);
              dragonBankingRoll = THREE.MathUtils.damp(
                dragonBankingRoll,
                THREE.MathUtils.clamp(-angleDiff * 0.45, -0.38, 0.38),
                8,
                delta,
              );
            } else {
              dragonBankingRoll = THREE.MathUtils.damp(dragonBankingRoll, 0, 8, delta);
            }

            groundY = activeGroundHeight(
              rig.root.position.x,
              rig.root.position.z,
              playerY,
            );
            prevGroundY = groundY;

            const isDragonFlightAvailable =
              outfitRef.current.mount === 'dragon-poke' &&
              !houseStage &&
              !inCaveRuntime &&
              activeSeatId === null &&
              !isClimbing;

            if (isDragonFlightAvailable) {
              isDiving = false;
              let flyDir: number = flyVerticalRef?.current ?? 0;
              if (keysPressed['Space'] || keysPressed['KeyE']) {
                flyDir = 1;
              } else if (
                keysPressed['KeyQ'] ||
                keysPressed['KeyC'] ||
                keysPressed['ControlLeft']
              ) {
                flyDir = -1;
              }

              const dragonMinY = coralStage
                ? Math.max(CORAL_SURFACE_Y + 0.08, groundY)
                : groundY;

              if (flyDir > 0) {
                isAirborne = true;
                velY = THREE.MathUtils.damp(velY, 6.2, 9, delta);
              } else if (flyDir < 0 && (isAirborne || playerY > dragonMinY + 0.04)) {
                velY = THREE.MathUtils.damp(velY, -6.6, 9, delta);
              } else if (isAirborne) {
                velY = THREE.MathUtils.damp(velY, 0, 8, delta);
              }

              if (isAirborne || flyDir > 0) {
                playerY += velY * delta;
                const maxSkyY = Math.max(dragonMinY + 22, 30);
                if (playerY > maxSkyY) {
                  playerY = maxSkyY;
                  velY = Math.min(0, velY);
                }
                if (playerY <= dragonMinY) {
                  playerY = dragonMinY;
                  if (velY < 0) velY = 0;
                  if (flyDir <= 0) {
                    isAirborne = false;
                    const safeLand = activeResolveCollision(
                      rig.root.position.x,
                      rig.root.position.z,
                      0.36,
                      playerY,
                      0,
                      false,
                    );
                    rig.root.position.x = safeLand.x;
                    rig.root.position.z = safeLand.z;
                    groundY = activeGroundHeight(safeLand.x, safeLand.z, playerY);
                    playerY = coralStage
                      ? Math.max(CORAL_SURFACE_Y + 0.08, groundY)
                      : groundY;
                  }
                }
              } else {
                playerY = THREE.MathUtils.damp(playerY, dragonMinY, 24, delta);
                if (Math.abs(playerY - dragonMinY) < 0.004) playerY = dragonMinY;
              }
            } else if (coralStage) {
              const seabedY = coralStage.getSeabedHeight(
                rig.root.position.x,
                rig.root.position.z,
              );
              let diveDir: number = diveVerticalRef?.current ?? 0;
              if (keysPressed['Space'] || keysPressed['KeyE']) {
                diveDir = 1;
              } else if (
                keysPressed['KeyQ'] ||
                keysPressed['KeyC'] ||
                keysPressed['ControlLeft']
              ) {
                diveDir = -1;
              }

              // Enter underwater swim when walking off beach into deep ocean OR pressing dive while wading
              if (
                !isDiving &&
                ((groundY < -0.55 && playerY < 0.3) ||
                  (seabedY < -0.18 && diveDir < 0 && playerY < 0.45))
              ) {
                isDiving = true;
                isAirborne = false;
                if (playerY > CORAL_SURFACE_Y - 0.25) {
                  playerY = Math.max(seabedY + 0.25, CORAL_SURFACE_Y - 0.32);
                }
                velY = diveDir < 0 ? -2.2 : -0.4;
                spawnWaterSplashes(
                  rig.root.position.x,
                  CORAL_SURFACE_Y,
                  rig.root.position.z,
                  10,
                  1.0,
                  false,
                );
                playBobberSplashSound();
              }

              if (isDiving) {
                isAirborne = false;
                velY = THREE.MathUtils.damp(velY, diveDir * 3.8, 8.5, delta);
                playerY += velY * delta;
                if (playerY < seabedY + 0.22) {
                  playerY = seabedY + 0.22;
                  velY = Math.max(0, velY);
                }

                const onEastPier =
                  rig.root.position.x >= 6.8 &&
                  rig.root.position.x <= 16.4 &&
                  Math.abs(rig.root.position.z) <= 1.4;
                if (onEastPier && diveDir > 0 && playerY >= -0.25) {
                  isDiving = false;
                  playerY = 0.62;
                  velY = 2.8;
                  isAirborne = true;
                  spawnWaterSplashes(
                    rig.root.position.x,
                    CORAL_SURFACE_Y,
                    rig.root.position.z,
                    8,
                    0.9,
                    false,
                  );
                } else if (seabedY >= -0.52 && playerY >= -0.45 && diveDir >= 0) {
                  isDiving = false;
                  playerY = Math.max(playerY, seabedY);
                  velY = 0;
                } else if (playerY > CORAL_SURFACE_Y - 0.14) {
                  playerY = CORAL_SURFACE_Y - 0.14;
                  velY = Math.min(0, velY);
                }

                if (isDiving && inputLen > 0.15 && Math.random() < delta * 5.5) {
                  spawnWaterSplashes(
                    rig.root.position.x,
                    playerY + 0.55,
                    rig.root.position.z,
                    2,
                    0.45,
                    false,
                  );
                }
              } else if (isAirborne || playerY > groundY + 0.08) {
                isAirborne = true;
                velY -= 17.5 * delta;
                playerY += velY * delta;
                if (playerY <= groundY) {
                  playerY = groundY;
                  velY = 0;
                  isAirborne = false;
                  const safeLand = activeResolveCollision(
                    rig.root.position.x,
                    rig.root.position.z,
                    0.36,
                    playerY,
                    0,
                    false,
                  );
                  rig.root.position.x = safeLand.x;
                  rig.root.position.z = safeLand.z;
                  groundY = activeGroundHeight(safeLand.x, safeLand.z, playerY);
                  playerY = groundY;
                }
              } else {
                playerY = THREE.MathUtils.damp(playerY, groundY, 24, delta);
                if (Math.abs(playerY - groundY) < 0.004) playerY = groundY;
              }
            } else if (isAirborne || playerY > groundY + 0.08) {
              isDiving = false;
              isAirborne = true;
              velY -= 17.5 * delta;
              playerY += velY * delta;
              if (playerY <= groundY) {
                playerY = groundY;
                velY = 0;
                isAirborne = false;
                const safeLand = activeResolveCollision(
                  rig.root.position.x,
                  rig.root.position.z,
                  0.36,
                  playerY,
                  0,
                  false,
                );
                rig.root.position.x = safeLand.x;
                rig.root.position.z = safeLand.z;
                groundY = activeGroundHeight(safeLand.x, safeLand.z, playerY);
                playerY = groundY;
              }
            } else {
              isDiving = false;
              playerY = THREE.MathUtils.damp(playerY, groundY, 24, delta);
              if (Math.abs(playerY - groundY) < 0.004) playerY = groundY;
            }

            rig.root.position.y = playerY;

            // Buttonless automatic vine latch when approaching the bottom or top of the vine
            if (
              vineZone &&
              vineCooldown <= 0 &&
              !isAirborne &&
              !isDragonFlightAvailable &&
              inputLen > 0.14 &&
              fishingPhase === 'idle'
            ) {
              if (playerY < 5.5) {
                const dBottom = Math.hypot(
                  rig.root.position.x - vineZone.x,
                  rig.root.position.z - (vineZone.bottomZ + 0.35),
                );
                if (dBottom < 1.05 && (moveDirZ < -0.15 || dBottom < 0.72)) {
                  isClimbing = true;
                  climbProgress = 0.03;
                  velY = 0;
                  rig.root.rotation.y = Math.PI;
                }
              } else {
                const dTop = Math.hypot(
                  rig.root.position.x - vineZone.x,
                  rig.root.position.z - (vineZone.topZ - 1.05),
                );
                if (dTop < 1.15 && moveDirZ > 0.2) {
                  isClimbing = true;
                  climbProgress = 0.96;
                  velY = 0;
                  rig.root.rotation.y = Math.PI;
                }
              }
            }
          }
        }

        // Underground Cave Entry / Exit Transition (Lower Island North Cliff)
        if (stage && !isClimbing && cavePortalCooldown <= 0) {
          const caveZone = stage.getCaveZone();
          if (!inCaveRuntime) {
            if (
              playerY < 5.5 &&
              Math.abs(rig.root.position.x - caveZone.portalX) < 0.72 &&
              rig.root.position.z < caveZone.transitionZ
            ) {
              inCaveRuntime = true;
              cavePortalCooldown = 0.85;
              clearSkateTrails();
              stage.setInCave(true);
              onInCaveChangeRef.current?.(true);
              rig.root.position.z = Math.min(
                rig.root.position.z,
                caveZone.transitionZ - 0.18,
              );
              const cavY = stage.getGroundHeight(
                rig.root.position.x,
                rig.root.position.z,
                0,
              );
              playerY = cavY;
              prevGroundY = cavY;
              rig.root.position.y = cavY;
              if (lastMoveInputLen > 0.1) {
                portalInputLock = {
                  stickX: lastStickNormX,
                  stickZ: lastStickNormZ,
                  worldAngle: lastMoveWorldAngle,
                  remainingSec: 2.2,
                };
              }
              camera.position.set(
                caveZone.portalX,
                rig.root.position.y + 3.4,
                rig.root.position.z + 1.05,
              );
              controls.target.set(
                caveZone.portalX,
                rig.root.position.y + 0.4,
                rig.root.position.z - 2.6,
              );
              controls.update();
            }
          } else if (rig.root.position.z > caveZone.exitZ) {
            inCaveRuntime = false;
            cavePortalCooldown = 0.85;
            clearSkateTrails();
            stage.setInCave(false);
            onInCaveChangeRef.current?.(false);
            rig.root.position.x = THREE.MathUtils.clamp(
              rig.root.position.x,
              caveZone.portalX - 0.78,
              caveZone.portalX + 0.78,
            );
            rig.root.position.z = Math.max(
              rig.root.position.z,
              caveZone.exitZ + 0.52,
            );
            const extY = stage.getGroundHeight(
              rig.root.position.x,
              rig.root.position.z,
              0,
            );
            playerY = extY;
            prevGroundY = extY;
            rig.root.position.y = extY;
            if (lastMoveInputLen > 0.1) {
              portalInputLock = {
                stickX: lastStickNormX,
                stickZ: lastStickNormZ,
                worldAngle: lastMoveWorldAngle,
                remainingSec: 2.2,
              };
            }
            camera.position.set(
              rig.root.position.x,
              extY + 3.1,
              rig.root.position.z + 4.8,
            );
            controls.target.set(
              rig.root.position.x,
              extY + 0.55,
              rig.root.position.z,
            );
            controls.update();
          }
        }
        controls.maxDistance = houseStage ? 26 : inCaveRuntime ? 34 : 58;

        const airHeight = isClimbing || isDiving ? 0 : Math.max(0, playerY - groundY);

        const inCoralWater = Boolean(
          coralStage &&
            (isDiving ||
              coralStage.getSeabedHeight(rig.root.position.x, rig.root.position.z) < -0.14),
        );
        const divingKey = `${inCoralWater ? 1 : 0}:${isDiving ? 1 : 0}`;
        if (divingKey !== lastDivingEmitKey) {
          lastDivingEmitKey = divingKey;
          onDivingChangeRef.current?.({ inWater: inCoralWater, isDiving });
        }

        const surface: SurfaceType = houseStage
          ? 'path'
          : coralStage
            ? inCoralWater || playerY < 0.05
              ? 'grass'
              : 'path'
            : stage
              ? stage.getSurfaceType(rig.root.position.x, rig.root.position.z, playerY)
              : 'grass';
        if (surface !== lastSurface) {
          lastSurface = surface;
          onSurfaceChangeRef.current?.(surface);
        }

        if (isClimbing) {
          clearActiveAction();
        }

        const ridingHorseNow =
          activeSeatId !== null &&
          springHorseSeats.some((h) => h.id === activeSeatId);
        rig.setRidingSpringHorse(ridingHorseNow);
        rig.setHideSeatShadow(activeSeatId === FERRIS_SEAT_ID);

        const isOnsenSoakNow =
          activeSeatId !== null &&
          (ONSEN_SEAT_IDS as readonly number[]).includes(activeSeatId);

        rig.update(
          delta,
          elapsed,
          inputLen,
          lookYaw,
          airHeight,
          isAirborne,
          isClimbing,
          climbAnimPhase,
          activeSeatId !== null || housePoseState !== null,
          isSneaking,
          housePoseState ? housePoseState.kind : isOnsenSoakNow ? 'bath' : null,
          swingLockTimer > 0,
          dragonBankingRoll,
          isDiving,
        );

        // Emit subtle short-lived wheel tracks while gliding on roller skates
        const moveStepDist = Math.hypot(
          rig.root.position.x - prevSkatePosX,
          rig.root.position.z - prevSkatePosZ,
        );
        prevSkatePosX = rig.root.position.x;
        prevSkatePosZ = rig.root.position.z;
        if (
          rig.isSkateActive() &&
          !isAirborne &&
          !isClimbing &&
          !housePoseState &&
          activeSeatId === null &&
          inputLen > 0.12 &&
          currentPlayerSpeed > 1.2 &&
          moveStepDist < 1.2
        ) {
          skateTrailDistAccum += moveStepDist;
          if (skateTrailDistAccum >= 0.24) {
            skateTrailDistAccum = 0;
            spawnSkateTrail(
              rig.root.position.x,
              groundY,
              rig.root.position.z,
              rig.root.rotation.y,
            );
          }
        } else {
          skateTrailDistAccum = 0;
        }
        if (pendingPetJoyRef.current) {
          pendingPetJoyRef.current = false;
          if (pet && pet.root.visible) {
            pet.triggerJoyJump(
              rig.root.position.x,
              playerY,
              rig.root.position.z,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
          }
        }
        if (pendingPetWhistleRef.current) {
          pendingPetWhistleRef.current = false;
          if (pet && pet.root.visible) {
            pet.triggerWhistleRecall(
              rig.root.position.x,
              playerY,
              rig.root.position.z,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
          }
        }

        if (!inCaveRuntime) {
          jacob?.update(
            delta,
            elapsed,
            rig.root.position.x,
            rig.root.position.z,
            !isClimbing && playerY < 5.5,
            jacobOpenRef.current,
            activeGroundHeight,
            activeResolveCollision,
          );
          townNpcs?.update(
            delta,
            elapsed,
            rig.root.position.x,
            rig.root.position.z,
            !isClimbing && playerY >= 10.2 && playerY < 15.8,
            activeTownNpcIdRef.current ?? null,
          );
          monki?.update(
            delta,
            elapsed,
            rig.root.position.x,
            rig.root.position.z,
            !isClimbing && playerY >= 10.2 && playerY < 15.8,
            monkiOpenRef.current,
            activeGroundHeight,
          );
          villagerManager?.update(
            delta,
            elapsed,
            rig.root.position.x,
            rig.root.position.z,
            playerY,
            activeVillagerIdRef.current ?? null,
            activeGroundHeight,
            activeResolveCollision,
          );
        }
        bugManager?.update(
          delta,
          elapsed,
          rig.root.position.x,
          playerY,
          rig.root.position.z,
          isClimbing ? 0 : currentPlayerSpeed,
          camera.position.x,
          camera.position.z,
          inCaveRuntime,
        );
        if (pendingEggPetJoyRef.current) {
          pendingEggPetJoyRef.current = false;
          if (eggPet && eggPet.root.visible) {
            eggPet.triggerJoyJump(
              rig.root.position.x,
              playerY,
              rig.root.position.z,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
          }
        }
        if (pendingEggPetWhistleRef.current) {
          pendingEggPetWhistleRef.current = false;
          if (eggPet && eggPet.root.visible) {
            eggPet.triggerWhistleRecall(
              rig.root.position.x,
              playerY,
              rig.root.position.z,
              rig.root.rotation.y,
              activeGroundHeight,
              activeResolveCollision,
            );
          }
        }

        const hasEggPeer = Boolean(eggPet && eggPet.root.visible);
        if (hasEggPeer && eggPet) {
          _eggPeerPos.x = eggPet.root.position.x;
          _eggPeerPos.z = eggPet.root.position.z;
        }
        const hasPetPeer = Boolean(pet && pet.root.visible);
        if (hasPetPeer && pet) {
          _petPeerPos.x = pet.root.position.x;
          _petPeerPos.z = pet.root.position.z;
        }

        const petGroundHeight = coralStage
          ? (px: number, pz: number, curY?: number) =>
              Math.max(-0.08, coralStage!.getGroundHeight(px, pz, curY))
          : activeGroundHeight;
        const petTargetY = coralStage ? Math.max(-0.05, playerY) : playerY;

        pet?.update(
          delta,
          elapsed,
          rig.root.position.x,
          petTargetY,
          rig.root.position.z,
          rig.root.rotation.y,
          isClimbing || elevRideState !== 'idle',
          petGroundHeight,
          activeResolveCollision,
          petMenuOpenRef.current,
          hasEggPeer ? _eggPeerPos : null,
        );
        eggPet?.update(
          delta,
          elapsed,
          rig.root.position.x,
          petTargetY,
          rig.root.position.z,
          rig.root.rotation.y,
          isClimbing || elevRideState !== 'idle',
          petGroundHeight,
          activeResolveCollision,
          eggPetMenuOpenRef.current,
          hasPetPeer ? _petPeerPos : null,
        );
        stage?.update(elapsed, delta, playerY);
        coralStage?.update(elapsed, delta);
        seaManager?.update(
          delta,
          elapsed,
          rig.root.position.x,
          playerY,
          rig.root.position.z,
          currentPlayerSpeed,
          camera.position.x,
          camera.position.z,
        );

        let valleyTargetPlotId: string | null = null;
        if (houseStage) {
          houseStage.update(elapsed, {
            cameraPos: camera.position,
            playerPos: { x: rig.root.position.x, z: rig.root.position.z },
          });

          if (
            Math.hypot(
              rig.root.position.x - lastHomeSpotX,
              rig.root.position.z - lastHomeSpotZ,
            ) > 0.25
          ) {
            lastHomeSpotX = rig.root.position.x;
            lastHomeSpotZ = rig.root.position.z;
            onHomeSpotChangeRef.current?.(lastHomeSpotX, lastHomeSpotZ);
          }

          if (
            !editFurnitureModeRef.current &&
            !housePoseState &&
            !houseExitDispatched &&
            Math.abs(rig.root.position.x + 1.8) < 1.12 &&
            rig.root.position.z >= 6.72
          ) {
            houseExitDispatched = true;
            soundFX.enterDoor();
            onExitHouseRef.current?.();
          }

          if (editFurnitureModeRef.current && selectedFurnitureIdRef.current) {
            const sel = (placedFurnitureRef.current ?? []).find(
              (p) => p.instanceId === selectedFurnitureIdRef.current,
            );
            const cat = sel ? FURNITURE_BY_ID[sel.catalogId] : null;
            if (sel && cat) {
              selectionRing.visible = true;
              selectionRing.position.set(
                sel.x,
                cat.wallMount ? 0.03 : (sel.y ?? 0) + 0.03,
                sel.z,
              );
              const ringRadius =
                Math.max(cat.halfW, cat.halfD) * 1.28 +
                Math.sin(elapsed * 5) * 0.035;
              selectionRing.scale.set(ringRadius, ringRadius, 1);
            } else {
              selectionRing.visible = false;
            }
          } else {
            selectionRing.visible = false;
          }

          // Smart doors: auto-open when walking right up to the door, auto-close when stepping away, or tap door in 3D
          let smartDoorSynced = false;
          for (const d of houseStage.doors) {
            const dist = Math.hypot(rig.root.position.x - d.x, rig.root.position.z - d.z);
            if (dist < 1.38) {
              if (manualDoorLock[d.id] !== 'closed' && !d.isOpen) {
                d.setOpen(true);
                openDoorsRef.current = {
                  ...openDoorsRef.current,
                  [d.id]: true,
                };
                smartDoorSynced = true;
                soundFX.enterDoor();
              }
            } else if (dist > 2.25) {
              if (manualDoorLock[d.id] === 'closed') {
                delete manualDoorLock[d.id];
              }
              if (manualDoorLock[d.id] !== 'open' && d.isOpen) {
                d.setOpen(false);
                openDoorsRef.current = {
                  ...openDoorsRef.current,
                  [d.id]: false,
                };
                smartDoorSynced = true;
                soundFX.enterDoor();
              }
            }
          }
          if (smartDoorSynced) {
            onHouseEnvChangeRef.current?.({
              houseLightsOn: houseLightsOnRef.current,
              openDoors: { ...openDoorsRef.current },
              lampStates: { ...lampStatesRef.current },
            });
          }

          let bestDoor: (typeof houseStage.doors)[number] | null = null;
          let bestDoorDist = 2.35;
          for (const d of houseStage.doors) {
            const dist = Math.hypot(rig.root.position.x - d.x, rig.root.position.z - d.z);
            if (dist < bestDoorDist) {
              bestDoorDist = dist;
              bestDoor = d;
            }
          }
          if (pendingHouseDoorToggleRef.current) {
            pendingHouseDoorToggleRef.current = false;
            const targetDoor =
              bestDoor ??
              houseStage.doors.find((d) => d.id === nearbyHouseDoorId) ??
              null;
            if (targetDoor) {
              const nextOpen = !targetDoor.isOpen;
              targetDoor.setOpen(nextOpen);
              manualDoorLock[targetDoor.id] = nextOpen ? 'open' : 'closed';
              openDoorsRef.current = {
                ...openDoorsRef.current,
                [targetDoor.id]: nextOpen,
              };
              onHouseEnvChangeRef.current?.({
                houseLightsOn: houseLightsOnRef.current,
                openDoors: { ...openDoorsRef.current },
                lampStates: { ...lampStatesRef.current },
              });
              soundFX.enterDoor();
            }
          }
          nearbyHouseDoorId = bestDoor ? bestDoor.id : null;
          const nextDoorKey = bestDoor
            ? `${bestDoor.id}:${bestDoor.isOpen ? 1 : 0}`
            : '';
          if (nextDoorKey !== lastHouseDoorKey) {
            lastHouseDoorKey = nextDoorKey;
            onNearbyHouseDoorChangeRef.current?.(
              bestDoor
                ? {
                    id: bestDoor.id,
                    label: bestDoor.label,
                    isOpen: bestDoor.isOpen,
                  }
                : null,
            );
          }

          // Nearest lamp proximity & quick toggle signal
          const houseLamps = houseStage.getHouseLamps();
          let bestLamp: (typeof houseLamps)[number] | null = null;
          let bestLampDist = 2.25;
          for (const l of houseLamps) {
            const dist = Math.hypot(rig.root.position.x - l.x, rig.root.position.z - l.z);
            if (dist < bestLampDist) {
              bestLampDist = dist;
              bestLamp = l;
            }
          }
          if (pendingHouseLampToggleRef.current) {
            pendingHouseLampToggleRef.current = false;
            const targetLamp =
              bestLamp ??
              houseLamps.find((l) => l.id === nearbyHouseLampId) ??
              null;
            if (targetLamp) {
              const nextOn = !(lampStatesRef.current[targetLamp.id] ?? true);
              lampStatesRef.current = {
                ...lampStatesRef.current,
                [targetLamp.id]: nextOn,
              };
              houseStage.setLampOn(targetLamp.id, nextOn);
              onHouseEnvChangeRef.current?.({
                houseLightsOn: houseLightsOnRef.current,
                openDoors: { ...openDoorsRef.current },
                lampStates: { ...lampStatesRef.current },
              });
              soundFX.tap();
            }
          }
          nearbyHouseLampId = bestLamp ? bestLamp.id : null;
          const curLampOn = bestLamp
            ? lampStatesRef.current[bestLamp.id] ?? bestLamp.isOn
            : false;
          const nextLampKey = bestLamp ? `${bestLamp.id}:${curLampOn ? 1 : 0}` : '';
          if (nextLampKey !== lastHouseLampKey) {
            lastHouseLampKey = nextLampKey;
            onNearbyHouseLampChangeRef.current?.(
              bestLamp
                ? { id: bestLamp.id, label: bestLamp.name, isOn: curLampOn }
                : null,
            );
          }
        } else {
          selectionRing.visible = false;
          if (valleyStage) {
            const heldCan = Boolean(holdingWateringCanRef.current);
            if (heldCan !== lastWellCanHeld) {
              lastWellCanHeld = heldCan;
              valleyStage.setWellWateringCanVisible(!heldCan);
              rig.setHoldingWorldWateringCan(heldCan);
            }
            valleyTargetPlotId =
              manualTargetPlotId ??
              valleyStage.getTargetPlotAtPlayer(
                rig.root.position.x,
                rig.root.position.z,
                rig.root.rotation.y,
              );
            if (activeHighlightedPlotIdRef) {
              activeHighlightedPlotIdRef.current = valleyTargetPlotId;
            }
            valleyStage.syncFarmPlots(farmPlotsRef.current ?? {}, valleyTargetPlotId);
            valleyStage.syncLivestock(
              cowMilkReadyRef.current,
              coopEggCountRef.current,
              sheepWoolReadyRef.current,
              hiveHoneyReadyRef.current,
              artisanActiveRef.current,
              animalCareRef.current,
              feedMillActiveRef.current,
            );
            if (placingNectarBushRef.current) {
              const px =
                bushHoverPos?.x ??
                rig.root.position.x + Math.sin(rig.root.rotation.y) * 1.15;
              const pz =
                bushHoverPos?.z ??
                rig.root.position.z + Math.cos(rig.root.rotation.y) * 1.15;
              valleyStage.syncNectarBushes(nectarBushesRef.current ?? [], {
                active: true,
                x: px,
                z: pz,
                valid: valleyStage.isValidNectarBushPos(px, pz),
              });
            } else {
              valleyStage.syncNectarBushes(nectarBushesRef.current ?? [], null);
            }
            if (terraformModeRef.current) {
              const tx = terraHoverPos?.x ?? rig.root.position.x;
              const tz = terraHoverPos?.z ?? rig.root.position.z;
              const snapped = valleyStage.snapTerraformCell(tx, tz);
              valleyStage.syncTerraforming(
                valleyTerraformTilesRef.current ?? {},
                valleyBridgeStyleRef.current,
                {
                  active: true,
                  gx: snapped.gx,
                  gz: snapped.gz,
                  valid: snapped.valid,
                },
              );
            } else {
              valleyStage.syncTerraforming(
                valleyTerraformTilesRef.current ?? {},
                valleyBridgeStyleRef.current,
                null,
              );
            }
            valleyStage.update(elapsed, delta);
          }
          if (stage) {
            stage.setBridgeStyle(valleyBridgeStyleRef.current);
          }
        }

        // Timed blade/pickaxe contact impact -> node shake, chip burst, sound & 3D drop
        if (pendingImpact && stage) {
          pendingImpact.timer -= delta;
          if (pendingImpact.timer <= 0) {
            const { node, hitDirX, hitDirZ, toolId } = pendingImpact;
            pendingImpact = null;
            const len = Math.hypot(hitDirX, hitDirZ) || 1;
            const normX = hitDirX / len;
            const normZ = hitDirZ / len;

            if (node.kind === 'mushroom' || node.kind === 'bamboo_shoot') {
              playWoodChopSound();
              const harvestedId = stage.harvestMushroomNode(node.id);
              if (harvestedId) {
                const sideSign = Math.random() > 0.5 ? 1 : -1;
                const landDist = 0.72;
                const landX = node.x + (-normX * 0.5 - normZ * 0.65 * sideSign) * landDist;
                const landZ = node.z + (-normZ * 0.5 + normX * 0.65 * sideSign) * landDist;
                spawnGroundDrop(
                  harvestedId,
                  node.x,
                  node.y + 0.18,
                  node.z,
                  landX,
                  landZ,
                  playerY,
                );
                onHarvestImpactRef.current?.(node, harvestedId);
              } else {
                onHarvestImpactRef.current?.(node, null);
              }
            } else {
              stage.triggerHarvestHit(node.id, normX, normZ);
              const isWoodyHit = node.kind === 'tree' || node.kind === 'bamboo';
              if (isWoodyHit) {
                playWoodChopSound();
              } else {
                playRockMineSound();
              }

              spawnChipBurst(
                isWoodyHit ? 'tree' : 'rock',
                node.x - normX * node.radius * 0.45,
                node.y + (isWoodyHit ? 0.92 : 0.44),
                node.z - normZ * node.radius * 0.45,
                -normX,
                -normZ,
              );

              const nowMs = performance.now();
              let charge = nodeCharges.get(node.id);
              if (!charge || (charge.remainingDrops <= 0 && nowMs >= charge.rechargeAt)) {
                charge = {
                  remainingDrops: 3,
                  hitsLeftForNextDrop: randomHitsNeeded(),
                  rechargeAt: nowMs + 8500,
                };
              }

              if (charge.remainingDrops > 0) {
                charge.hitsLeftForNextDrop -= 1;
                if (charge.hitsLeftForNextDrop <= 0) {
                  charge.remainingDrops -= 1;
                  if (charge.remainingDrops > 0) {
                    charge.hitsLeftForNextDrop = randomHitsNeeded();
                  } else {
                    charge.rechargeAt = nowMs + 8500;
                  }
                  nodeCharges.set(node.id, charge);

                  let dropItem:
                    | 'mat_wood'
                    | 'mat_bamboo'
                    | 'mat_stone'
                    | 'mat_fossil_shell'
                    | 'mat_fossil_clam' =
                    node.kind === 'bamboo'
                      ? 'mat_bamboo'
                      : node.kind === 'tree'
                        ? 'mat_wood'
                        : 'mat_stone';
                  if (node.kind === 'rock' && inCaveRuntime && node.plateau === 'cave') {
                    const caveRoll = Math.random();
                    dropItem =
                      caveRoll < 1 / 3
                        ? 'mat_stone'
                        : caveRoll < 2 / 3
                          ? 'mat_fossil_shell'
                          : 'mat_fossil_clam';
                  }
                  const sideSign = Math.random() > 0.5 ? 1 : -1;
                  const landDist = node.radius + 0.65;
                  const landX = node.x + (-normX * 0.55 - normZ * 0.65 * sideSign) * landDist;
                  const landZ = node.z + (-normZ * 0.55 + normX * 0.65 * sideSign) * landDist;

                  spawnGroundDrop(
                    dropItem,
                    node.x - normX * 0.25,
                    node.y + (isWoodyHit ? 0.85 : 0.42),
                    node.z - normZ * 0.25,
                    landX,
                    landZ,
                    playerY,
                  );

                  // Cave-only bonus ore & diamond drops (overworld rocks strictly yield only mat_stone!)
                  const bonusItems: string[] = [];
                  if (node.kind === 'rock' && inCaveRuntime && node.plateau === 'cave') {
                    if (Math.random() < 0.48) {
                      bonusItems.push('ore_iron');
                    }
                    if (toolId === 'tool_pick_iron' || toolId === 'tool_pick_gold') {
                      if (Math.random() < 0.28) {
                        bonusItems.push('ore_gold');
                      }
                      if (Math.random() < 0.11) {
                        bonusItems.push('mat_diamond');
                      }
                    }
                    bonusItems.forEach((bId, bIdx) => {
                      const angleOffset = (bIdx + 1) * 0.72 * -sideSign;
                      const bCos = Math.cos(angleOffset);
                      const bSin = Math.sin(angleOffset);
                      const bx = -normX * bCos - -normZ * bSin;
                      const bz = -normX * bSin + -normZ * bCos;
                      spawnGroundDrop(
                        bId,
                        node.x - normX * 0.25,
                        node.y + 0.48,
                        node.z - normZ * 0.25,
                        node.x + bx * (node.radius + 0.78),
                        node.z + bz * (node.radius + 0.78),
                        playerY,
                      );
                    });
                  }

                  onHarvestImpactRef.current?.(
                    node,
                    dropItem,
                    bonusItems.length > 0 ? bonusItems : undefined,
                  );
                } else {
                  // Intermediate swing hit: tree/rock wobbles and chips fly without dropping item yet
                  nodeCharges.set(node.id, charge);
                }
              } else {
                onHarvestImpactRef.current?.(node, null);
              }
            }
          }
        }

        // Update pooled chip particles
        for (let i = 0; i < chipPool.length; i++) {
          const p = chipPool[i];
          if (!p.active) continue;
          p.age += delta;
          if (p.age >= p.life) {
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
          p.vy -= 13.5 * delta;
          p.mesh.position.x += p.vx * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;
          p.mesh.rotation.x += p.rx * delta;
          p.mesh.rotation.z += p.rz * delta;
          const fade = 1 - p.age / p.life;
          p.mesh.scale.setScalar(Math.max(0.1, fade));
        }

        // Update pooled 3D ground drops (arc -> rest -> magnet into bag)
        for (let i = 0; i < dropPool.length; i++) {
          const slot = dropPool[i];
          if (!slot.active) continue;
          slot.t += delta;
          slot.group.rotation.y += delta * 4.2;

          if (slot.phase === 'arc') {
            const p = Math.min(1, slot.t / 0.36);
            slot.group.position.x = THREE.MathUtils.lerp(slot.startX, slot.landX, p);
            slot.group.position.z = THREE.MathUtils.lerp(slot.startZ, slot.landZ, p);
            const baseY = THREE.MathUtils.lerp(slot.startY, slot.landY, p);
            slot.group.position.y = baseY + Math.sin(p * Math.PI) * 0.72;
            if (p >= 1) {
              slot.phase = 'rest';
              slot.t = 0;
            }
          } else if (slot.phase === 'rest') {
            const hop = Math.abs(Math.sin(slot.t * 14)) * 0.08 * Math.max(0, 1 - slot.t / 0.24);
            slot.group.position.y = slot.landY + hop;
            if (slot.t >= 0.24) {
              slot.phase = 'magnet';
              slot.t = 0;
            }
          } else {
            const tx = rig.root.position.x;
            const ty = rig.root.position.y + 0.65;
            const tz = rig.root.position.z;
            const pull = Math.min(1, delta * (9.5 + slot.t * 18));
            slot.group.position.x = THREE.MathUtils.lerp(slot.group.position.x, tx, pull);
            slot.group.position.y = THREE.MathUtils.lerp(slot.group.position.y, ty, pull);
            slot.group.position.z = THREE.MathUtils.lerp(slot.group.position.z, tz, pull);
            const shrink = Math.max(0.32, 0.95 - slot.t * 1.4);
            slot.group.scale.setScalar(shrink);

            const rem = Math.hypot(
              slot.group.position.x - tx,
              slot.group.position.y - ty,
              slot.group.position.z - tz,
            );
            if (rem < 0.34 || slot.t > 0.55) {
              slot.active = false;
              slot.group.visible = false;
              playPickupSound();
              onCollectDropItemRef.current?.(slot.itemId);
            }
          }
        }

        // Timed dust/bubble puff + strict frontal Bug/Sea Net catch evaluation on slam impact
        if (pendingNetDust) {
          pendingNetDust.timer -= delta;
          if (pendingNetDust.timer <= 0) {
            spawnWaterSplashes(
              pendingNetDust.x,
              pendingNetDust.y,
              pendingNetDust.z,
              isDiving ? 9 : 7,
              0.85,
              !isDiving,
            );
            pendingNetDust = null;
            const evalRes = bugManager
              ? bugManager.evaluateNetCatch(
                  rig.root.position.x,
                  playerY,
                  rig.root.position.z,
                  rig.root.rotation.y,
                  inCaveRuntime,
                )
              : valleyStage
                ? valleyStage.evaluateValleyNetCatch(
                    rig.root.position.x,
                    playerY,
                    rig.root.position.z,
                    rig.root.rotation.y,
                  )
                : null;
            if (evalRes?.caught) {
              const caughtEntry: CaughtBugEntry = {
                uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                bugId: evalRes.caught.def.id,
                name: evalRes.caught.def.name,
                rarity: evalRes.caught.def.rarity,
                weightKg: evalRes.caught.weightKg,
                xuValue: evalRes.caught.xuValue,
                caughtAt: Date.now(),
              };
              activeCaughtBug = caughtEntry;
              rig.setCaughtBug(caughtEntry.bugId);
              playCatchFanfareSound();
              onBugCaughtRef.current?.(caughtEntry);
            } else if (evalRes?.missedNearBug) {
              onBugAlertRef.current?.('Hụt rồi! Tiến sát thêm chút nữa rồi vung vợt nhé.');
            }
          }
        }

        // Timed 2-handed Kẹp biển snap impact + strict beach/seabed crawler catch evaluation
        if (pendingTongsImpact) {
          pendingTongsImpact.timer -= delta;
          if (pendingTongsImpact.timer <= 0) {
            spawnWaterSplashes(
              pendingTongsImpact.x,
              pendingTongsImpact.y,
              pendingTongsImpact.z,
              pendingTongsImpact.diving ? 9 : 6,
              0.78,
              !pendingTongsImpact.diving,
            );
            const snapDiving = pendingTongsImpact.diving;
            pendingTongsImpact = null;
            const evalRes = seaManager?.evaluateTongsCatch(
              rig.root.position.x,
              playerY,
              rig.root.position.z,
              rig.root.rotation.y,
              snapDiving,
            );
            if (evalRes?.caught) {
              const caughtEntry: CaughtSeaEntry = {
                uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                seaId: evalRes.caught.def.id,
                name: evalRes.caught.def.name,
                rarity: evalRes.caught.def.rarity,
                weightKg: evalRes.caught.weightKg,
                xuValue: evalRes.caught.xuValue,
                caughtAt: Date.now(),
              };
              activeCaughtSea = caughtEntry;
              rig.setCaughtSea(caughtEntry.seaId, evalRes.caught.def.carryMode);
              playCatchFanfareSound();
              onSeaCaughtRef.current?.(caughtEntry);
            } else if (evalRes?.nearSwimmingFish) {
              onBugAlertRef.current?.(
                'Cá và sinh vật bơi dưới biển phải dùng Cần câu nhé — Kẹp biển chỉ bắt cua, ghẹ, sò, san hô!',
              );
            } else if (evalRes?.missedNearCrawler) {
              onBugAlertRef.current?.(
                'Suýt trúng! Sinh vật giật mình bỏ chạy mất rồi — đi nhẹ rồi kẹp chuẩn hơn nhé!',
              );
            }
          }
        }

        // Fishing State Machine (cast -> 3s wait -> 3s fish swim -> 2-4 nibbles -> pull -> caught showcase)
        if (fishingPhase !== 'idle' && castWaterSpot) {
          fishPhaseTimer += delta;
          const wx = castWaterSpot.waterX;
          const wy = castWaterSpot.waterY;
          const wz = castWaterSpot.waterZ;

          if (fishingPhase === 'casting') {
            rig.getRodTipWorldPosition(_rodTipPos);
            if (fishPhaseTimer < 0.16) {
              bobberMesh.visible = true;
              bobberMesh.position.copy(_rodTipPos);
              fishCastStartX = _rodTipPos.x;
              fishCastStartY = _rodTipPos.y;
              fishCastStartZ = _rodTipPos.z;
            } else {
              const p = THREE.MathUtils.clamp((fishPhaseTimer - 0.16) / 0.34, 0, 1);
              bobberMesh.visible = true;
              bobberMesh.position.x = THREE.MathUtils.lerp(fishCastStartX, wx, p);
              bobberMesh.position.z = THREE.MathUtils.lerp(fishCastStartZ, wz, p);
              bobberMesh.position.y =
                THREE.MathUtils.lerp(fishCastStartY, wy + 0.03, p) +
                Math.sin(p * Math.PI) * 0.72;
            }
            if (fishPhaseTimer >= 0.5) {
              bobberMesh.position.set(wx, wy + 0.02, wz);
              spawnWaterSplashes(wx, wy, wz, 8, 1.0, false);
              spawnWaterRing(wx, wy, wz, 3.2, 0.72);
              playBobberSplashSound();
              fishingPhase = 'waiting_spawn';
              fishPhaseTimer = 0;
              rig.setFishingPose('wait', 0);
              onFishingStateChangeRef.current?.('waiting_spawn', null);
            }
          } else if (fishingPhase === 'waiting_spawn') {
            bobberMesh.visible = true;
            bobberMesh.position.set(wx, wy + 0.02 + Math.sin(elapsed * 3.4) * 0.015, wz);
            if (Math.floor((fishPhaseTimer - delta) / 1.4) !== Math.floor(fishPhaseTimer / 1.4)) {
              spawnWaterRing(wx, wy, wz, 1.8, 0.75);
            }
            if (fishPhaseTimer >= 3.0) {
              // Find a clear open-water spawn spot ~1.25m away from the bobber
              let sx = wx;
              let sz = wz;
              let found = false;
              const candAngles = [0, 0.6, -0.6, 1.2, -1.2, 2.0, -2.0, Math.PI];
              for (const rDist of [1.28, 0.95, 0.72]) {
                for (let ci = 0; ci < candAngles.length; ci++) {
                  const ca = rig.root.rotation.y + candAngles[ci];
                  const tx = wx + Math.sin(ca) * rDist;
                  const tz = wz + Math.cos(ca) * rDist;
                  if (isOpenWaterPoint(tx, tz, castWaterSpot.plateau)) {
                    sx = tx;
                    sz = tz;
                    found = true;
                    break;
                  }
                }
                if (found) break;
              }
              fishShadowStartX = sx;
              fishShadowStartZ = sz;
              fishShadowX = sx;
              fishShadowZ = sz;
              fishShadowYaw = Math.atan2(wx - sx, wz - sz);
              fishShadow.group.position.set(sx, wy - 0.042, sz);
              fishShadow.group.rotation.y = fishShadowYaw;
              const sScale =
                pendingFishRoll?.def.shadowScale ??
                (pendingSeaRoll ? getSeaShadowScale(pendingSeaRoll.def) : 1.0);
              fishShadow.group.scale.setScalar(sScale);
              fishShadow.group.visible = true;

              fishingPhase = 'approaching';
              fishPhaseTimer = 0;
              onFishingStateChangeRef.current?.('approaching', null);
            }
          } else if (fishingPhase === 'approaching') {
            const p = THREE.MathUtils.clamp(fishPhaseTimer / 3.0, 0, 1);
            const ease = 1 - Math.pow(1 - p, 2);
            const dirX = wx - fishShadowStartX;
            const dirZ = wz - fishShadowStartZ;
            const totalD = Math.hypot(dirX, dirZ) || 1;
            const stopRatio = Math.max(0, (totalD - 0.28) / totalD);
            fishShadowX = THREE.MathUtils.lerp(
              fishShadowStartX,
              fishShadowStartX + dirX * stopRatio,
              ease,
            );
            fishShadowZ = THREE.MathUtils.lerp(
              fishShadowStartZ,
              fishShadowStartZ + dirZ * stopRatio,
              ease,
            );
            fishShadow.group.position.set(fishShadowX, wy - 0.042, fishShadowZ);
            fishShadowYaw = Math.atan2(wx - fishShadowX, wz - fishShadowZ);
            fishShadow.group.rotation.y = fishShadowYaw + Math.sin(elapsed * 8) * 0.08;
            fishShadow.tailPivot.rotation.y = Math.sin(elapsed * 12) * 0.44;
            bobberMesh.position.set(wx, wy + 0.02 + Math.sin(elapsed * 3.6) * 0.014, wz);

            if (fishPhaseTimer >= 3.0) {
              totalNibbles = 2 + Math.floor(Math.random() * 3); // 2, 3, or 4 nibbles
              nibbleIndex = 0;
              nibbleSubState = 'pause';
              nibbleSubTimer = 0.25;
              fishingPhase = 'nibbling';
              fishPhaseTimer = 0;
              onFishingStateChangeRef.current?.('nibbling', null);
            }
          } else if (fishingPhase === 'nibbling') {
            nibbleSubTimer -= delta;
            fishShadow.tailPivot.rotation.y = Math.sin(elapsed * 13.5) * 0.48;
            if (nibbleSubState === 'pause') {
              bobberMesh.position.set(wx, wy + 0.02 + Math.sin(elapsed * 4) * 0.014, wz);
              fishShadow.group.position.set(
                fishShadowX - Math.sin(fishShadowYaw) * 0.06,
                wy - 0.055,
                fishShadowZ - Math.cos(fishShadowYaw) * 0.06,
              );
              if (nibbleSubTimer <= 0) {
                if (nibbleIndex < totalNibbles) {
                  nibbleSubState = 'dip';
                  nibbleSubTimer = 0.24;
                  nibbleIndex += 1;
                  spawnWaterRing(wx, wy, wz, 2.3, 0.55);
                  playFishNibbleSound();
                } else {
                  // Final nibble triggers bite & pull!
                  fishingPhase = 'biting';
                  fishPhaseTimer = 0;
                  spawnWaterSplashes(wx, wy, wz, 9, 1.15, false);
                  spawnWaterRing(wx, wy, wz, 3.6, 0.72);
                  playFishBiteSound();
                  rig.setFishingPose('pull', 0.4);
                  onFishingStateChangeRef.current?.('biting', null);
                }
              }
            } else {
              // Quick nibble bump against the bobber
              bobberMesh.position.set(wx, wy - 0.065, wz);
              fishShadow.group.position.set(
                wx - Math.sin(fishShadowYaw) * 0.14,
                wy - 0.05,
                wz - Math.cos(fishShadowYaw) * 0.14,
              );
              if (nibbleSubTimer <= 0) {
                nibbleSubState = 'pause';
                nibbleSubTimer = 0.65 + Math.random() * 0.38;
              }
            }
          } else if (fishingPhase === 'biting') {
            bobberMesh.position.set(
              wx + Math.sin(elapsed * 22) * 0.05,
              wy - 0.12,
              wz + Math.cos(elapsed * 19) * 0.05,
            );
            fishShadow.group.position.set(wx, wy - 0.06, wz);
            fishShadow.tailPivot.rotation.y = Math.sin(elapsed * 20) * 0.55;
            const isRareCatch =
              (pendingFishRoll?.def.rarity ?? pendingSeaRoll?.def.rarity) === 'rare';
            const biteWindow = isRareCatch ? 1.35 : 1.7;
            if (fishPhaseTimer >= biteWindow) {
              playReelSplashSound();
              onBugAlertRef.current?.('Chậm tay mất rồi! Sinh vật đã vùng chạy mất!');
              cancelFishingSession(false);
            }
          } else if (fishingPhase === 'pulling') {
            const targetDur =
              pendingFishRoll?.def.pullDurationSec ??
              (pendingSeaRoll ? getSeaPullDurationSec(pendingSeaRoll.def) : 1.8);
            pullElapsed += delta * pullSpeedBoost;
            const fightAngle = elapsed * 14.5;
            const thrashX = wx + Math.sin(fightAngle) * 0.24;
            const thrashZ = wz + Math.cos(fightAngle * 0.8) * 0.18;
            bobberMesh.position.set(
              thrashX,
              wy - 0.04 + Math.sin(elapsed * 24) * 0.05,
              thrashZ,
            );
            fishShadow.group.position.set(thrashX, wy - 0.055, thrashZ);
            fishShadow.group.rotation.y = Math.atan2(
              Math.cos(fightAngle),
              -Math.sin(fightAngle * 0.8),
            );
            fishShadow.tailPivot.rotation.y = Math.sin(elapsed * 26) * 0.6;

            rig.setFishingPose('pull', 0.48 + Math.sin(elapsed * 18) * 0.16);

            reelSplashAccum += delta;
            if (reelSplashAccum >= 0.085) {
              reelSplashAccum = 0;
              spawnWaterSplashes(thrashX, wy, thrashZ, 4, 1.15, false);
            }
            reelRingAccum += delta;
            if (reelRingAccum >= 0.22) {
              reelRingAccum = 0;
              spawnWaterRing(thrashX, wy, thrashZ, 3.3, 0.55);
            }
            reelSfxAccum += delta;
            if (reelSfxAccum >= 0.34) {
              reelSfxAccum = 0;
              playReelSplashSound();
            }

            if (pullElapsed >= targetDur && (pendingFishRoll || pendingSeaRoll)) {
              if (pendingSeaRoll) {
                const caughtSeaEntry: CaughtSeaEntry = {
                  uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                  seaId: pendingSeaRoll.def.id,
                  name: pendingSeaRoll.def.name,
                  rarity: pendingSeaRoll.def.rarity,
                  weightKg: pendingSeaRoll.weightKg,
                  xuValue: pendingSeaRoll.xuValue,
                  caughtAt: Date.now(),
                };
                fishingPhase = 'caught';
                activeCaughtSea = caughtSeaEntry;
                bobberMesh.visible = false;
                fishShadow.group.visible = false;
                fishingLine.visible = false;
                rig.setCaughtSea(caughtSeaEntry.seaId, pendingSeaRoll.def.carryMode);
                rig.setFishingPose('caught', 0);
                playCatchFanfareSound();
                onFishingStateChangeRef.current?.('idle', null);
                onSeaCaughtRef.current?.(caughtSeaEntry);
              } else if (pendingFishRoll) {
                const caughtEntry: CaughtFishEntry = {
                  uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                  fishId: pendingFishRoll.def.id,
                  name: pendingFishRoll.def.name,
                  rarity: pendingFishRoll.def.rarity,
                  weightKg: pendingFishRoll.weightKg,
                  xuValue: pendingFishRoll.xuValue,
                  caughtAt: Date.now(),
                };
                fishingPhase = 'caught';
                bobberMesh.visible = false;
                fishShadow.group.visible = false;
                fishingLine.visible = false;
                rig.setCaughtFish(caughtEntry.fishId, pendingFishRoll.def.carryMode);
                rig.setFishingPose('caught', 0);
                playCatchFanfareSound();
                onFishingStateChangeRef.current?.('caught', caughtEntry);
              }
            }
          }

          // Update live 3D fishing line between rod tip and bobber (zero allocations!)
          if (bobberMesh.visible && fishingPhase !== 'caught') {
            rig.getRodTipWorldPosition(_rodTipPos);
            _bobberLinePos.set(
              bobberMesh.position.x,
              bobberMesh.position.y + 0.25,
              bobberMesh.position.z,
            );
            const sag =
              fishingPhase === 'pulling' || fishingPhase === 'biting'
                ? 0.01
                : fishingPhase === 'casting'
                  ? 0.08
                  : 0.1;
            const posAttr = fishingLineGeo.getAttribute('position') as THREE.BufferAttribute;
            posAttr.setXYZ(0, _rodTipPos.x, _rodTipPos.y, _rodTipPos.z);
            posAttr.setXYZ(
              1,
              (_rodTipPos.x + _bobberLinePos.x) * 0.5,
              (_rodTipPos.y + _bobberLinePos.y) * 0.5 - sag,
              (_rodTipPos.z + _bobberLinePos.z) * 0.5,
            );
            posAttr.setXYZ(2, _bobberLinePos.x, _bobberLinePos.y, _bobberLinePos.z);
            posAttr.needsUpdate = true;
            fishingLine.visible = true;
          } else {
            fishingLine.visible = false;
          }
        }

        // Update pooled water splash & dust particles
        for (let i = 0; i < splashPool.length; i++) {
          const p = splashPool[i];
          if (!p.active) continue;
          p.age += delta;
          if (p.age >= p.life) {
            p.active = false;
            p.mesh.visible = false;
            continue;
          }
          p.vy -= p.gravity * delta;
          p.mesh.position.x += p.vx * delta;
          p.mesh.position.y += p.vy * delta;
          p.mesh.position.z += p.vz * delta;
          const fade = 1 - p.age / p.life;
          p.mesh.scale.setScalar(Math.max(0.1, fade));
        }

        // Update pooled expanding water ripple rings
        for (let i = 0; i < ringPool.length; i++) {
          const r = ringPool[i];
          if (!r.active) continue;
          r.age += delta;
          if (r.age >= r.life) {
            r.active = false;
            r.mesh.visible = false;
            continue;
          }
          const t = r.age / r.life;
          r.mesh.scale.setScalar(0.65 + t * r.maxScale);
          (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.72;
        }

        // Update pooled fading roller-skate wheel tracks
        for (let i = 0; i < skateTrailPool.length; i++) {
          const st = skateTrailPool[i];
          if (!st.active) continue;
          st.age += delta;
          if (st.age >= st.life) {
            st.active = false;
            st.mesh.visible = false;
            continue;
          }
          const t = st.age / st.life;
          const fade = 1 - t;
          (st.mesh.material as THREE.MeshBasicMaterial).opacity = 0.32 * fade * fade;
        }

        // Lock OrbitControls while dragging a seed bag or harvest sickle across 3D farm plots
        controls.enabled = !(isFarmSweepActiveRef?.current);

        // Smooth camera tracking, auto-follow, climbing, diving & caught close-up framing!
        const charPos = rig.root.position;
        const preset = cameraPresetRef.current;
        controls.maxPolarAngle =
          coralStage && (isDiving || camera.position.y < -0.05)
            ? Math.PI * 0.78
            : Math.PI * 0.46;
        const focusY =
          isClimbing || isDiving || outfitRef.current.mount === 'dragon-poke'
            ? charPos.y + (outfitRef.current.mount === 'dragon-poke' ? 1.52 : 0)
            : groundY;

        if (fishingPhase === 'caught' || activeCaughtBug !== null || activeCaughtSea !== null) {
          const heldSeaId =
            activeCaughtSea?.seaId ??
            (heldShowcaseCritterRef.current?.kind === 'sea'
              ? heldShowcaseCritterRef.current.id
              : undefined);
          const isGiantWhale =
            heldSeaId === 'sea_blue_whale' ||
            heldSeaId === 'sea_sperm_whale' ||
            heldSeaId === 'sea_whale_shark';
          const isHugeHug =
            isGiantWhale ||
            (fishingPhase === 'caught' && pendingFishRoll?.def.carryMode === 'hug') ||
            (activeCaughtSea !== null && getSeaDef(activeCaughtSea.seaId).carryMode === 'hug');
          const camDist = isGiantWhale ? 3.65 : isHugeHug ? 2.9 : 2.45;
          const camHeight = isGiantWhale ? 1.48 : isHugeHug ? 1.24 : 1.15;
          const yaw = rig.root.rotation.y;
          const sinY = Math.sin(yaw);
          const cosY = Math.cos(yaw);
          _targetLookAt.set(charPos.x, focusY + 0.56, charPos.z);
          _targetCamPos.set(
            charPos.x + sinY * camDist + cosY * 0.38,
            focusY + camHeight,
            charPos.z + cosY * camDist - sinY * 0.38,
          );
          const k = 6.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, k, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, k, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, k, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, k, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, k, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, k, delta);
          controls.update();
        } else if (isTransitioningCamRef.current) {
          if (preset === 'overview' && !inCaveRuntime) {
            if (houseStage) {
              _targetLookAt.set(-1.5, 0.5, -1.0);
              _targetCamPos.set(-1.5, 14.8, 13.8);
            } else if (isValleyMap) {
              _targetLookAt.set(0.5, 0.8, -0.5);
              _targetCamPos.set(14.5, 16.5, 18.0);
            } else if (coralStage) {
              _targetLookAt.set(0, 0.5, 0);
              _targetCamPos.set(22.0, 22.0, 26.0);
            } else {
              _targetLookAt.set(-2.5, 7.0, -24.0);
              _targetCamPos.set(22.0, 29.5, 27.0);
            }
          } else if (preset === 'closeup') {
            _targetLookAt.set(charPos.x, focusY + 1.05, charPos.z);
            _targetCamPos.set(
              charPos.x + 0.25,
              focusY + 1.48,
              charPos.z + 2.55,
            );
          } else {
            // Classic steady 'animal-crossing' view behind & above player
            _targetLookAt.set(charPos.x, focusY + 0.72, charPos.z);
            _targetCamPos.set(
              charPos.x,
              focusY + (inCaveRuntime ? 2.6 : 4.35),
              charPos.z + (inCaveRuntime ? 4.4 : 7.2),
            );
          }

          const k = 6.2;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetCamPos.x,
            k,
            delta,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetCamPos.y,
            k,
            delta,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetCamPos.z,
            k,
            delta,
          );

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _targetLookAt.x,
            k,
            delta,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _targetLookAt.y,
            k,
            delta,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _targetLookAt.z,
            k,
            delta,
          );

          if (camera.position.distanceTo(_targetCamPos) < 0.04) {
            isTransitioningCamRef.current = false;
          }
          controls.update();
        } else if (preset !== 'overview' || inCaveRuntime) {
          const followK = isClimbing ? 7.6 : 6.6;
          const prevX = controls.target.x;
          const prevY = controls.target.y;
          const prevZ = controls.target.z;

          const targetLookY = focusY + (preset === 'closeup' ? 1.02 : 0.72);

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            charPos.x,
            followK,
            delta,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            targetLookY,
            followK,
            delta,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            charPos.z,
            followK,
            delta,
          );

          camera.position.x += controls.target.x - prevX;
          camera.position.y += controls.target.y - prevY;
          camera.position.z += controls.target.z - prevZ;

          controls.update();

          // Smooth climbing framing only (classic Animal Crossing keeps steady angle without dizzying spin!)
          if (!isUserDraggingCam && isClimbing) {
            _camOffset.copy(camera.position).sub(controls.target);
            _spherical.setFromVector3(_camOffset);

            const climbTargetDist = preset === 'closeup' ? 3.2 : 8.4;
            const climbTargetPhi = 1.04;
            _spherical.radius = THREE.MathUtils.damp(
              _spherical.radius,
              climbTargetDist,
              4.5,
              delta,
            );
            _spherical.phi = THREE.MathUtils.damp(
              _spherical.phi,
              climbTargetPhi,
              4.8,
              delta,
            );
            if (manualCamCooldown <= 0) {
              let thetaDiff = 0 - _spherical.theta;
              while (thetaDiff > Math.PI) thetaDiff -= Math.PI * 2;
              while (thetaDiff < -Math.PI) thetaDiff += Math.PI * 2;
              _spherical.theta += thetaDiff * (1 - Math.exp(-3.4 * delta));
            }

            _camOffset.setFromSpherical(_spherical);
            camera.position.copy(controls.target).add(_camOffset);
          }
        } else {
          controls.update();
        }

        // Keep camera strictly above terrain / seabed and outside steep cliff walls
        if (houseStage) {
          if (camera.position.y < 1.2) camera.position.y = 1.2;
        } else if (valleyStage) {
          valleyStage.clampCameraPosition(camera.position, focusY);
        } else if (coralStage) {
          const minCamY = coralStage.getSeabedHeight(camera.position.x, camera.position.z) + 0.45;
          if (camera.position.y < minCamY) camera.position.y = minCamY;
          coralStage.applyCameraEnvironment(scene, camera.position.y);
        } else {
          stage!.clampCameraPosition(camera.position, playerY, focusY, isClimbing);
        }

        renderer.render(scene, camera);

        // Zero-GC 3D-to-2D projection for Hot Air Balloon ("Sang Thung lũng" / "Về Đảo Mây") when standing close
        const balloonDist =
          balloonAnchor && !houseStage && !inCaveRuntime && (isValleyMap || playerY < 5.5)
            ? Math.hypot(
                charPos.x - balloonAnchor.groundX,
                charPos.z - balloonAnchor.groundZ,
              )
            : 99;
        let isNearBalloon = balloonDist < 2.75;
        if (isNearBalloon && balloonAnchor) {
          _balloonProj
            .set(balloonAnchor.x, balloonAnchor.y, balloonAnchor.z)
            .project(camera);
          if (_balloonProj.z > 1) {
            isNearBalloon = false;
          } else if (balloonLabelRef.current) {
            const w = container.clientWidth || window.innerWidth;
            const h = container.clientHeight || window.innerHeight;
            const sx = (_balloonProj.x * 0.5 + 0.5) * w;
            const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
            balloonLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
        if (isNearBalloon !== lastNearBalloon) {
          lastNearBalloon = isNearBalloon;
          onBalloonProximityRef.current?.(isNearBalloon);
        }

        const cloudBoatDist =
          cloudBoatAnchor && !houseStage && !inCaveRuntime && playerY < 8.5
            ? Math.hypot(
                charPos.x - cloudBoatAnchor.groundX,
                charPos.z - cloudBoatAnchor.groundZ,
              )
            : 99;
        let isNearCloudBoat = cloudBoatDist < 3.25;
        if (isNearCloudBoat && cloudBoatAnchor) {
          _balloonProj
            .set(cloudBoatAnchor.x, cloudBoatAnchor.y, cloudBoatAnchor.z)
            .project(camera);
          if (_balloonProj.z > 1) {
            isNearCloudBoat = false;
          } else if (cloudBoatLabelRef?.current) {
            const w = container.clientWidth || window.innerWidth;
            const h = container.clientHeight || window.innerHeight;
            const sx = (_balloonProj.x * 0.5 + 0.5) * w;
            const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
            cloudBoatLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
        if (isNearCloudBoat !== lastNearCloudBoat) {
          lastNearCloudBoat = isNearCloudBoat;
          onCloudBoatProximityRef.current?.(isNearCloudBoat);
        }

        const isNearDockGuide = Boolean(
          coralStage &&
            dockSignPos &&
            !isDiving &&
            Math.hypot(charPos.x - dockSignPos.x, charPos.z - dockSignPos.z) < 2.65,
        );
        if (isNearDockGuide !== lastNearDockGuide) {
          lastNearDockGuide = isNearDockGuide;
          onDockGuideProximityRef.current?.(isNearDockGuide);
        }

        // Valley interactive anchors (Home Door, Kitchen, Farmer Tom, Dairy Cows, Chicken Coop) + targeted plot
        if (houseStage && valleyStage) {
          if (lastNearWellCan) {
            lastNearWellCan = false;
            onNearWellCanChangeRef.current?.(false);
          }
          if (
            lastValleyProx.nearHome ||
            lastValleyProx.nearKitchen ||
            lastValleyProx.nearFarmer ||
            lastValleyProx.nearCow ||
            lastValleyProx.nearCoop ||
            lastValleyProx.nearSheep ||
            lastValleyProx.nearHive ||
            lastValleyProx.nearArtisan ||
            lastValleyProx.nearFeedMill
          ) {
            lastValleyProx = {
              nearHome: false,
              nearKitchen: false,
              nearFarmer: false,
              nearCow: false,
              nearCoop: false,
              nearSheep: false,
              nearHive: false,
              nearArtisan: false,
              nearFeedMill: false,
            };
            onValleyProximityRef.current?.(lastValleyProx);
          }
          if (lastNearbyPlotKey !== '') {
            lastNearbyPlotKey = '';
            onNearbyFarmPlotRef.current?.(null);
          }
        } else if (valleyStage) {
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          const projectValleyAnchor = (
            anchor: ValleyInteractAnchor | null,
            ref: React.RefObject<HTMLDivElement | null> | undefined,
            maxDist: number,
          ): boolean => {
            if (!anchor) return false;
            const d = Math.hypot(
              charPos.x - anchor.groundX,
              charPos.z - anchor.groundZ,
            );
            if (d > maxDist) return false;
            _balloonProj.set(anchor.x, anchor.y, anchor.z).project(camera);
            if (_balloonProj.z > 1) return false;
            if (ref?.current) {
              const sx = (_balloonProj.x * 0.5 + 0.5) * w;
              const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
              ref.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
            }
            return true;
          };

          const nearHome = projectValleyAnchor(
            valleyHomeAnchor,
            valleyHomeLabelRef,
            2.95,
          );
          const nearKitchen = projectValleyAnchor(
            valleyKitchenAnchor,
            valleyKitchenLabelRef,
            3.35,
          );
          const nearFarmer = projectValleyAnchor(
            valleyFarmerAnchor,
            valleyFarmerLabelRef,
            3.35,
          );
          const nearCow = projectValleyAnchor(
            valleyStage.getCowAnchor(),
            valleyCowLabelRef,
            3.6,
          );
          const nearCoop = projectValleyAnchor(valleyCoopAnchor, valleyCoopLabelRef, 3.6);
          const nearSheep = projectValleyAnchor(
            valleyStage.getSheepAnchor(),
            valleySheepLabelRef,
            3.6,
          );
          const nearHive = projectValleyAnchor(valleyHiveAnchor, valleyHiveLabelRef, 3.5);
          const nearArtisan = projectValleyAnchor(
            valleyArtisanAnchor,
            valleyArtisanLabelRef,
            3.5,
          );
          const nearFeedMill = projectValleyAnchor(
            valleyFeedMillAnchor,
            valleyFeedMillLabelRef,
            3.5,
          );
          const nearWellCan = projectValleyAnchor(
            valleyWellCanAnchor,
            valleyWellCanLabelRef,
            3.15,
          );

          if (nearWellCan !== lastNearWellCan) {
            lastNearWellCan = nearWellCan;
            onNearWellCanChangeRef.current?.(nearWellCan);
          }

          if (
            nearHome !== lastValleyProx.nearHome ||
            nearKitchen !== lastValleyProx.nearKitchen ||
            nearFarmer !== lastValleyProx.nearFarmer ||
            nearCow !== lastValleyProx.nearCow ||
            nearCoop !== lastValleyProx.nearCoop ||
            nearSheep !== lastValleyProx.nearSheep ||
            nearHive !== lastValleyProx.nearHive ||
            nearArtisan !== lastValleyProx.nearArtisan ||
            nearFeedMill !== lastValleyProx.nearFeedMill
          ) {
            lastValleyProx = {
              nearHome,
              nearKitchen,
              nearFarmer,
              nearCow,
              nearCoop,
              nearSheep,
              nearHive,
              nearArtisan,
              nearFeedMill,
            };
            onValleyProximityRef.current?.(lastValleyProx);
          }

          const targetPlotObj =
            valleyTargetPlotId && farmPlotsRef.current
              ? farmPlotsRef.current[valleyTargetPlotId] ?? null
              : null;
          const nextPlotKey = targetPlotObj
            ? `${targetPlotObj.id}:${targetPlotObj.stage}:${targetPlotObj.watered ? 1 : 0}:${targetPlotObj.fertilized ? 1 : 0}:${targetPlotObj.cropId ?? 'none'}`
            : '';
          if (nextPlotKey !== lastNearbyPlotKey) {
            lastNearbyPlotKey = nextPlotKey;
            onNearbyFarmPlotRef.current?.(targetPlotObj ? { ...targetPlotObj } : null);
          }
        }

        // Zero-GC 3D-to-2D projection for "Jacob" brown bear NPC (visible only when close on lower island)
        let isNearJacob = false;
        if (jacob && !isClimbing && !inCaveRuntime && playerY < 5.5) {
          const jDist = Math.hypot(
            charPos.x - jacob.root.position.x,
            charPos.z - jacob.root.position.z,
          );
          if (jDist < 3.6) {
            jacob.getHeadAnchor(_jacobHead);
            _jacobProj.copy(_jacobHead).project(camera);
            if (_jacobProj.z <= 1) {
              isNearJacob = true;
              if (jacobLabelRef.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_jacobProj.x * 0.5 + 0.5) * w;
                const sy = (-_jacobProj.y * 0.5 + 0.5) * h;
                jacobLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearJacob !== lastNearJacob) {
          lastNearJacob = isNearJacob;
          onJacobProximityRef.current?.(isNearJacob);
        }

        // Zero-GC 3D-to-2D projection for "Monki" merchant NPC beside his produce cart
        let isNearMonki = false;
        if (monki && !isClimbing && !inCaveRuntime && playerY >= 10.2 && playerY < 15.8) {
          const mDist = Math.hypot(
            charPos.x - monki.monkiGroup.position.x,
            charPos.z - monki.monkiGroup.position.z,
          );
          if (mDist < 4.0) {
            monki.getHeadAnchor(_monkiHead);
            _monkiProj.copy(_monkiHead).project(camera);
            if (_monkiProj.z <= 1) {
              isNearMonki = true;
              if (monkiLabelRef?.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_monkiProj.x * 0.5 + 0.5) * w;
                const sy = (-_monkiProj.y * 0.5 + 0.5) * h;
                monkiLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearMonki !== lastNearMonki) {
          lastNearMonki = isNearMonki;
          onMonkiProximityRef.current?.(isNearMonki);
        }

        // Zero-GC 3D-to-2D projection for "Bảng nhiệm vụ" in Upper Town Square
        let isNearQuestBoard = false;
        if (questBoardAnchor && !isClimbing && !inCaveRuntime && playerY >= 10.2 && playerY < 15.8) {
          const qbDist = Math.hypot(
            charPos.x - questBoardAnchor.groundX,
            charPos.z - questBoardAnchor.groundZ,
          );
          if (qbDist < 3.8) {
            _balloonProj
              .set(questBoardAnchor.x, questBoardAnchor.y, questBoardAnchor.z)
              .project(camera);
            if (_balloonProj.z <= 1) {
              isNearQuestBoard = true;
              if (questBoardLabelRef.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                questBoardLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearQuestBoard !== lastNearQuestBoard) {
          lastNearQuestBoard = isNearQuestBoard;
          onQuestBoardProximityRef.current?.(isNearQuestBoard);
        }

        // Zero-GC 3D-to-2D projection for Cave Mining Guide Signpost
        let isNearCaveSign = false;
        if (caveSignAnchor && inCaveRuntime && !isClimbing) {
          const csDist = Math.hypot(
            charPos.x - caveSignAnchor.x,
            charPos.z - caveSignAnchor.z,
          );
          if (csDist < 1.65) {
            _balloonProj
              .set(caveSignAnchor.x, caveSignAnchor.y + 0.55, caveSignAnchor.z)
              .project(camera);
            if (_balloonProj.z <= 1) {
              isNearCaveSign = true;
              if (caveSignLabelRef?.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                caveSignLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearCaveSign !== lastNearCaveSign) {
          lastNearCaveSign = isNearCaveSign;
          onCaveSignProximityRef.current?.(isNearCaveSign);
        }

        // Zero-GC 3D-to-2D projection for Lower Island Cozy Campfire Soup Pot
        let isNearSoupPot = false;
        if (soupPotAnchor && !inCaveRuntime && !isClimbing && !activeSeatId && playerY < 5.5) {
          const spDist = Math.hypot(
            charPos.x - soupPotAnchor.x,
            charPos.z - soupPotAnchor.z,
          );
          if (spDist < 2.9) {
            _balloonProj
              .set(soupPotAnchor.x, soupPotAnchor.y + 0.45, soupPotAnchor.z)
              .project(camera);
            if (_balloonProj.z <= 1) {
              isNearSoupPot = true;
              if (soupPotLabelRef?.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                soupPotLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        if (isNearSoupPot !== lastNearSoupPot) {
          lastNearSoupPot = isNearSoupPot;
          onSoupPotProximityRef.current?.(isNearSoupPot);
        }

        // Zero-GC 3D-to-2D projections for West Upper Plateau Park & Observatory Elevator
        let nearFossilCenter = false;
        let nearCloudGallery = false;
        let nearFerrisWheel = false;
        let nearElevator: 'bottom' | 'top' | null = null;
        if (westPark && observatoryElevator && !isClimbing && !inCaveRuntime && elevRideState === 'idle') {
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          if (playerY >= 10.2 && playerY < 15.8) {
            const fcDist = Math.hypot(
              charPos.x - westPark.fossilCenterAnchor.groundX,
              charPos.z - westPark.fossilCenterAnchor.groundZ,
            );
            if (fcDist < 4.0) {
              _balloonProj
                .set(westPark.fossilCenterAnchor.x, westPark.fossilCenterAnchor.y, westPark.fossilCenterAnchor.z)
                .project(camera);
              if (_balloonProj.z <= 1) {
                nearFossilCenter = true;
                if (fossilCenterLabelRef?.current) {
                  const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                  const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                  fossilCenterLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
                }
              }
            }

            const cgDist = Math.hypot(
              charPos.x - westPark.cloudGalleryAnchor.groundX,
              charPos.z - westPark.cloudGalleryAnchor.groundZ,
            );
            if (cgDist < 4.3) {
              _balloonProj
                .set(westPark.cloudGalleryAnchor.x, westPark.cloudGalleryAnchor.y, westPark.cloudGalleryAnchor.z)
                .project(camera);
              if (_balloonProj.z <= 1) {
                nearCloudGallery = true;
                if (cloudGalleryLabelRef?.current) {
                  const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                  const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                  cloudGalleryLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
                }
              }
            }

            // Ferris Wheel uses its own rideable seat button ("Ngồi Đu Quay Mây") so keep static anchor hidden
            nearFerrisWheel = false;

            const elBotDist = Math.hypot(
              charPos.x - observatoryElevator.cabinX,
              charPos.z - observatoryElevator.cabinZ,
            );
            if (elBotDist < 3.4) {
              _balloonProj.copy(observatoryElevator.labelPosBottom).project(camera);
              if (_balloonProj.z <= 1) {
                nearElevator = 'bottom';
                if (elevatorLabelRef?.current) {
                  const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                  const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                  elevatorLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
                }
              }
            }
          } else if (playerY >= observatoryElevator.deckY - 3.5) {
            const elTopDist = Math.hypot(
              charPos.x - observatoryElevator.boardTopX,
              charPos.z - observatoryElevator.boardTopZ,
            );
            if (elTopDist < 3.1) {
              _balloonProj.copy(observatoryElevator.labelPosTop).project(camera);
              if (_balloonProj.z <= 1) {
                nearElevator = 'top';
                if (elevatorLabelRef?.current) {
                  const sx = (_balloonProj.x * 0.5 + 0.5) * w;
                  const sy = (-_balloonProj.y * 0.5 + 0.5) * h;
                  elevatorLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
                }
              }
            }
          }
        }
        const ridingElevator = elevRideState !== 'idle';
        if (
          nearFossilCenter !== lastWestParkProx.nearFossilCenter ||
          nearCloudGallery !== lastWestParkProx.nearCloudGallery ||
          nearFerrisWheel !== lastWestParkProx.nearFerrisWheel ||
          nearElevator !== lastWestParkProx.nearElevator ||
          ridingElevator !== lastWestParkProx.ridingElevator
        ) {
          lastWestParkProx = {
            nearFossilCenter,
            nearCloudGallery,
            nearFerrisWheel,
            nearElevator,
            ridingElevator,
          };
          onWestParkProximityRef.current?.(lastWestParkProx);
        }

        // Zero-GC 3D-to-2D projection for nearest Town Shopkeeper NPC
        let nearestTownNpc = null;
        if (townNpcs && !isClimbing && !inCaveRuntime && playerY >= 10.2 && playerY < 15.8) {
          const candidate = townNpcs.getNearestNpc(charPos.x, charPos.z, 3.6);
          if (candidate) {
            townNpcs.getHeadAnchor(candidate, _townNpcHead);
            _townNpcProj.copy(_townNpcHead).project(camera);
            if (_townNpcProj.z <= 1) {
              nearestTownNpc = candidate;
              if (townNpcLabelRef.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_townNpcProj.x * 0.5 + 0.5) * w;
                const sy = (-_townNpcProj.y * 0.5 + 0.5) * h;
                townNpcLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        const nextTownNpcId = nearestTownNpc ? nearestTownNpc.spec.id : null;
        if (nextTownNpcId !== lastNearestTownNpcId) {
          lastNearestTownNpcId = nextTownNpcId;
          onNearestTownNpcRef.current?.(nearestTownNpc ? nearestTownNpc.spec : null);
        }

        // Zero-GC 3D-to-2D projection for nearest Animal Villager Neighbor
        let nearestVillager = null;
        if (
          villagerManager &&
          !isClimbing &&
          !inCaveRuntime &&
          !nearestTownNpc
        ) {
          const candidate = villagerManager.getNearestVillager(
            charPos.x,
            charPos.z,
            playerY,
            3.25,
          );
          if (candidate) {
            villagerManager.getHeadAnchor(candidate, _villagerHead);
            _villagerProj.copy(_villagerHead).project(camera);
            if (_villagerProj.z <= 1) {
              nearestVillager = candidate;
              if (villagerLabelRef?.current) {
                const w = container.clientWidth || window.innerWidth;
                const h = container.clientHeight || window.innerHeight;
                const sx = (_villagerProj.x * 0.5 + 0.5) * w;
                const sy = (-_villagerProj.y * 0.5 + 0.5) * h;
                villagerLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              }
            }
          }
        }
        const nextVillagerId = nearestVillager ? nearestVillager.spec.id : null;
        if (nextVillagerId !== lastNearestVillagerId) {
          lastNearestVillagerId = nextVillagerId;
          onNearestVillagerRef.current?.(
            nearestVillager ? nearestVillager.spec : null,
          );
        }

        // 3D-to-2D projection for exact-tap Pet or Egg/Creature Pet radial fan menu
        const activeAnchorPet =
          eggPetMenuOpenRef.current && eggPet && eggPet.root.visible
            ? eggPet
            : petMenuOpenRef.current && pet && pet.root.visible
              ? pet
              : null;
        if (activeAnchorPet && !isClimbing) {
          activeAnchorPet.getMenuAnchor(_petAnchor);
          _petProj.copy(_petAnchor).project(camera);
          if (_petProj.z > 1) {
            if (petMenuAnchorRef?.current) {
              petMenuAnchorRef.current.style.visibility = 'hidden';
            }
          } else if (petMenuAnchorRef?.current) {
            const w = container.clientWidth || window.innerWidth;
            const h = container.clientHeight || window.innerHeight;
            const sx = (_petProj.x * 0.5 + 0.5) * w;
            const sy = (-_petProj.y * 0.5 + 0.5) * h;
            petMenuAnchorRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
            petMenuAnchorRef.current.style.visibility = 'visible';
          }
        } else if (petMenuAnchorRef?.current) {
          petMenuAnchorRef.current.style.visibility = 'hidden';
        }

        // Proximity detection for Tree/Bamboo Chopping, Mushroom/Bamboo-Shoot Foraging, & Rock/Ore Mining
        let candidateHarvest: HarvestNodeInfo | null = null;
        const activeToolId = equippedToolIdRef.current;
        if (
          !isClimbing &&
          activeSeatId === null &&
          !jacobOpenRef.current &&
          !monkiOpenRef.current &&
          activeTownNpcIdRef.current === null
        ) {
          const isAxe = activeToolId ? isAxeTool(activeToolId) : false;
          const isPick = activeToolId ? isPickaxeTool(activeToolId) : false;
          const activePlateau: 'lower' | 'upper' | 'cave' | null = inCaveRuntime
            ? 'cave'
            : playerY < 6.0
              ? 'lower'
              : playerY >= 9.5
                ? 'upper'
                : null;

          if (activePlateau) {
            let bestSurfaceDist = 1.78;
            for (let i = 0; i < harvestNodes.length; i++) {
              const hn = harvestNodes[i];
              if (hn.plateau !== activePlateau) continue;
              if (hn.kind === 'bamboo_shoot') {
                if (hn.available === false) continue;
              } else if (isAxe) {
                if (hn.kind === 'mushroom') {
                  if (hn.available === false) continue;
                } else if (hn.kind !== 'tree' && hn.kind !== 'bamboo') {
                  continue;
                }
              } else if (isPick) {
                if (hn.kind !== 'rock') continue;
              } else {
                continue;
              }
              const maxDist =
                hn.kind === 'mushroom' || hn.kind === 'bamboo_shoot' ? 1.55 : 1.78;
              const d = Math.hypot(charPos.x - hn.x, charPos.z - hn.z) - hn.radius;
              if (d < maxDist && d < bestSurfaceDist) {
                bestSurfaceDist = d;
                candidateHarvest = hn;
              }
            }
          }
        }
        activeNearestHarvest = candidateHarvest;
        const nextHarvestId = candidateHarvest
          ? `${candidateHarvest.id}:${candidateHarvest.available === false ? 0 : 1}`
          : null;
        if (nextHarvestId !== lastNearbyHarvestId) {
          lastNearbyHarvestId = nextHarvestId;
          onNearbyHarvestRef.current?.(candidateHarvest ? { ...candidateHarvest } : null);
        }

        // Proximity detection for Pickable Fruit Trees ("Hái táo" / "Hái quả mọng")
        let candidateFruit: FruitTreeInfo | null = null;
        if (
          !isClimbing &&
          !isAirborne &&
          !inCaveRuntime &&
          activeSeatId === null &&
          fishingPhase === 'idle' &&
          !jacobOpenRef.current &&
          !monkiOpenRef.current &&
          activeTownNpcIdRef.current === null
        ) {
          const activePlateau: 'lower' | 'upper' | null =
            playerY < 6.0 ? 'lower' : playerY >= 9.5 ? 'upper' : null;
          if (activePlateau) {
            let bestFruitDist = 1.38;
            for (let i = 0; i < fruitTreeNodes.length; i++) {
              const ft = fruitTreeNodes[i];
              if (!ft.hasFruit || ft.plateau !== activePlateau) continue;
              const d = Math.hypot(charPos.x - ft.x, charPos.z - ft.z) - ft.radius;
              if (d < bestFruitDist) {
                bestFruitDist = d;
                candidateFruit = ft;
              }
            }
          }
        }
        activeNearestFruit = candidateFruit;
        const nextFruitKey = candidateFruit
          ? `${candidateFruit.id}:${candidateFruit.fruitKind}`
          : '';
        if (nextFruitKey !== lastNearbyFruitKey) {
          lastNearbyFruitKey = nextFruitKey;
          onNearbyFruitRef.current?.(candidateFruit ? { ...candidateFruit } : null);
        }

        // Proximity detection for Open-Water Fishing Spot when holding Fishing Rod (Sky Island, Cave Pond, Valley brook & Coral shore/pier)
        let nextWaterSpot: WaterFishingSpot | null = null;
        if (
          activeToolId === 'tool_rod_wood' &&
          fishingPhase === 'idle' &&
          !isClimbing &&
          !isAirborne &&
          !isDiving &&
          activeSeatId === null &&
          !jacobOpenRef.current &&
          !monkiOpenRef.current &&
          activeTownNpcIdRef.current === null
        ) {
          nextWaterSpot = findWaterFishingSpot(
            charPos.x,
            playerY,
            charPos.z,
            rig.root.rotation.y,
            isCoralMap ? 'coral' : isValleyMap ? 'valley' : 'island',
            inCaveRuntime,
          );
        }
        activeWaterSpot = nextWaterSpot;
        const canFishNow = nextWaterSpot !== null;
        if (canFishNow !== lastCanFish) {
          lastCanFish = canFishNow;
          onCanFishChangeRef.current?.(canFishNow);
        }

        // Hilltop picnic blanket (4 cushions) + Restaurant & Park Tea tables + Lower Swing, Upper Spring Horses & Cloud Ferris Wheel
        let nextZoneKey = '';
        if (stage && activeSeatId === FERRIS_SEAT_ID && ferrisSeat) {
          nextZoneKey = 'ferris-wheel';
        } else if (
          coralStage &&
          !isDiving &&
          !isAirborne &&
          Math.hypot(charPos.x - picnicCenter.x, charPos.z - picnicCenter.z) < 2.25
        ) {
          nextZoneKey = 'picnic';
        } else if (stage && !isClimbing && !inCaveRuntime && elevRideState === 'idle' && playerY >= 16.2 && playerY < 30.0) {
          if (Math.hypot(charPos.x - picnicCenter.x, charPos.z - picnicCenter.z) < 2.25) {
            nextZoneKey = 'picnic';
          }
        } else if (stage && !isClimbing && !inCaveRuntime && elevRideState === 'idle' && playerY >= 10.2 && playerY < 16.2) {
          if (
            onsenCenter &&
            onsenSeats.length > 0 &&
            Math.hypot(charPos.x - onsenCenter.x, charPos.z - onsenCenter.z) < 3.65
          ) {
            nextZoneKey = 'onsen-pool';
          } else if (
            ferrisSeat &&
            Math.hypot(charPos.x - ferrisSeat.x, charPos.z - ferrisSeat.z) < 2.85
          ) {
            nextZoneKey = 'ferris-wheel';
          } else if (
            springHorseSeats.length > 0 &&
            Math.hypot(charPos.x - springHorsesCenter.x, charPos.z - springHorsesCenter.z) < 2.65
          ) {
            nextZoneKey = 'spring-horses';
          } else {
            let bestDist = 2.45;
            let bestTableId: number | null = null;
            for (const tbl of diningTables) {
              const d = Math.hypot(charPos.x - tbl.x, charPos.z - tbl.z);
              if (d < bestDist) {
                bestDist = d;
                bestTableId = tbl.id;
              }
            }
            if (bestTableId !== null) {
              nextZoneKey = `table-${bestTableId}`;
            }
          }
        } else if (stage && swingSeat && !isClimbing && !inCaveRuntime && playerY < 5.5) {
          if (
            Math.hypot(
              charPos.x - swingSeat.x,
              charPos.z - swingSeat.z,
            ) < 2.25
          ) {
            nextZoneKey = 'swing';
          }
        }

        if (nextZoneKey !== lastSeatZoneKey) {
          lastSeatZoneKey = nextZoneKey;
          if (nextZoneKey === 'picnic') {
            activeZoneSeats = picnicSeats;
          } else if (nextZoneKey === 'onsen-pool') {
            activeZoneSeats = onsenSeats;
          } else if (nextZoneKey.startsWith('table-')) {
            const tblId = Number(nextZoneKey.slice(6));
            const tbl = diningTables.find((t) => t.id === tblId);
            activeZoneSeats = tbl
              ? diningSeats.filter((s) => tbl.seatIds.includes(s.id))
              : [];
          } else if (nextZoneKey === 'ferris-wheel' && ferrisSeat) {
            activeZoneSeats = [ferrisSeat];
          } else if (nextZoneKey === 'spring-horses' && springHorseSeats.length > 0) {
            activeZoneSeats = springHorseSeats;
          } else if (nextZoneKey === 'swing' && swingSeat) {
            activeZoneSeats = [swingSeat];
          } else {
            activeZoneSeats = [];
          }
          onPicnicProximityRef.current?.(activeZoneSeats.length > 0, activeZoneSeats);
          if (activeZoneSeats.length === 0 && activeSeatId !== null) {
            const wasFerris = activeSeatId === FERRIS_SEAT_ID;
            activeSeatId = null;
            swingSeat?.setOccupied(false);
            clearSpringHorses();
            ferrisSeat?.setOccupied(false);
            rig.root.rotation.x = 0;
            if (wasFerris && ferrisSeat) {
              const dp = ferrisSeat.getDismountPos();
              rig.root.position.set(dp.x, dp.y, dp.z);
              playerY = dp.y;
              prevGroundY = dp.y;
              velY = 0;
              isAirborne = false;
            }
            onActivePicnicSeatRef.current?.(null);
          }
        }

        if (activeZoneSeats.length > 0 && activeSeatId === null) {
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          for (let i = 0; i < activeZoneSeats.length; i++) {
            const btn = seatButtonRefs.current[i];
            const seat = activeZoneSeats[i];
            if (!btn || !seat) continue;
            const seatBtnYOffset = (ONSEN_SEAT_IDS as readonly number[]).includes(seat.id)
              ? 0.92
              : 0.45;
            _seatProj.set(seat.x, seat.y + seatBtnYOffset, seat.z).project(camera);
            if (_seatProj.z > 1) {
              btn.style.visibility = 'hidden';
            } else {
              const sx = (_seatProj.x * 0.5 + 0.5) * w;
              const sy = (-_seatProj.y * 0.5 + 0.5) * h;
              btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              btn.style.visibility = 'visible';
            }
          }
        }

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        if (pickFarmPlotAtClientPosRef) {
          pickFarmPlotAtClientPosRef.current = null;
        }
        if (activeHighlightedPlotIdRef) {
          activeHighlightedPlotIdRef.current = null;
        }
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        canvas.removeEventListener('pointermove', onCanvasPointerMove);
        canvas.removeEventListener('pointerdown', onCanvasPointerDown);
        canvas.removeEventListener('pointerup', onCanvasPointerUp);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);

        houseSyncTickRef.current = null;
        houseEnvSyncRef.current = null;
        controls?.dispose();
        rig?.dispose();
        jacob?.dispose();
        monki?.dispose();
        pet?.dispose();
        eggPet?.dispose();
        townNpcs?.dispose();
        villagerManager?.dispose();
        bugManager?.dispose();
        seaManager?.dispose();
        houseStage?.dispose();
        stage?.dispose();
        valleyStage?.dispose();
        coralStage?.dispose();
        selectionRingGeo.dispose();
        selectionRingMat.dispose();
        woodChipGeo.dispose();
        woodChipMat.dispose();
        stoneChipGeo.dispose();
        stoneChipMat.dispose();
        splashGeo.dispose();
        splashMat.dispose();
        dustMat.dispose();
        dirtMat.dispose();
        ringGeo.dispose();
        for (const r of ringPool) {
          (r.mesh.material as THREE.Material).dispose();
        }
        skateTrailGeo.dispose();
        skateTrailBaseMat.dispose();
        for (const st of skateTrailPool) {
          (st.mesh.material as THREE.Material).dispose();
        }
        fishingLineGeo.dispose();
        fishingLineMat.dispose();
        for (const obj of [bobberMesh, fishShadow.group]) {
          obj.traverse((node) => {
            if ((node as THREE.Mesh).isMesh) {
              const m = node as THREE.Mesh;
              m.geometry?.dispose();
              if (Array.isArray(m.material)) {
                m.material.forEach((mt) => mt.dispose());
              } else {
                m.material?.dispose();
              }
            }
          });
        }
        for (const d of dropPool) {
          d.group.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = obj as THREE.Mesh;
              m.geometry?.dispose();
              if (Array.isArray(m.material)) {
                m.material.forEach((mt) => mt.dispose());
              } else {
                m.material?.dispose();
              }
            }
          });
        }
        disposeSharedMaterialResources();
        if (renderer) {
          const gl = renderer.getContext();
          renderer.dispose();
          try {
            gl.getExtension('WEBGL_lose_context')?.loseContext();
          } catch {
            // ignore
          }
        }
        if (canvas.parentElement === container) {
          container.removeChild(canvas);
        }
        rigRef.current = null;
        jacobRef.current = null;
        monkiRef.current = null;
        petRef.current = null;
        eggPetRef.current = null;
        townNpcManagerRef.current = null;
        villagerManagerRef.current = null;
        stageRef.current = null;
        valleyStageRef.current = null;
      };
    } catch (err) {
      setFallbackError(
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo đồ họa 3D trên trình duyệt này.',
      );
    }
  }, [worldMap]);

  if (fallbackError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F6EFE2] p-6">
        <div className="max-w-md rounded-2xl border border-[#E2D6C3] bg-[#FFFDF8] p-6 text-center shadow-sm">
          <h2 className="font-display text-lg font-bold text-[#2D2620]">
            Chưa bật được 3D trên thiết bị này
          </h2>
          <p className="mt-2 text-sm text-[#6B5E52]">{fallbackError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-[#4FA451] px-5 py-2.5 text-sm font-bold text-white shadow-sm active:scale-95"
          >
            Tải lại game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full overflow-hidden"
    />
  );
};
