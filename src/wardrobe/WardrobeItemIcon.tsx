import React from 'react';
import {
  BottomOption,
  CharacterSpecies,
  HatOption,
  MountOption,
  PropOption,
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
  }
};
