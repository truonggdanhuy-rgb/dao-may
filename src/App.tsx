import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Hand, ScrollText, Sparkles, Store, X } from 'lucide-react';
import {
  ActionType,
  CameraPreset,
  CHARACTER_PRESETS,
  CharacterSpecies,
  OutfitConfig,
} from './types/character';
import { CharacterViewport } from './components/CharacterViewport';
import { PhoneHUD } from './components/PhoneHUD';
import { ShopNpcModal } from './components/ShopNpcModal';
import { TouchJoystick } from './components/TouchJoystick';
import type { PicnicSeatInfo } from './worlds/skyIslandStage';
import {
  PET_CATALOG,
  TownBuildingId,
  TownNpcSpec,
  TownPlayerState,
  loadTownPlayerState,
  saveTownPlayerState,
} from './types/townSystem';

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
  const [nearPortal, setNearPortal] = useState(false);
  const [nearJacob, setNearJacob] = useState(false);
  const [jacobOpen, setJacobOpen] = useState(false);
  const [jacobWaveSignal, setJacobWaveSignal] = useState(0);
  const [jacobMessage, setJacobMessage] = useState(
    'Chào bạn nhỏ! Chú là Jacob. Hôm nay đi dạo quanh đảo nhỏ thật thích phải không?',
  );
  const [nearQuestBoard, setNearQuestBoard] = useState(false);
  const [questBoardOpen, setQuestBoardOpen] = useState(false);
  const [nearPicnic, setNearPicnic] = useState(false);
  const [picnicSeats, setPicnicSeats] = useState<PicnicSeatInfo[]>([]);
  const [selectedPicnicSeat, setSelectedPicnicSeat] = useState<number | null>(
    null,
  );
  const [activePicnicSeat, setActivePicnicSeat] = useState<number | null>(null);
  const [picnicSeatSignal, setPicnicSeatSignal] = useState(0);
  const [energy, setEnergy] = useState(88);
  const [happiness, setHappiness] = useState(92);
  const [townState, setTownState] = useState<TownPlayerState>(() =>
    loadTownPlayerState(),
  );
  const [nearestTownNpc, setNearestTownNpc] = useState<TownNpcSpec | null>(null);
  const [activeTownNpcId, setActiveTownNpcId] = useState<TownBuildingId | null>(null);
  const [townNpcWaveSignal, setTownNpcWaveSignal] = useState<{
    id: TownBuildingId;
    seq: number;
  } | null>(null);

  const arrivalDateLabel = useMemo(() => getOrInitArrivalDate(), []);
  const moveInputRef = useRef({ x: 0, y: 0 });
  const portalLabelRef = useRef<HTMLDivElement | null>(null);
  const jacobLabelRef = useRef<HTMLDivElement | null>(null);
  const questBoardLabelRef = useRef<HTMLDivElement | null>(null);
  const townNpcLabelRef = useRef<HTMLDivElement | null>(null);
  const seatButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    saveTownPlayerState(townState);
  }, [townState]);

  const hasHatchingEgg = townState.incubatorSlots.some((s) => s.progress < 100);
  useEffect(() => {
    if (!hasHatchingEgg) return;
    const timer = window.setInterval(() => {
      setTownState((prev) => ({
        ...prev,
        incubatorSlots: prev.incubatorSlots.map((slot) =>
          slot.progress < 100
            ? { ...slot, progress: Math.min(100, slot.progress + 2.5) }
            : slot,
        ),
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasHatchingEgg]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setPhoneOpen((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setJumpSignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentOutfit = outfitsBySpecies[species];
  const activePetLabel = useMemo(() => {
    if (!townState.activePetId) return null;
    const found = PET_CATALOG.find((p) => p.id === townState.activePetId);
    return found ? `${found.name} (${found.speciesLabel})` : null;
  }, [townState.activePetId]);

  const handleChangeOutfit = (nextOutfit: OutfitConfig) => {
    setOutfitsBySpecies((prev) => ({
      ...prev,
      [species]: nextOutfit,
    }));
    setHappiness((h) => Math.min(100, h + 1));
  };

  const handleSelectAction = (nextAction: ActionType) => {
    setAction(nextAction);
    if (nextAction === 'wave' || nextAction === 'cheer') {
      setHappiness((h) => Math.min(100, h + 2));
    } else if (nextAction === 'sit') {
      setEnergy((en) => Math.min(100, en + 2));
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

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#CBEBFB]">
      {/* Full-Viewport 3D Sky Island Stage */}
      <CharacterViewport
        species={species}
        outfit={currentOutfit}
        action={action}
        cameraPreset={cameraPreset}
        moveInputRef={moveInputRef}
        resetPoseSignal={resetPoseSignal}
        jumpSignal={jumpSignal}
        portalLabelRef={portalLabelRef}
        jacobLabelRef={jacobLabelRef}
        questBoardLabelRef={questBoardLabelRef}
        townNpcLabelRef={townNpcLabelRef}
        seatButtonRefs={seatButtonRefs}
        selectedPicnicSeat={selectedPicnicSeat}
        picnicSeatSignal={picnicSeatSignal}
        jacobOpen={jacobOpen}
        jacobWaveSignal={jacobWaveSignal}
        activeTownNpcId={activeTownNpcId}
        townNpcWaveSignal={townNpcWaveSignal}
        onActionCancel={() => setAction('idle')}
        onPortalProximityChange={setNearPortal}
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
        onQuestBoardProximityChange={(near) => {
          setNearQuestBoard(near);
          if (!near) setQuestBoardOpen(false);
        }}
        onInteractQuestBoard={() => {
          setQuestBoardOpen(true);
        }}
        onNearestTownNpcChange={(spec) => {
          setNearestTownNpc(spec);
          if (!spec) setActiveTownNpcId(null);
        }}
        onInteractTownNpc={(id) => {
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
      />

      {/* Floating 3D-projected Spatial Portal Label (visible only when near) */}
      <div
        ref={portalLabelRef}
        style={{
          opacity: nearPortal ? 1 : 0,
          pointerEvents: 'none',
        }}
        className="fixed left-0 top-0 z-10 transition-opacity duration-200"
      >
        <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#7DD3FC] bg-[#FFFDF7] px-3 py-1.5 shadow-md">
          <Sparkles className="h-3.5 w-3.5 text-[#0284C7]" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap text-[#1E293B]">
            Cổng không gian
          </span>
        </div>
      </div>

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

      {/* Top-Right Compact Smartphone Icon & Phone Overlay */}
      <PhoneHUD
        open={phoneOpen}
        onToggleOpen={() => {
          setActiveTownNpcId(null);
          setPhoneOpen((prev) => !prev);
        }}
        species={species}
        onSelectSpecies={setSpecies}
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
        onResetPosition={() => setResetPoseSignal((n) => n + 1)}
        arrivalDateLabel={arrivalDateLabel}
        energy={energy}
        happiness={happiness}
        xuMay={townState.xuMay}
        activePetLabel={activePetLabel}
      />

      {/* Mobile / Touch Virtual Joystick (bottom-left corner) */}
      <div className="fixed bottom-5 left-4 z-10 sm:left-6">
        <TouchJoystick moveInputRef={moveInputRef} visible={true} />
      </div>

      {/* 4 Floating Per-Cushion Picnic Seat Buttons (shown only when standing very close & not seated) */}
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
                setHappiness((h) => Math.min(100, h + 1));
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
      {jacobOpen && nearJacob && !phoneOpen && (
        <section
          aria-label="Trò chuyện với Jacob"
          className="fixed bottom-24 left-1/2 z-20 w-[min(330px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border-2 border-[#C89B6E] bg-[#FFFDF7] p-3 shadow-lg sm:bottom-6"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#7C4B2C] text-[11px] font-extrabold text-[#FFF6EB]">
                J
              </span>
              <div>
                <h2 className="font-display text-xs font-extrabold leading-tight text-[#2D2620]">
                  Jacob
                </h2>
                <p className="text-[10px] font-semibold text-[#7A6350]">
                  Gấu nâu tuần đảo
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setJacobOpen(false)}
              aria-label="Đóng hội thoại Jacob"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] hover:bg-[#EAE0CE] active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mb-2.5 rounded-xl bg-[#F7EFE2] px-2.5 py-2 text-xs font-medium leading-relaxed text-[#3B3128]">
            {jacobMessage}
          </p>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setJacobWaveSignal((n) => n + 1);
                setHappiness((h) => Math.min(100, h + 2));
                setJacobMessage(
                  'Haha, chào bạn nhé! Chúc bạn có một ngày thật vui trên Đảo Mây!',
                );
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#469B6C] bg-[#469B6C] px-2.5 py-1.5 text-xs font-bold text-white active:scale-95"
            >
              <Hand className="h-3.5 w-3.5" />
              <span>Chào hỏi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setJacobMessage(
                  'Hiện chú chưa có nhiệm vụ nào mới. Sau này chú sẽ nhờ bạn giúp một tay nhé!',
                );
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D9CCB8] bg-[#FAF4E8] px-2.5 py-1.5 text-xs font-bold text-[#4B3F35] hover:bg-[#F2E7D4] active:scale-95"
            >
              <ScrollText className="h-3.5 w-3.5 text-[#D97A38]" />
              <span>Nhiệm vụ</span>
            </button>
          </div>
        </section>
      )}

      {/* Town Square Quest Board Notice Card */}
      {questBoardOpen && nearQuestBoard && !phoneOpen && (
        <section
          aria-label="Bảng nhiệm vụ thị trấn"
          className="fixed bottom-24 left-1/2 z-20 w-[min(340px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border-2 border-[#D99B4E] bg-[#FFFDF7] p-3.5 shadow-lg sm:bottom-6"
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E39A42] text-white">
                <ScrollText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-xs font-extrabold leading-tight text-[#2D2620]">
                  Bảng Nhiệm Vụ Thị Trấn
                </h2>
                <p className="text-[10px] font-semibold text-[#7A6350]">
                  Quảng trường Đảo Mây
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuestBoardOpen(false)}
              aria-label="Đóng bảng nhiệm vụ"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5EDE0] text-[#5A4E43] hover:bg-[#EAE0CE] active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 rounded-xl bg-[#F7EFE2] p-2.5 text-xs text-[#3B3128]">
            <p className="font-bold text-[#8A4F22]">
              {townState.townName} đã mở cửa 9 gian hàng!
            </p>
            <p className="leading-relaxed">
              Hãy ghé từng cửa hàng quanh quảng trường để trò chuyện với NPC, nhận
              Xu Mây hàng ngày ở Tòa Thị Chính, mua bản vẽ, rèn công cụ, ăn uống,
              sắm phụ kiện, nhận nuôi thú cưng và ấp trứng sinh vật!
            </p>
          </div>
        </section>
      )}

      {/* 9-Shop Interactive NPC Modal */}
      {activeTownNpcId && !phoneOpen && (
        <ShopNpcModal
          buildingId={activeTownNpcId}
          townState={townState}
          outfit={currentOutfit}
          onUpdateTownState={(updater) => setTownState((prev) => updater(prev))}
          onChangeOutfit={handleChangeOutfit}
          onAdjustStats={handleAdjustStats}
          onWaveNpc={(id) =>
            setTownNpcWaveSignal((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }))
          }
          onClose={() => setActiveTownNpcId(null)}
        />
      )}

      {/* Mobile / Touch Jump Button (bottom-right corner) */}
      <div className="fixed bottom-5 right-4 z-10 sm:right-6">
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
      </div>
    </main>
  );
}
