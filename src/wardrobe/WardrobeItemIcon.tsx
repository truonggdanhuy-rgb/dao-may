import React from 'react';
import {
  BottomOption,
  CharacterSpecies,
  HatOption,
  MountOption,
  PropOption,
  SetOption,
  ShoesOption,
  TopOption,
} from '../types/character';

export const SpeciesMiniAvatar: React.FC<{
  species: CharacterSpecies;
  furColor: string;
  secondaryColor: string;
}> = ({ species, furColor, secondaryColor }) => {
  if (species === 'dog') {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0">
        {/* Floppy ears */}
        <ellipse cx="7.5" cy="19" rx="3.5" ry="6.5" fill={furColor} transform="rotate(14 7.5 19)" />
        <ellipse cx="28.5" cy="19" rx="3.5" ry="6.5" fill={furColor} transform="rotate(-14 28.5 19)" />
        {/* Head */}
        <circle cx="18" cy="17.5" r="10.5" fill={furColor} />
        {/* Muzzle */}
        <ellipse cx="18" cy="21.5" rx="5.5" ry="3.8" fill={secondaryColor} />
        <ellipse cx="18" cy="19.6" rx="2.1" ry="1.4" fill="#241814" />
        {/* Eyes */}
        <circle cx="13.8" cy="15.5" r="1.9" fill="#241814" />
        <circle cx="22.2" cy="15.5" r="1.9" fill="#241814" />
        <circle cx="13.3" cy="14.9" r="0.65" fill="#FFFFFF" />
        <circle cx="21.7" cy="14.9" r="0.65" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0">
      {/* Tall bunny ears */}
      <ellipse cx="13.5" cy="9.5" rx="2.8" ry="7.2" fill={furColor} stroke="#E4D7C5" strokeWidth="0.6" />
      <ellipse cx="13.5" cy="9.8" rx="1.3" ry="4.5" fill={secondaryColor} />
      <ellipse cx="22.5" cy="9.5" rx="2.8" ry="7.2" fill={furColor} stroke="#E4D7C5" strokeWidth="0.6" />
      <ellipse cx="22.5" cy="9.8" rx="1.3" ry="4.5" fill={secondaryColor} />
      {/* Head */}
      <circle cx="18" cy="21" r="9.6" fill={furColor} stroke="#E4D7C5" strokeWidth="0.7" />
      {/* Nose & Eyes */}
      <ellipse cx="18" cy="22.4" rx="1.7" ry="1.1" fill="#EE8CA2" />
      <circle cx="14" cy="19.8" r="1.8" fill="#241814" />
      <circle cx="22" cy="19.8" r="1.8" fill="#241814" />
      <circle cx="13.5" cy="19.2" r="0.6" fill="#FFFFFF" />
      <circle cx="21.5" cy="19.2" r="0.6" fill="#FFFFFF" />
    </svg>
  );
};

export const TopItemIcon: React.FC<{ id: TopOption; color: string }> = ({
  id,
  color,
}) => {
  switch (id) {
    case 'explorer-vest':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M7 6L11 5L14 9L17 5L21 6L23 11L20 12V23H8V12L5 11L7 6Z" fill="#FAF4E8" stroke="#C9BCA8" strokeWidth="1" />
          <path d="M9 6L12 5.5L14 10L16 5.5L19 6L19.5 23H8.5L9 6Z" fill={color} />
          <path d="M14 10V23" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.65" />
        </svg>
      );
    case 'cozy-sweater':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M8 6H20L24 12L21 14L19 10V23H9V10L7 14L4 12L8 6Z" fill={color} />
          <ellipse cx="14" cy="6.5" rx="3.4" ry="1.6" fill="#FAF4E8" />
          <circle cx="14" cy="12" r="1" fill="#FAF4E8" />
          <circle cx="14" cy="16" r="1" fill="#FAF4E8" />
        </svg>
      );
    case 'garden-overalls':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M8 7H20L23 12L20 14L19 11V23H9V11L8 14L5 12L8 7Z" fill="#FAF4E8" stroke="#D5C8B5" strokeWidth="0.8" />
          <path d="M10 6H12V11H16V6H18V12H19V23H9V12H10V6Z" fill={color} />
          <circle cx="11" cy="12.5" r="1" fill="#E3B34C" />
          <circle cx="17" cy="12.5" r="1" fill="#E3B34C" />
        </svg>
      );
    case 'forest-hoodie':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M8 8H20L24 13L21 15L19 11V23H9V11L7 15L4 13L8 8Z" fill={color} />
          <path d="M10 8C10 4.8 18 4.8 18 8Z" fill={color} stroke="#2D2620" strokeOpacity="0.18" strokeWidth="0.8" />
          <rect x="11" y="16" width="6" height="4" rx="1.2" fill="#000000" fillOpacity="0.14" />
        </svg>
      );
  }
};

export const BottomItemIcon: React.FC<{ id: BottomOption; color: string }> = ({
  id,
  color,
}) => {
  switch (id) {
    case 'adventure-shorts':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M7 7H21L22 18H16L14 13L12 18H6L7 7Z" fill={color} />
        </svg>
      );
    case 'pleated-skirt':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M9 7H19L23 20H5L9 7Z" fill={color} />
          <path d="M12 8L10.5 20M16 8L17.5 20" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1" />
        </svg>
      );
    case 'comfy-pants':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M8 6H20L21 23H16L14 13L12 23H7L8 6Z" fill={color} />
        </svg>
      );
  }
};

export const HatItemIcon: React.FC<{ id: HatOption }> = ({ id }) => {
  switch (id) {
    case 'none':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <circle cx="14" cy="14" r="7" fill="none" stroke="#B6A895" strokeWidth="1.8" />
          <path d="M9 19L19 9" stroke="#B6A895" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'pot-hat':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M7 18L9 9H19L21 18H7Z" fill="#B66248" />
          <rect x="6" y="17.5" width="16" height="3" rx="1.5" fill="#E2B45C" />
          <path d="M10 9L8 6L12 8Z M18 9L20 6L16 8Z" fill="#B66248" />
        </svg>
      );
    case 'straw-hat':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <ellipse cx="14" cy="18.5" rx="11" ry="3.2" fill="#E9C87B" />
          <path d="M9 17L10 9H18L19 17Z" fill="#E9C87B" />
          <rect x="9.3" y="14.5" width="9.4" height="2" fill="#D95D5D" />
        </svg>
      );
    case 'beret':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <ellipse cx="14" cy="15.5" rx="9" ry="4.5" fill="#E47B6B" transform="rotate(-10 14 15.5)" />
          <path d="M14 11V8" stroke="#5A3825" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const PropItemIcon: React.FC<{ id: PropOption }> = ({ id }) => {
  switch (id) {
    case 'none':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <circle cx="14" cy="14" r="7" fill="none" stroke="#B6A895" strokeWidth="1.8" />
          <path d="M9 19L19 9" stroke="#B6A895" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'wooden-stick':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M8 22L18 9M18 9L17 5M18 9L22 8" stroke="#8B5E3B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'leaf-umbrella':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M5 14C5 8.5 23 8.5 23 14Z" fill="#4B9E5C" />
          <path d="M14 14V21.5C14 23 12 23 11.5 22" fill="none" stroke="#8B5E3B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'explorer-pack':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <rect x="8" y="8" width="12" height="14" rx="3.5" fill="#C77447" />
          <path d="M8 11C8 9 20 9 20 11V14H8V11Z" fill="#B26137" />
          <rect x="11" y="13" width="1.5" height="3" rx="0.5" fill="#DFB256" />
          <rect x="15.5" y="13" width="1.5" height="3" rx="0.5" fill="#DFB256" />
          <rect x="9" y="5.5" width="10" height="3" rx="1.5" fill="#D5B98E" />
        </svg>
      );
    case 'pastel-parasol':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M4.5 14C4.5 8 23.5 8 23.5 14Z" fill="#F472B6" />
          <path d="M10.5 14C10.5 8.5 17.5 8.5 17.5 14Z" fill="#FFF7FB" />
          <path d="M14 14V21.5C14 23 12 23 11.5 22" fill="none" stroke="#8B5E3B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'star-lantern':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <path d="M7 10H14V13" fill="none" stroke="#6C4A33" strokeWidth="2" strokeLinecap="round" />
          <rect x="10.5" y="13" width="7" height="8" rx="1.8" fill="#FDE047" stroke="#6C4A33" strokeWidth="1.2" />
          <path d="M10 13H18L14 10.5Z" fill="#525864" />
        </svg>
      );
  }
};

export const MountItemIcon: React.FC<{ id: MountOption }> = ({ id }) => {
  switch (id) {
    case 'none':
      return (
        <svg viewBox="0 0 28 28" className="h-6 w-6">
          <circle cx="14" cy="14" r="7" fill="none" stroke="#B6A895" strokeWidth="1.8" />
          <path d="M9 19L19 9" stroke="#B6A895" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'roller-skates':
      return (
        <svg viewBox="0 0 28 28" className="h-7 w-7">
          {/* Crisp white sole & strap plate */}
          <rect x="6" y="10.5" width="14.5" height="3.2" rx="1.4" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.2" />
          <path d="M8.5 10.5V7.5H13.5V10.5" fill="#F4F4F5" stroke="#18181B" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Black chassis frame */}
          <rect x="7" y="13.7" width="12.5" height="2.4" rx="0.9" fill="#18181B" />
          {/* Black rubber front toe-stop */}
          <circle cx="21.2" cy="16.5" r="1.7" fill="#18181B" />
          {/* Rear & Front black-and-white quad wheels */}
          <circle cx="9.6" cy="19.2" r="3.4" fill="#18181B" />
          <circle cx="9.6" cy="19.2" r="1.5" fill="#FFFFFF" />
          <circle cx="17.2" cy="19.2" r="3.4" fill="#18181B" />
          <circle cx="17.2" cy="19.2" r="1.5" fill="#FFFFFF" />
        </svg>
      );
    case 'dragon-poke':
      return (
        <svg viewBox="0 0 28 28" className="h-7 w-7">
          {/* Turquoise dragon wings */}
          <path d="M5 13C3 8 8 6 12 10L11 16Z" fill="#0D9488" stroke="#F97316" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M23 13C25 8 20 6 16 10L17 16Z" fill="#0D9488" stroke="#F97316" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Dragon body & belly */}
          <ellipse cx="14" cy="17.5" rx="5.2" ry="5.5" fill="#F97316" />
          <ellipse cx="14" cy="18.2" rx="3.1" ry="3.8" fill="#FDE68A" />
          {/* Head & horns */}
          <path d="M10.5 7.5L8.8 4.2L12.2 6.8Z" fill="#EA580C" />
          <path d="M17.5 7.5L19.2 4.2L15.8 6.8Z" fill="#EA580C" />
          <circle cx="14" cy="9.5" r="4.2" fill="#FB923C" />
          <circle cx="12.3" cy="9.2" r="0.9" fill="#0F766E" />
          <circle cx="15.7" cy="9.2" r="0.9" fill="#0F766E" />
          {/* Tail flame */}
          <path d="M19 20.5C22.5 21 23.5 18 22 16C24.5 16.5 25 19.5 23 22C21 23 19.5 22 19 20.5Z" fill="#FACC15" stroke="#EF4444" strokeWidth="0.7" />
        </svg>
      );
  }
};

export const SetItemIcon: React.FC<{ id: SetOption }> = ({ id }) => {
  if (id === 'office-female') {
    return (
      <svg viewBox="0 0 28 28" className="h-7 w-7">
        {/* Crisp white shirt + sleeves */}
        <path
          d="M8.5 5H19.5L23.5 11L20.5 12.5L19 9.5V15H9V9.5L7.5 12.5L4.5 11L8.5 5Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Collar & rose ribbon bow */}
        <path d="M11 5L14 8L17 5" fill="none" stroke="#94A3B8" strokeWidth="0.9" />
        <path d="M14 8.5L11 7.2V10.4L14 8.8L17 10.4V7.2Z" fill="#E11D48" />
        <circle cx="14" cy="8.7" r="1.1" fill="#BE123C" />
        {/* Dark tailored office skirt */}
        <path d="M9 15H19L22.5 24H5.5L9 15Z" fill="#1E293B" />
        <rect x="8.8" y="14.5" width="10.4" height="1.8" rx="0.6" fill="#0F172A" />
        <rect x="13" y="14.7" width="2" height="1.4" rx="0.4" fill="#F59E0B" />
      </svg>
    );
  }
  if (id === 'office-male') {
    return (
      <svg viewBox="0 0 28 28" className="h-7 w-7">
        {/* Crisp white dress shirt + sleeves */}
        <path
          d="M8.5 5H19.5L23.5 11L20.5 12.5L19 9.5V14.5H9V9.5L7.5 12.5L4.5 11L8.5 5Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Collar & black necktie */}
        <path d="M11.5 5L14 8L16.5 5" fill="none" stroke="#94A3B8" strokeWidth="0.9" />
        <path d="M13.2 7.2H14.8L15.3 13.2L14 14.4L12.7 13.2Z" fill="#18181B" />
        {/* Long black dress pants */}
        <path d="M9 14.5H19L20.2 25H15.4L14 17.5L12.6 25H7.8L9 14.5Z" fill="#18181B" />
        <rect x="8.8" y="14.2" width="10.4" height="1.6" rx="0.5" fill="#09090B" />
        <rect x="13.2" y="14.4" width="1.6" height="1.2" rx="0.3" fill="#CBD5E1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="h-6 w-6">
      <path d="M14 6.5C14 5.2 15.8 4.8 16.3 5.8C16.7 6.5 15.5 7.4 14 8.2L5.5 13.5H22.5L14 8.2" fill="none" stroke="#9A8873" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="9.5" y="15.5" width="9" height="6.5" rx="1.4" fill="#EFE4D2" stroke="#9A8873" strokeWidth="1.1" />
    </svg>
  );
};

export const ShoesItemIcon: React.FC<{ id: ShoesOption }> = ({ id }) => {
  if (id === 'office-female') {
    return (
      <svg viewBox="0 0 28 28" className="h-7 w-7">
        {/* Crisp white ankle sock cuff */}
        <rect x="9.5" y="7" width="6.5" height="6.5" rx="1.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
        {/* Smooth rounded Mary-Jane office shoe */}
        <path
          d="M8.4 13.5C8.4 15.8 11.2 17.2 14 17C16.6 16.8 19.6 15.6 21.8 17C23.5 18.1 23.5 21 20.8 21.4H10.2C8.2 21.4 7.6 19.8 7.6 17.8V13.5Z"
          fill="#1F1A1C"
        />
        {/* Instep strap & gold buckle */}
        <path d="M12.5 14L15.6 18.2" stroke="#1F1A1C" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="15.4" cy="17.8" r="1.1" fill="#F59E0B" />
      </svg>
    );
  }
  if (id === 'office-male') {
    return (
      <svg viewBox="0 0 28 28" className="h-7 w-7">
        {/* Crisp white dress sock cuff */}
        <rect x="9" y="7.2" width="6.8" height="6.2" rx="1.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
        {/* Smooth rounded black Oxford shoe */}
        <path
          d="M7.8 13.5H15C16.5 15.8 20.5 16.2 22.8 17.5C24.2 18.3 24 21 21.4 21.4H10.4C8.2 21.4 7.6 19.8 7.6 17.6Z"
          fill="#18181B"
        />
        <path d="M15.8 16.1L18.2 17" stroke="#71717A" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="h-6 w-6">
      <ellipse cx="14.5" cy="18.2" rx="7.2" ry="4.4" fill="#A67C52" stroke="#7C5836" strokeWidth="1.1" />
      <path d="M11 14.5V12.5H16V14.5" fill="#EBD3B8" stroke="#7C5836" strokeWidth="1" />
    </svg>
  );
};

export const PetCatalogIcon: React.FC<{
  petId: string;
  color: string;
  className?: string;
}> = ({ petId, color, className = 'h-9 w-9' }) => {
  if (petId === 'pet_banana_monkey') {
    return (
      <svg viewBox="0 0 36 36" className={className}>
        {/* Ears */}
        <circle cx="7.5" cy="17.5" r="4.5" fill="#9A5B32" />
        <circle cx="7.5" cy="17.5" r="2.6" fill="#F4BE91" />
        <circle cx="28.5" cy="17.5" r="4.5" fill="#9A5B32" />
        <circle cx="28.5" cy="17.5" r="2.6" fill="#F4BE91" />
        {/* Head + top hair tuft */}
        <path d="M16 7.5L18 4L20.5 7.5Z" fill="#7C4523" />
        <circle cx="18" cy="17.5" r="9.8" fill="#9A5B32" />
        {/* Peach face mask & muzzle */}
        <circle cx="14.5" cy="15.8" r="4.2" fill="#FAD8B4" />
        <circle cx="21.5" cy="15.8" r="4.2" fill="#FAD8B4" />
        <ellipse cx="18" cy="21" rx="6.8" ry="4.8" fill="#FAD8B4" />
        {/* Eyes, cheeks & smile */}
        <circle cx="14.4" cy="16.2" r="1.45" fill="#1F1613" />
        <circle cx="21.6" cy="16.2" r="1.45" fill="#1F1613" />
        <circle cx="13.9" cy="15.6" r="0.5" fill="#FFFFFF" />
        <circle cx="21.1" cy="15.6" r="0.5" fill="#FFFFFF" />
        <ellipse cx="11.8" cy="19.5" rx="1.6" ry="0.9" fill="#F9A8D4" />
        <ellipse cx="24.2" cy="19.5" rx="1.6" ry="0.9" fill="#F9A8D4" />
        <circle cx="16.8" cy="19.8" r="0.7" fill="#5B3420" />
        <circle cx="19.2" cy="19.8" r="0.7" fill="#5B3420" />
        <path d="M15.4 22.2Q18 24.4 20.6 22.2" fill="none" stroke="#5B3420" strokeWidth="1.2" strokeLinecap="round" />
        {/* Peeled banana accent */}
        <path d="M24 30.5C29 29 31.8 23.8 29.8 18.8C28.6 22.6 26.2 26.2 22.2 28.2Z" fill="#FACC15" stroke="#B45309" strokeWidth="0.9" strokeLinejoin="round" />
        <circle cx="29.9" cy="18.6" r="1.1" fill="#FEF9C3" />
      </svg>
    );
  }

  if (petId === 'pet_duck_family') {
    return (
      <svg viewBox="0 0 36 36" className={className}>
        {/* Ground shadow ribbon */}
        <ellipse cx="18" cy="29.5" rx="13.5" ry="2.2" fill="#E6DAC6" />
        {/* Two cute trailing yellow ducklings in a row */}
        <g>
          <ellipse cx="9.2" cy="25.2" rx="3.4" ry="2.6" fill="#FDE047" stroke="#EAB308" strokeWidth="0.6" />
          <circle cx="10.8" cy="21.4" r="2.5" fill="#FDE047" stroke="#EAB308" strokeWidth="0.6" />
          <path d="M13 21.4L15 21.9L13 22.5Z" fill="#FB923C" />
          <circle cx="11.5" cy="20.8" r="0.55" fill="#1F1613" />
        </g>
        <g>
          <ellipse cx="15.8" cy="25.4" rx="3.7" ry="2.8" fill="#FDE047" stroke="#EAB308" strokeWidth="0.6" />
          <circle cx="17.6" cy="21.2" r="2.7" fill="#FDE047" stroke="#EAB308" strokeWidth="0.6" />
          <path d="M20 21.2L22.1 21.7L20 22.4Z" fill="#FB923C" />
          <circle cx="18.4" cy="20.6" r="0.6" fill="#1F1613" />
        </g>
        {/* Momma white duck leading the line */}
        <g>
          <ellipse cx="24.2" cy="23.2" rx="6.2" ry="4.5" fill="#FFFDF5" stroke="#D5C8B5" strokeWidth="0.9" />
          <path d="M17.5 22.5L19.8 20L21 23Z" fill="#FFFDF5" stroke="#D5C8B5" strokeWidth="0.8" strokeLinejoin="round" />
          <circle cx="27.2" cy="15.6" r="4.2" fill="#FFFDF5" stroke="#D5C8B5" strokeWidth="0.9" />
          <path d="M30.8 15.2L34.5 16L30.8 17.2Z" fill="#FB923C" stroke="#EA580C" strokeWidth="0.5" strokeLinejoin="round" />
          <circle cx="28.3" cy="14.7" r="0.9" fill="#1F1613" />
          <ellipse cx="26.5" cy="16.7" rx="1.1" ry="0.65" fill="#FBB6CE" />
          <path d="M22.2 27.2L21.5 29M25.4 27.2L26 29" stroke="#F97316" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className={className}>
      <circle cx="9.5" cy="11" r="6" fill={color} stroke="#D5C8B5" strokeWidth="1" />
      <circle cx="26.5" cy="11" r="6" fill={color} stroke="#D5C8B5" strokeWidth="1" />
      <circle cx="9.8" cy="11.2" r="3.4" fill="#F9B4CA" />
      <circle cx="26.2" cy="11.2" r="3.4" fill="#F9B4CA" />
      <ellipse cx="18" cy="21" rx="9.2" ry="7.8" fill={color} stroke="#D5C8B5" strokeWidth="1" />
      <circle cx="14.5" cy="19.5" r="1.4" fill="#1F1613" />
      <circle cx="21.5" cy="19.5" r="1.4" fill="#1F1613" />
      <ellipse cx="18" cy="22.8" rx="1.8" ry="1.3" fill="#F4729B" />
    </svg>
  );
};

