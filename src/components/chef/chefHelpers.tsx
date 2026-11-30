import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { DISH_IMAGE_FALLBACKS } from '../../utils/urduGuestCopy';

export function parseScannedCardCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('chefId=') || trimmed.includes('staffId=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://x.local/${trimmed}`);
      return (
        url.searchParams.get('chefId') ||
        url.searchParams.get('staffId') ||
        trimmed
      ).trim();
    }
  } catch {
    // ignore URL parse error
  }
  return trimmed;
}

export function ChefDishThumb({
  menuItemId,
  name,
  imageUrl,
}: {
  menuItemId: string;
  name: string;
  imageUrl?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl || DISH_IMAGE_FALLBACKS[menuItemId];

  if (!src || failed) {
    return (
      <div className="w-16 h-16 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-[#8B1E3F] shrink-0">
        <UtensilsCrossed className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0 bg-gray-100"
    />
  );
}
