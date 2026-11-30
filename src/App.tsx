import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import {
  ActionType,
  CameraPreset,
  CHARACTER_PRESETS,
  CharacterSpecies,
  OutfitConfig,
} from './types/character';
import { CharacterViewport } from './components/CharacterViewport';
import { PhoneHUD } from './components/PhoneHUD';
import { TouchJoystick } from './components/TouchJoystick';
import type { PicnicSeatInfo } from './worlds/skyIslandStage';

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

export default function App() {
  const [species, setSpecies] = useState<CharacterSpecies>('dog');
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
  const [nearPicnic, setNearPicnic] = useState(false);
  const [picnicSeats, setPicnicSeats] = useState<PicnicSeatInfo[]>([]);
  const [selectedPicnicSeat, setSelectedPicnicSeat] = useState<number | null>(
    null,
  );
  const [activePicnicSeat, setActivePicnicSeat] = useState<number | null>(null);
  const [picnicSeatSignal, setPicnicSeatSignal] = useState(0);
  const [energy, setEnergy] = useState(88);
  const [happiness, setHappiness] = useState(92);

  const arrivalDateLabel = useMemo(() => getOrInitArrivalDate(), []);
  const moveInputRef = useRef({ x: 0, y: 0 });
  const portalLabelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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

  const handleChangeOutfit = (nextOutfit: OutfitConfig) => {
    setOutfitsBySpecies((prev) => ({
      ...prev,
      [species]: nextOutfit,
    }));
    setHappiness((h) => Math.min(100, h + 1));
  };

  const handleSelectAction = (nextAction: ActionType) => {
    setAction(nextAction);
    if (nextAction === 'wave') {
      setHappiness((h) => Math.min(100, h + 2));
    } else if (nextAction === 'sit') {
      setEnergy((en) => Math.min(100, en + 2));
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
        selectedPicnicSeat={selectedPicnicSeat}
        picnicSeatSignal={picnicSeatSignal}
        onPortalProximityChange={setNearPortal}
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

      {/* Top-Right Compact Smartphone Icon & Phone Overlay */}
      <PhoneHUD
        open={phoneOpen}
        onToggleOpen={() => setPhoneOpen((prev) => !prev)}
        species={species}
        onSelectSpecies={setSpecies}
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
      />

      {/* Mobile / Touch Virtual Joystick (bottom-left corner) */}
      <div className="fixed bottom-5 left-4 z-10 sm:left-6">
        <TouchJoystick moveInputRef={moveInputRef} visible={true} />
      </div>

      {/* 4-Seat Picnic Blanket Bar (visible only when near the hilltop picnic mat) */}
      {nearPicnic && !phoneOpen && picnicSeats.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-10 -translate-x-1/2">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#D9CCB8] bg-[#FFFDF7] p-1.5 shadow-md sm:flex sm:items-center sm:px-2.5">
            {picnicSeats.map((seat) => {
              const isSeatedHere = activePicnicSeat === seat.id;
              return (
                <button
                  key={seat.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedPicnicSeat(seat.id);
                    setPicnicSeatSignal((n) => n + 1);
                    if (!isSeatedHere) {
                      setHappiness((h) => Math.min(100, h + 1));
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-transform active:scale-95 ${
                    isSeatedHere
                      ? 'border-[#E07A42] bg-[#FCEAD8] text-[#7A3818]'
                      : 'border-[#E5DAC8] bg-[#FAF4E8] text-[#4B3F35] hover:bg-[#F3E9D7]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#4B3F35]/20"
                    style={{ backgroundColor: seat.color }}
                  />
                  <span className="whitespace-nowrap">{seat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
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
