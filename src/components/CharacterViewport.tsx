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
import { PetCompanion } from '../characters/petCompanion';
import { TownNpcManager } from '../characters/townNpcs';
import {
  createSkyIslandStage,
  FruitTreeInfo,
  HarvestNodeInfo,
  PicnicSeatInfo,
  SurfaceType,
} from '../worlds/skyIslandStage';
import {
  createValleyStage,
  ValleyInteractAnchor,
  ValleyStage,
} from '../worlds/valleyStage';
import { disposeSharedMaterialResources, createToonMaterial } from '../engine/materials';
import type {
  CaughtBugEntry,
  CaughtFishEntry,
  ToolId,
  TownBuildingId,
  TownNpcSpec,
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
  worldMap?: 'island' | 'valley';
  species: CharacterSpecies;
  outfit: OutfitConfig;
  action: ActionType;
  cameraPreset: CameraPreset;
  moveInputRef: React.MutableRefObject<{ x: number; y: number }>;
  resetPoseSignal: number;
  jumpSignal: number;
  balloonLabelRef: React.RefObject<HTMLDivElement | null>;
  jacobLabelRef: React.RefObject<HTMLDivElement | null>;
  questBoardLabelRef: React.RefObject<HTMLDivElement | null>;
  townNpcLabelRef: React.RefObject<HTMLDivElement | null>;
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
  activeTownNpcId?: TownBuildingId | null;
  townNpcWaveSignal?: { id: TownBuildingId; seq: number } | null;
  onActionCancel?: () => void;
  onSurfaceChange?: (surface: SurfaceType) => void;
  onBalloonProximityChange?: (near: boolean) => void;
  onPicnicProximityChange?: (near: boolean, seats: PicnicSeatInfo[]) => void;
  onActivePicnicSeatChange?: (seatId: number | null) => void;
  onJacobProximityChange?: (near: boolean) => void;
  onInteractJacob?: () => void;
  onQuestBoardProximityChange?: (near: boolean) => void;
  onInteractQuestBoard?: () => void;
  onNearestTownNpcChange?: (spec: TownNpcSpec | null) => void;
  onInteractTownNpc?: (id: TownBuildingId) => void;
  equippedToolId?: ToolId | null;
  holdingWateringCan?: boolean;
  harvestSignal?: number;
  onNearbyHarvestChange?: (target: HarvestNodeInfo | null) => void;
  onHarvestImpact?: (node: HarvestNodeInfo, yieldedItemId: string | null) => void;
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
  fishingActionSignal?: number;
  fishingDismissSignal?: number;
  onCanFishChange?: (canFish: boolean) => void;
  onFishingStateChange?: (phase: FishingPhase, caught: CaughtFishEntry | null) => void;
  netCatchSignal?: number;
  bugDismissSignal?: number;
  onBugCaught?: (caught: CaughtBugEntry) => void;
  onBugAlert?: (msg: string) => void;
  heldShowcaseCritter?: {
    kind: 'fish' | 'bug' | 'dish' | 'crop';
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
    nearKitchen: boolean;
    nearFarmer: boolean;
    nearCow: boolean;
    nearCoop: boolean;
    nearSheep: boolean;
    nearHive: boolean;
    nearArtisan: boolean;
    nearFeedMill: boolean;
  }) => void;
  onInteractKitchen?: () => void;
  onInteractFarmer?: () => void;
  onInteractCow?: () => void;
  onInteractCoop?: () => void;
  onInteractSheep?: () => void;
  onInteractHive?: () => void;
  onInteractArtisan?: () => void;
  onInteractFeedMill?: () => void;
}

const _moveVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _balloonProj = new THREE.Vector3();
const _jacobProj = new THREE.Vector3();
const _jacobHead = new THREE.Vector3();
const _townNpcProj = new THREE.Vector3();
const _townNpcHead = new THREE.Vector3();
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
  jacobLabelRef,
  questBoardLabelRef,
  townNpcLabelRef,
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
  activeTownNpcId = null,
  townNpcWaveSignal = null,
  onActionCancel,
  onSurfaceChange,
  onBalloonProximityChange,
  onPicnicProximityChange,
  onActivePicnicSeatChange,
  onJacobProximityChange,
  onInteractJacob,
  onQuestBoardProximityChange,
  onInteractQuestBoard,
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
  fishingActionSignal = 0,
  fishingDismissSignal = 0,
  onCanFishChange,
  onFishingStateChange,
  netCatchSignal = 0,
  bugDismissSignal = 0,
  onBugCaught,
  onBugAlert,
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
  onInteractKitchen,
  onInteractFarmer,
  onInteractCow,
  onInteractCoop,
  onInteractSheep,
  onInteractHive,
  onInteractArtisan,
  onInteractFeedMill,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const rigRef = useRef<CritterCharacterRig | null>(null);
  const jacobRef = useRef<JacobBearNpc | null>(null);
  const petRef = useRef<PetCompanion | null>(null);
  const townNpcManagerRef = useRef<TownNpcManager | null>(null);
  const stageRef = useRef<ReturnType<typeof createSkyIslandStage> | null>(null);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const isTransitioningCamRef = useRef<boolean>(true);
  const speciesRef = useRef<CharacterSpecies>(species);
  const outfitRef = useRef<OutfitConfig>(outfit);
  const actionRef = useRef<ActionType>(action);
  const jacobOpenRef = useRef<boolean>(jacobOpen);
  jacobOpenRef.current = jacobOpen;
  const activeTownNpcIdRef = useRef<TownBuildingId | null>(activeTownNpcId);
  activeTownNpcIdRef.current = activeTownNpcId;
  const selectedPicnicSeatRef = useRef<number | null>(selectedPicnicSeat);
  selectedPicnicSeatRef.current = selectedPicnicSeat;
  const onActionCancelRef = useRef(onActionCancel);
  onActionCancelRef.current = onActionCancel;
  const onSurfaceChangeRef = useRef(onSurfaceChange);
  onSurfaceChangeRef.current = onSurfaceChange;
  const onBalloonProximityRef = useRef(onBalloonProximityChange);
  onBalloonProximityRef.current = onBalloonProximityChange;
  const onPicnicProximityRef = useRef(onPicnicProximityChange);
  onPicnicProximityRef.current = onPicnicProximityChange;
  const onActivePicnicSeatRef = useRef(onActivePicnicSeatChange);
  onActivePicnicSeatRef.current = onActivePicnicSeatChange;
  const onJacobProximityRef = useRef(onJacobProximityChange);
  onJacobProximityRef.current = onJacobProximityChange;
  const onInteractJacobRef = useRef(onInteractJacob);
  onInteractJacobRef.current = onInteractJacob;
  const onQuestBoardProximityRef = useRef(onQuestBoardProximityChange);
  onQuestBoardProximityRef.current = onQuestBoardProximityChange;
  const onInteractQuestBoardRef = useRef(onInteractQuestBoard);
  onInteractQuestBoardRef.current = onInteractQuestBoard;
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
  const onClosePetMenuRef = useRef(onClosePetMenu);
  onClosePetMenuRef.current = onClosePetMenu;
  const onCanFishChangeRef = useRef(onCanFishChange);
  onCanFishChangeRef.current = onCanFishChange;
  const onFishingStateChangeRef = useRef(onFishingStateChange);
  onFishingStateChangeRef.current = onFishingStateChange;
  const onBugCaughtRef = useRef(onBugCaught);
  onBugCaughtRef.current = onBugCaught;
  const onBugAlertRef = useRef(onBugAlert);
  onBugAlertRef.current = onBugAlert;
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
  const onPlaceNectarBushRef = useRef(onPlaceNectarBush);
  onPlaceNectarBushRef.current = onPlaceNectarBush;

  // Physics refs synced from React signals
  const pendingJumpRef = useRef<boolean>(false);
  const pendingResetRef = useRef<boolean>(false);
  const pendingPicnicSeatRef = useRef<boolean>(false);
  const pendingHarvestRef = useRef<boolean>(false);
  const pendingPickFruitRef = useRef<boolean>(false);
  const pendingPetJoyRef = useRef<boolean>(false);
  const pendingPetWhistleRef = useRef<boolean>(false);
  const pendingFishingActionRef = useRef<boolean>(false);
  const pendingFishingDismissRef = useRef<boolean>(false);
  const pendingNetCatchRef = useRef<boolean>(false);
  const pendingBugDismissRef = useRef<boolean>(false);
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
    if (jacobWaveSignal > 0) {
      jacobRef.current?.triggerWave();
    }
  }, [jacobWaveSignal]);

  useEffect(() => {
    if (townNpcWaveSignal) {
      townNpcManagerRef.current?.triggerWave(townNpcWaveSignal.id);
    }
  }, [townNpcWaveSignal]);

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
    if (bugDismissSignal > 0) {
      pendingBugDismissRef.current = true;
    }
  }, [bugDismissSignal]);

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
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let controls: OrbitControls | null = null;
    let stage: ReturnType<typeof createSkyIslandStage> | null = null;
    let valleyStage: ValleyStage | null = null;
    let rig: CritterCharacterRig | null = null;
    let jacob: JacobBearNpc | null = null;
    let pet: PetCompanion | null = null;
    let townNpcs: TownNpcManager | null = null;
    let bugManager: BugWorldManager | null = null;
    const isValleyMap = worldMap === 'valley';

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

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 165);

      if (isValleyMap) {
        valleyStage = createValleyStage(scene);
        stageRef.current = null;
      } else {
        stage = createSkyIslandStage(scene);
        stageRef.current = stage;
      }

      const activeGroundHeight = (x: number, z: number, curY?: number): number =>
        valleyStage
          ? valleyStage.getGroundHeight(x, z, curY)
          : stage
            ? stage.getGroundHeight(x, z, curY)
            : 0;

      const activeResolveCollision = (
        x: number,
        z: number,
        actorRadius = 0.36,
        curY = 0,
        airHeight = 0,
      ) =>
        valleyStage
          ? valleyStage.resolveCollision(x, z, actorRadius, curY, airHeight)
          : stage
            ? stage.resolveCollision(x, z, actorRadius, curY, airHeight)
            : { x, z };

      const spawn = valleyStage
        ? valleyStage.getSpawnPoint()
        : stage!.getSpawnPoint();
      const vineZone = stage ? stage.getVineZone() : null;
      const balloonAnchor = valleyStage
        ? valleyStage.getBalloonAnchor()
        : stage!.getBalloonAnchor();
      const fruitTreeNodes = stage ? stage.getFruitTreeNodes() : [];
      const picnicSeats = stage ? stage.getPicnicSeats() : [];
      const picnicCenter = stage ? stage.getPicnicCenter() : { x: 0, z: 0 };
      const diningSeats = stage ? stage.getDiningSeats() : [];
      const diningTables = stage ? stage.getDiningTables() : [];
      const allSeats: PicnicSeatInfo[] = [...picnicSeats, ...diningSeats];
      const questBoardAnchor = stage ? stage.getQuestBoardAnchor() : null;
      const questBoardRayTargets = stage ? stage.getQuestBoardRayTargets() : [];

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

      onPicnicProximityRef.current?.(false, picnicSeats);
      onNearWellCanChangeRef.current?.(false);
      onValleyProximityRef.current?.({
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
      interface GroundDropSlot {
        group: THREE.Group;
        woodMesh: THREE.Group;
        stoneMesh: THREE.Group;
        appleMesh: THREE.Group;
        berryMesh: THREE.Group;
        active: boolean;
        itemId: 'mat_wood' | 'mat_stone' | 'ing_apple' | 'ing_berry';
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
      for (let i = 0; i < 6; i++) {
        const dg = new THREE.Group();
        const wm = buildItem3DMesh('mat_wood');
        const sm = buildItem3DMesh('mat_stone');
        const am = buildItem3DMesh('ing_apple');
        const bm = buildItem3DMesh('ing_berry');
        wm.scale.setScalar(0.85);
        sm.scale.setScalar(0.85);
        am.scale.setScalar(0.95);
        bm.scale.setScalar(0.95);
        dg.add(wm, sm, am, bm);
        dg.visible = false;
        scene.add(dg);
        dropPool.push({
          group: dg,
          woodMesh: wm,
          stoneMesh: sm,
          appleMesh: am,
          berryMesh: bm,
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
        itemId: 'mat_wood' | 'mat_stone' | 'ing_apple' | 'ing_berry',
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
        slot.active = true;
        slot.itemId = itemId;
        slot.phase = 'arc';
        slot.t = 0;
        slot.startX = sx;
        slot.startY = sy;
        slot.startZ = sz;
        slot.landX = lx;
        slot.landZ = lz;
        slot.landY = activeGroundHeight(lx, lz, refY) + 0.06;
        slot.woodMesh.visible = itemId === 'mat_wood';
        slot.stoneMesh.visible = itemId === 'mat_stone';
        slot.appleMesh.visible = itemId === 'ing_apple';
        slot.berryMesh.visible = itemId === 'ing_berry';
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
      } else {
        jacobRef.current = null;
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

      if (!isValleyMap && stage) {
        townNpcs = new TownNpcManager();
        townNpcManagerRef.current = townNpcs;
        scene.add(townNpcs.root);

        bugManager = new BugWorldManager(stage.getGroundHeight, stage.resolveCollision);
        scene.add(bugManager.root);
      } else {
        townNpcManagerRef.current = null;
      }

      let playerY = spawn.y;
      let prevGroundY = spawn.y;
      let velY = 0;
      let isAirborne = false;
      let isClimbing = false;
      let climbProgress = 0;
      let climbAnimPhase = 0;
      let vineCooldown = 0;
      let activeSeatId: number | null = null;
      let lastNearBalloon = false;
      let lastSeatZoneKey = '';
      let activeZoneSeats: PicnicSeatInfo[] = [];
      let lastNearJacob = false;
      let lastNearQuestBoard = false;
      let lastNearestTownNpcId: TownBuildingId | null = null;
      let lastNearbyHarvestId: string | null = null;
      let activeNearestHarvest: HarvestNodeInfo | null = null;
      let lastNearbyFruitKey = '';
      let activeNearestFruit: FruitTreeInfo | null = null;
      let lastNearbyPlotKey = '';
      let lastNearWellCan = false;
      let lastWellCanHeld: boolean | null = null;
      let lastValleyProx = {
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
      let netCooldownTimer = 0;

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

      let activeCaughtBug: CaughtBugEntry | null = null;
      let lastSyncedShowcaseKey = '';
      let currentPlayerSpeed = 0;

      const cancelBugShowcase = (resetCam = false) => {
        if (!activeCaughtBug) return;
        activeCaughtBug = null;
        rig?.setCaughtBug(null);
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
        bobberMesh.visible = false;
        fishShadow.group.visible = false;
        fishingLine.visible = false;
        rig?.setCaughtFish(null);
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
      const valleyGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const groundHitPt = new THREE.Vector3();

      // Exact 3D body raycast + Hay Day plot click selection & nectar bush placement
      let downX = 0;
      let downY = 0;
      let downTime = 0;
      let downId = -1;
      const onCanvasPointerMove = (e: PointerEvent) => {
        if (!valleyStage || !placingNectarBushRef.current) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        _pointerNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        _raycaster.setFromCamera(_pointerNdc, camera);
        if (_raycaster.ray.intersectPlane(valleyGroundPlane, groundHitPt)) {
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

        // Strictly check exact 3D pet body meshes (no oversized hitbox!)
        if (pet && pet.root.visible) {
          const petHits = _raycaster.intersectObjects(pet.rayTargets, false);
          if (petHits.length > 0) {
            onInteractPetRef.current?.();
            return;
          }
        }

        if (valleyStage) {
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
          manualTargetPlotId = null;
        } else {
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

          if (questBoardAnchor && playerY >= 9.5 && playerY < 16.5) {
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
        if (disposed || !renderer || !scene || !rig || (!stage && !valleyStage) || !controls) {
          return;
        }

        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();

        vineCooldown = Math.max(0, vineCooldown - delta);
        netCooldownTimer = Math.max(0, netCooldownTimer - delta);

        // If player switched away from fishing rod or net mid-session, clean up smoothly
        if (fishingPhase !== 'idle' && equippedToolIdRef.current !== 'tool_rod_wood') {
          cancelFishingSession(true);
        }
        if (activeCaughtBug && equippedToolIdRef.current !== 'tool_net_wood') {
          cancelBugShowcase(true);
        }

        if (pendingFishingDismissRef.current) {
          pendingFishingDismissRef.current = false;
          if (fishingPhase === 'caught') {
            cancelFishingSession(true);
          }
        }

        if (pendingBugDismissRef.current) {
          pendingBugDismissRef.current = false;
          if (activeCaughtBug) {
            cancelBugShowcase(true);
          }
        }

        if (fishingPhase === 'idle' && activeCaughtBug === null) {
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

        if (pendingResetRef.current) {
          pendingResetRef.current = false;
          cancelFishingSession(true);
          cancelBugShowcase(true);
          const sp = valleyStage ? valleyStage.getSpawnPoint() : stage!.getSpawnPoint();
          rig.root.position.set(sp.x, sp.y, sp.z);
          rig.root.rotation.y = 0;
          playerY = sp.y;
          prevGroundY = sp.y;
          velY = 0;
          isAirborne = false;
          isClimbing = false;
          vineCooldown = 0.4;
          manualCamCooldown = 0;
          if (activeSeatId !== null) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }
        }

        if (pendingPicnicSeatRef.current) {
          pendingPicnicSeatRef.current = false;
          const targetId = selectedPicnicSeatRef.current;
          if (targetId === null || targetId === activeSeatId) {
            if (activeSeatId !== null) {
              activeSeatId = null;
              onActivePicnicSeatRef.current?.(null);
            }
          } else if (!isClimbing && fishingPhase === 'idle') {
            const seat = allSeats.find((s) => s.id === targetId);
            if (seat) {
              activeSeatId = seat.id;
              isAirborne = false;
              velY = 0;
              rig.root.position.set(seat.x, seat.y, seat.z);
              rig.root.rotation.y = seat.yaw;
              playerY = seat.y;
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
              pendingFishRoll = rollFishCatch();
              fishingPhase = 'casting';
              fishPhaseTimer = 0;
              rig.setCaughtFish(null);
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
              cancelFishingSession(true);
            }
          }
        }

        if (pendingNetCatchRef.current) {
          pendingNetCatchRef.current = false;
          if (
            equippedToolIdRef.current === 'tool_net_wood' &&
            netCooldownTimer <= 0 &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !activeCaughtBug &&
            !isClimbing &&
            !isAirborne &&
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

        if (pendingHarvestRef.current) {
          pendingHarvestRef.current = false;
          const toolId = equippedToolIdRef.current;
          if (
            toolId &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !isClimbing &&
            !isAirborne &&
            activeSeatId === null &&
            activeNearestHarvest
          ) {
            const isAxe = toolId === 'tool_axe_wood' || toolId === 'tool_axe_stone';
            const isPick = toolId === 'tool_pick_wood' || toolId === 'tool_pick_stone';
            if (
              (isAxe && activeNearestHarvest.kind === 'tree') ||
              (isPick && activeNearestHarvest.kind === 'rock')
            ) {
              clearActiveAction();
              const hitDirX = activeNearestHarvest.x - rig.root.position.x;
              const hitDirZ = activeNearestHarvest.z - rig.root.position.z;
              swingTargetYaw = Math.atan2(hitDirX, hitDirZ);
              swingLockTimer = 0.62;
              rig.triggerSwing(activeNearestHarvest.kind === 'tree' ? 'chop' : 'mine');
              pendingImpact = {
                node: activeNearestHarvest,
                timer: 0.23,
                hitDirX,
                hitDirZ,
              };
            }
          }
        }

        if (pendingPickFruitRef.current) {
          pendingPickFruitRef.current = false;
          if (
            stage &&
            swingLockTimer <= 0 &&
            fishingPhase === 'idle' &&
            !isClimbing &&
            !isAirborne &&
            activeSeatId === null &&
            activeNearestFruit &&
            stage.harvestFruitTree(activeNearestFruit.id)
          ) {
            clearActiveAction();
            const hitDirX = activeNearestFruit.x - rig.root.position.x;
            const hitDirZ = activeNearestFruit.z - rig.root.position.z;
            const len = Math.hypot(hitDirX, hitDirZ) || 1;
            const normX = hitDirX / len;
            const normZ = hitDirZ / len;
            swingTargetYaw = Math.atan2(hitDirX, hitDirZ);
            swingLockTimer = 0.34;
            stage.triggerHarvestHit(activeNearestFruit.id, normX, normZ);
            playWoodChopSound();

            const dropItem: 'ing_apple' | 'ing_berry' =
              activeNearestFruit.fruitKind === 'berry' ? 'ing_berry' : 'ing_apple';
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
          if (activeSeatId !== null) {
            activeSeatId = null;
            onActivePicnicSeatRef.current?.(null);
          }
          if (isClimbing && vineZone && stage) {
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
          } else if (!isAirborne) {
            velY = 6.35;
            isAirborne = true;
          }
        }

        let inputLen = 0;
        let lookYaw = 0;
        let groundY = playerY;
        let isSneaking = false;

        if (isClimbing && vineZone && stage) {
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

          const holdingBugNet = equippedToolIdRef.current === 'tool_net_wood';
          const shiftHeld = Boolean(keysPressed['ShiftLeft'] || keysPressed['ShiftRight']);
          if (holdingBugNet && hasKeyboardMove && shiftHeld && inputLen > 0.04) {
            inputLen = 0.25;
          }

          const moveDeadzone = holdingBugNet ? 0.04 : 0.08;

          if (fishingPhase !== 'idle' || activeCaughtBug !== null) {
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

          if (activeSeatId !== null && inputLen > 0.14) {
            activeSeatId = null;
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
          if (activeSeatId !== null) {
            const seat = allSeats.find((s) => s.id === activeSeatId);
            if (seat) {
              rig.root.position.set(seat.x, seat.y, seat.z);
              rig.root.rotation.y = seat.yaw;
              playerY = seat.y;
              groundY = seat.y;
            }
            inputLen = 0;
          } else {
            let moveDirZ = 0;
            if (
              inputLen > moveDeadzone &&
              swingLockTimer <= 0 &&
              fishingPhase === 'idle' &&
              !activeCaughtBug
            ) {
              _moveVec.normalize();
              const camYaw = Math.atan2(
                camera.position.x - controls.target.x,
                camera.position.z - controls.target.z,
              );
              const worldAngle = Math.atan2(_moveVec.x, _moveVec.z) + camYaw;
              moveDirZ = Math.cos(worldAngle);

              let speed = inputLen > 0.62 ? 3.7 : 2.05;
              if (holdingBugNet) {
                if (inputLen < 0.58) {
                  const t = THREE.MathUtils.clamp((inputLen - 0.04) / 0.54, 0, 1);
                  speed = THREE.MathUtils.lerp(0.36, 1.88, t * 0.65 + t * t * 0.35);
                  isSneaking = true;
                } else {
                  const t = (inputLen - 0.58) / 0.42;
                  speed = THREE.MathUtils.lerp(1.95, 3.7, t);
                }
              }
              currentPlayerSpeed = speed;

              const nx =
                rig.root.position.x + Math.sin(worldAngle) * speed * delta;
              const nz =
                rig.root.position.z + moveDirZ * speed * delta;
              const curAirHeight = isAirborne
                ? Math.max(0, playerY - prevGroundY)
                : 0;
              let resolved = activeResolveCollision(
                nx,
                nz,
                0.36,
                playerY,
                curAirHeight,
              );

              // Prevent walking straight through Jacob NPC on lower island or 9 shopkeepers in town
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
                  );
                }
              } else if (townNpcs && playerY >= 10.2 && playerY < 15.8) {
                const afterNpc = townNpcs.resolvePlayerCollision(resolved.x, resolved.z, 0.36);
                if (afterNpc.x !== resolved.x || afterNpc.z !== resolved.z) {
                  resolved = activeResolveCollision(
                    afterNpc.x,
                    afterNpc.z,
                    0.36,
                    playerY,
                    curAirHeight,
                  );
                }
              }

              rig.root.position.x = resolved.x;
              rig.root.position.z = resolved.z;

              let angleDiff = worldAngle - rig.root.rotation.y;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              rig.root.rotation.y += angleDiff * Math.min(1, delta * (isSneaking ? 8 : 12));
              lookYaw = THREE.MathUtils.clamp(angleDiff, -1, 1);
            }

            groundY = activeGroundHeight(
              rig.root.position.x,
              rig.root.position.z,
              playerY,
            );
            prevGroundY = groundY;

            if (isAirborne) {
              velY -= 17.5 * delta;
              playerY += velY * delta;
              if (playerY <= groundY) {
                playerY = groundY;
                velY = 0;
                isAirborne = false;
              }
            } else {
              playerY = THREE.MathUtils.damp(playerY, groundY, 24, delta);
              if (Math.abs(playerY - groundY) < 0.004) playerY = groundY;
            }

            rig.root.position.y = playerY;

            // Buttonless automatic vine latch when approaching the bottom or top of the vine
            if (vineZone && vineCooldown <= 0 && !isAirborne && inputLen > 0.14 && fishingPhase === 'idle') {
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

        const airHeight = isClimbing ? 0 : Math.max(0, playerY - groundY);

        const surface: SurfaceType = stage
          ? stage.getSurfaceType(rig.root.position.x, rig.root.position.z, playerY)
          : 'grass';
        if (surface !== lastSurface) {
          lastSurface = surface;
          onSurfaceChangeRef.current?.(surface);
        }

        if (isClimbing) {
          clearActiveAction();
        }

        rig.update(
          delta,
          elapsed,
          inputLen,
          lookYaw,
          airHeight,
          isAirborne,
          isClimbing,
          climbAnimPhase,
          activeSeatId !== null,
          isSneaking,
        );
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
        pet?.update(
          delta,
          elapsed,
          rig.root.position.x,
          playerY,
          rig.root.position.z,
          rig.root.rotation.y,
          isClimbing,
          activeGroundHeight,
          activeResolveCollision,
          petMenuOpenRef.current,
        );
        townNpcs?.update(
          delta,
          elapsed,
          rig.root.position.x,
          rig.root.position.z,
          !isClimbing && playerY >= 10.2 && playerY < 15.8,
          activeTownNpcIdRef.current ?? null,
        );
        bugManager?.update(
          delta,
          elapsed,
          rig.root.position.x,
          playerY,
          rig.root.position.z,
          isClimbing ? 0 : currentPlayerSpeed,
          camera.position.x,
          camera.position.z,
        );
        stage?.update(elapsed, delta, playerY);

        let valleyTargetPlotId: string | null = null;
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
          valleyStage.update(elapsed, delta);
        }

        // Timed blade/pickaxe contact impact -> node shake, chip burst, sound & 3D drop
        if (pendingImpact && stage) {
          pendingImpact.timer -= delta;
          if (pendingImpact.timer <= 0) {
            const { node, hitDirX, hitDirZ } = pendingImpact;
            pendingImpact = null;
            const len = Math.hypot(hitDirX, hitDirZ) || 1;
            const normX = hitDirX / len;
            const normZ = hitDirZ / len;

            stage.triggerHarvestHit(node.id, normX, normZ);
            if (node.kind === 'tree') {
              playWoodChopSound();
            } else {
              playRockMineSound();
            }

            spawnChipBurst(
              node.kind,
              node.x - normX * node.radius * 0.45,
              node.y + (node.kind === 'tree' ? 0.92 : 0.44),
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

                const dropItem: 'mat_wood' | 'mat_stone' =
                  node.kind === 'tree' ? 'mat_wood' : 'mat_stone';
                const sideSign = Math.random() > 0.5 ? 1 : -1;
                const landDist = node.radius + 0.65;
                const landX = node.x + (-normX * 0.55 - normZ * 0.65 * sideSign) * landDist;
                const landZ = node.z + (-normZ * 0.55 + normX * 0.65 * sideSign) * landDist;

                spawnGroundDrop(
                  dropItem,
                  node.x - normX * 0.25,
                  node.y + (node.kind === 'tree' ? 0.85 : 0.42),
                  node.z - normZ * 0.25,
                  landX,
                  landZ,
                  playerY,
                );
                onHarvestImpactRef.current?.(node, dropItem);
              } else {
                // Intermediate swing hit: tree/rock wobbles and chips fly without dropping item yet
                nodeCharges.set(node.id, charge);
              }
            } else {
              onHarvestImpactRef.current?.(node, null);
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

        // Timed dust puff + strict frontal Bug Net catch evaluation on slam impact (Sky Island & Valley plots)
        if (pendingNetDust) {
          pendingNetDust.timer -= delta;
          if (pendingNetDust.timer <= 0) {
            spawnWaterSplashes(pendingNetDust.x, pendingNetDust.y, pendingNetDust.z, 7, 0.85, true);
            pendingNetDust = null;
            const evalRes = bugManager
              ? bugManager.evaluateNetCatch(
                  rig.root.position.x,
                  playerY,
                  rig.root.position.z,
                  rig.root.rotation.y,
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
              const sScale = pendingFishRoll?.def.shadowScale ?? 1.0;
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
            const biteWindow = pendingFishRoll?.def.rarity === 'rare' ? 1.35 : 1.7;
            if (fishPhaseTimer >= biteWindow) {
              playReelSplashSound();
              onBugAlertRef.current?.('Chậm tay mất rồi! Cá đã vùng chạy mất!');
              cancelFishingSession(false);
            }
          } else if (fishingPhase === 'pulling') {
            const targetDur = pendingFishRoll?.def.pullDurationSec ?? 1.8;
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

            if (pullElapsed >= targetDur && pendingFishRoll) {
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

        // Lock OrbitControls while dragging a seed bag or harvest sickle across 3D farm plots
        controls.enabled = !(isFarmSweepActiveRef?.current);

        // Smooth camera tracking, auto-follow, climbing & caught-fish close-up framing!
        const charPos = rig.root.position;
        const preset = cameraPresetRef.current;
        const focusY = isClimbing ? charPos.y : groundY;

        if (fishingPhase === 'caught' || activeCaughtBug !== null) {
          const isHugeHug =
            fishingPhase === 'caught' && pendingFishRoll?.def.carryMode === 'hug';
          const camDist = isHugeHug ? 2.9 : 2.45;
          const camHeight = isHugeHug ? 1.24 : 1.15;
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
          if (preset === 'overview') {
            if (isValleyMap) {
              _targetLookAt.set(0.5, 0.8, -0.5);
              _targetCamPos.set(14.5, 16.5, 18.0);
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
            _targetCamPos.set(charPos.x, focusY + 4.35, charPos.z + 7.2);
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
        } else if (preset !== 'overview') {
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

        // Keep camera strictly above terrain and outside steep cliff walls
        if (valleyStage) {
          valleyStage.clampCameraPosition(camera.position, focusY);
        } else {
          stage!.clampCameraPosition(camera.position, playerY, focusY, isClimbing);
        }

        renderer.render(scene, camera);

        // Zero-GC 3D-to-2D projection for Hot Air Balloon ("Sang Thung lũng" / "Về Đảo Mây") when standing close
        const balloonDist =
          isValleyMap || playerY < 5.5
            ? Math.hypot(
                charPos.x - balloonAnchor.groundX,
                charPos.z - balloonAnchor.groundZ,
              )
            : 99;
        let isNearBalloon = balloonDist < 2.75;
        if (isNearBalloon) {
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

        // Valley interactive anchors (Kitchen, Farmer Tom, Dairy Cows, Chicken Coop) + targeted plot
        if (valleyStage) {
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
        if (jacob && !isClimbing && playerY < 5.5) {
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

        // Zero-GC 3D-to-2D projection for "Bảng nhiệm vụ" in Upper Town Square
        let isNearQuestBoard = false;
        if (questBoardAnchor && !isClimbing && playerY >= 10.2 && playerY < 15.8) {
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

        // Zero-GC 3D-to-2D projection for nearest Town Shopkeeper NPC
        let nearestTownNpc = null;
        if (townNpcs && !isClimbing && playerY >= 10.2 && playerY < 15.8) {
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

        // 3D-to-2D projection for exact-tap Pet radial fan menu
        if (petMenuOpenRef.current && pet && pet.root.visible && !isClimbing) {
          pet.getMenuAnchor(_petAnchor);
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

        // Proximity detection for Tree Chopping / Rock Mining
        let candidateHarvest: HarvestNodeInfo | null = null;
        const activeToolId = equippedToolIdRef.current;
        if (
          activeToolId &&
          !isClimbing &&
          activeSeatId === null &&
          !jacobOpenRef.current &&
          activeTownNpcIdRef.current === null
        ) {
          const wantKind: 'tree' | 'rock' | null =
            activeToolId === 'tool_axe_wood' || activeToolId === 'tool_axe_stone'
              ? 'tree'
              : activeToolId === 'tool_pick_wood' || activeToolId === 'tool_pick_stone'
                ? 'rock'
                : null;
          const activePlateau: 'lower' | 'upper' | null =
            playerY < 6.0
              ? 'lower'
              : playerY >= 9.5
                ? 'upper'
                : null;

          if (wantKind && activePlateau) {
            let bestSurfaceDist = 1.78;
            for (let i = 0; i < harvestNodes.length; i++) {
              const hn = harvestNodes[i];
              if (hn.kind !== wantKind || hn.plateau !== activePlateau) continue;
              const d = Math.hypot(charPos.x - hn.x, charPos.z - hn.z) - hn.radius;
              if (d < bestSurfaceDist) {
                bestSurfaceDist = d;
                candidateHarvest = hn;
              }
            }
          }
        }
        activeNearestHarvest = candidateHarvest;
        const nextHarvestId = candidateHarvest ? candidateHarvest.id : null;
        if (nextHarvestId !== lastNearbyHarvestId) {
          lastNearbyHarvestId = nextHarvestId;
          onNearbyHarvestRef.current?.(candidateHarvest);
        }

        // Proximity detection for Pickable Fruit Trees ("Hái táo" / "Hái quả mọng")
        let candidateFruit: FruitTreeInfo | null = null;
        if (
          !isClimbing &&
          !isAirborne &&
          activeSeatId === null &&
          fishingPhase === 'idle' &&
          !jacobOpenRef.current &&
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

        // Proximity detection for Open-Water Fishing Spot when holding Fishing Rod (Sky Island & Valley brook)
        let nextWaterSpot: WaterFishingSpot | null = null;
        if (
          activeToolId === 'tool_rod_wood' &&
          fishingPhase === 'idle' &&
          !isClimbing &&
          !isAirborne &&
          activeSeatId === null &&
          !jacobOpenRef.current &&
          activeTownNpcIdRef.current === null
        ) {
          nextWaterSpot = findWaterFishingSpot(
            charPos.x,
            playerY,
            charPos.z,
            rig.root.rotation.y,
            isValleyMap ? 'valley' : 'island',
          );
        }
        activeWaterSpot = nextWaterSpot;
        const canFishNow = nextWaterSpot !== null;
        if (canFishNow !== lastCanFish) {
          lastCanFish = canFishNow;
          onCanFishChangeRef.current?.(canFishNow);
        }

        // Hilltop picnic blanket (4 cushions) + Restaurant 2 tables (8 chairs) proximity & projection
        let nextZoneKey = '';
        if (stage && !isClimbing && playerY >= 15.8) {
          if (Math.hypot(charPos.x - picnicCenter.x, charPos.z - picnicCenter.z) < 2.25) {
            nextZoneKey = 'picnic';
          }
        } else if (stage && !isClimbing && playerY >= 10.2 && playerY < 15.8) {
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

        if (nextZoneKey !== lastSeatZoneKey) {
          lastSeatZoneKey = nextZoneKey;
          if (nextZoneKey === 'picnic') {
            activeZoneSeats = picnicSeats;
          } else if (nextZoneKey.startsWith('table-')) {
            const tblId = Number(nextZoneKey.slice(6));
            const tbl = diningTables.find((t) => t.id === tblId);
            activeZoneSeats = tbl
              ? diningSeats.filter((s) => tbl.seatIds.includes(s.id))
              : [];
          } else {
            activeZoneSeats = [];
          }
          onPicnicProximityRef.current?.(activeZoneSeats.length > 0, activeZoneSeats);
          if (activeZoneSeats.length === 0 && activeSeatId !== null) {
            activeSeatId = null;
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
            _seatProj.set(seat.x, seat.y + 0.45, seat.z).project(camera);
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

        controls?.dispose();
        rig?.dispose();
        jacob?.dispose();
        pet?.dispose();
        townNpcs?.dispose();
        bugManager?.dispose();
        stage?.dispose();
        valleyStage?.dispose();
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
        petRef.current = null;
        townNpcManagerRef.current = null;
        stageRef.current = null;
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
