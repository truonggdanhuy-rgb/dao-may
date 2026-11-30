import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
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
  const [energy, setEnergy] = useState(88);
  const [happiness, setHappiness] = useState(92);

  const arrivalDateLabel = useMemo(() => getOrInitArrivalDate(), []);
  const moveInputRef = useRef({ x: 0, y: 0 });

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
      />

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
