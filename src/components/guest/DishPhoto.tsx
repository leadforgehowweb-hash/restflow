import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { MenuItem } from '../../types/restaurant';
import { DISH_IMAGE_FALLBACKS } from './types';

export function DishPhoto({
  dish,
  className = 'w-full h-36',
}: {
  dish: MenuItem;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = dish.imageUrl || DISH_IMAGE_FALLBACKS[dish.id];

  if (!src || imgFailed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#8B1E3F]/10 via-amber-50 to-gray-100 flex flex-col items-center justify-center text-[#8B1E3F] p-2`}
      >
        <UtensilsCrossed className="w-6 h-6 opacity-70" />
        <span className="text-[10px] font-semibold mt-1 text-center text-gray-700 line-clamp-1">
          {dish.name}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={dish.name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${className} object-cover`}
    />
  );
}
