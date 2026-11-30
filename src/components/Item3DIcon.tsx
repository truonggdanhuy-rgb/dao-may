import React, { useMemo } from 'react';
import { Package } from 'lucide-react';
import { getItemThumbnailUrl } from '../utils/item3dPreview';

interface Item3DIconProps {
  itemId: string;
  alt?: string;
  className?: string;
}

export const Item3DIcon: React.FC<Item3DIconProps> = ({
  itemId,
  alt = '',
  className = 'h-12 w-12',
}) => {
  const src = useMemo(() => getItemThumbnailUrl(itemId), [itemId]);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-[#EFE4D2] text-[#7A6350] ${className}`}
      >
        <Package className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={`pointer-events-none select-none object-contain drop-shadow-sm ${className}`}
    />
  );
};
