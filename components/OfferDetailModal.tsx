'use client';

import React, { useEffect, useMemo } from 'react';
import type { VOffer } from '@/lib/offers';
import { isOfferCurrentlyActive } from '@/lib/offers';
import type { VCategory, VItem } from '@/lib/menu-view';
import type { VBranch } from '@/lib/site-db';
import type { Locale } from '@/lib/i18n';
import { useCart } from './CartContext';
import { ui } from '@/lib/i18n';

interface OfferDetailModalProps {
  offer: VOffer | null;
  categories: VCategory[];
  branches?: VBranch[];
  locale: Locale;
  currency: string;
  onClose: () => void;
}

export default function OfferDetailModal({ offer, categories, locale, onClose }: OfferDetailModalProps) {
  const { openProductModal, selectedBranchId } = useCart();
  const t = ui[locale];

  const target = useMemo(() => {
    if (!offer) return null;
    const targetId = offer.primaryProductId || offer.productIds[0];
    if (!targetId) return null;
    for (const cat of categories) {
      for (const sec of cat.sections) {
        for (const item of sec.items) {
          if (item.id === targetId) return { item, icon: cat.icon, kind: cat.kind };
        }
      }
    }
    return null;
  }, [offer, categories]);

  useEffect(() => {
    if (!offer) return;
    if (!target) { onClose(); return; }
    if (!isOfferCurrentlyActive(offer)) {
      // Let user see message in menu by closing silently; menu card handles inactive state.
      onClose();
      return;
    }
    // Branch targeting: if offer is location-specific and selected branch not included, close.
    if (offer.locationIds && offer.locationIds.length > 0 && selectedBranchId && !offer.locationIds.includes(selectedBranchId)) {
      onClose();
      return;
    }
    openProductModal(target.item, target.icon, target.kind);
    onClose();
  }, [offer, target, openProductModal, onClose, selectedBranchId]);

  if (!offer) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ padding: 24, maxWidth: 520 }}>
        <h2 style={{ marginTop: 0 }}>{offer.title}</h2>
        <p>{locale === 'ar' ? 'جارٍ فتح تفاصيل المنتج...' : 'Opening product details...'}</p>
      </div>
    </div>
  );
}
