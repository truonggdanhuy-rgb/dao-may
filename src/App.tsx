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
  const seatButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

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
        seatButtonRefs={seatButtonRefs}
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
