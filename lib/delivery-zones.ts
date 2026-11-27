import { prisma } from "./prisma";

export type DeliveryZoneDTO = {
  id: string;
  nameAr: string;
  nameEn?: string | null;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  cityAr?: string | null;
  cityEn?: string | null;
  aliases: string[];
  isActive: boolean;
  sortOrder: number;
};

export type BranchDeliveryZoneDTO = {
  id: string;
  branchId: string;
  deliveryZoneId: string;
  isEnabled: boolean;
  deliveryFee: number;
  minimumOrderAmount: number | null;
  estimatedDeliveryMinutes: number | null;
  zone: DeliveryZoneDTO;
};

export async function listDeliveryZones() {
  return prisma.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}

export async function listBranchDeliveryZones(branchId: string): Promise<BranchDeliveryZoneDTO[]> {
  const rows = await prisma.branchDeliveryZone.findMany({
    where: { branchId },
    include: { deliveryZone: true },
    orderBy: [{ deliveryZone: { sortOrder: "asc" } }, { deliveryZone: { createdAt: "asc" } }],
  });
  return rows.map(r => ({
    id: r.id, branchId: r.branchId, deliveryZoneId: r.deliveryZoneId,
    isEnabled: r.isEnabled,
    deliveryFee: Number(r.deliveryFee),
    minimumOrderAmount: r.minimumOrderAmount == null ? null : Number(r.minimumOrderAmount),
    estimatedDeliveryMinutes: r.estimatedDeliveryMinutes ?? null,
    zone: {
      id: r.deliveryZone.id, nameAr: r.deliveryZone.nameAr, nameEn: r.deliveryZone.nameEn,
      descriptionAr: r.deliveryZone.descriptionAr, descriptionEn: r.deliveryZone.descriptionEn,
      cityAr: r.deliveryZone.cityAr, cityEn: r.deliveryZone.cityEn,
      aliases: r.deliveryZone.aliases || [], isActive: r.deliveryZone.isActive, sortOrder: r.deliveryZone.sortOrder,
    }
  }));
}

export async function listAvailableDeliveryZonesForBranch(branchId: string) {
  const rows = await listBranchDeliveryZones(branchId);
  return rows.filter(r => r.isEnabled && r.zone.isActive);
}

export async function resolveBranchDeliveryZone(branchId: string, deliveryZoneId: string) {
  const row = await prisma.branchDeliveryZone.findUnique({
    where: { branchId_deliveryZoneId: { branchId, deliveryZoneId } },
    include: { deliveryZone: true, branch: true },
  });
  if (!row) return null;
  return row;
}
