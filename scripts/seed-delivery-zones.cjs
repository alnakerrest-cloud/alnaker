const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const deliveryZones = [
  { nameAr: "الأماني", nameEn: "Al Amany", fee: 20, minOrder: null, eta: 30 },
  { nameAr: "المركزية", nameEn: "Al Markazeya", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "الصعيدي القديم", nameEn: "Old Al Saeedi", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "هادي مول", nameEn: "Hady Mall", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "شارع المستشارين", nameEn: "Al Mostashareen St", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "تجارة", nameEn: "Tegara", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "مدرسة الكفراوي", nameEn: "Al Kafrawy School", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "النوعية", nameEn: "Al Noeya", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "المحجوب", nameEn: "Al Mahgoub", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "المستقبل", nameEn: "Al Mostaqbal", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "ابن سينا", nameEn: "Ibn Sina", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "عمارات عبد الهادي", nameEn: "Abdel Hady Buildings", fee: 25, minOrder: null, eta: 30 },
  { nameAr: "مشرفة", nameEn: "Moshrafa", fee: 30, minOrder: null, eta: 30 },
  { nameAr: "النوادي", nameEn: "Al Nawady", fee: 30, minOrder: null, eta: 30 },
  { nameAr: "المعلمين", nameEn: "Al Moalemeen", fee: 30, minOrder: null, eta: 30 },
];

async function main() {
  console.log("Seeding delivery zones...");

  // Find the New Damietta branch (فرع دمياط الجديدة)
  const newDamiettaBranch = await prisma.branch.findFirst({
    where: {
      nameAr: "دمياط الجديدة",
    },
  });

  if (!newDamiettaBranch) {
    throw new Error("New Damietta branch (دمياط الجديدة) not found in database. Cannot seed delivery zones without a branch to assign them to.");
  }

  console.log("Found branch: " + newDamietta.nameAr + " (" + newDamietta.id + ")");

  for (const zone of deliveryZones) {
    // Upsert: create if not exists, update if exists
    const existingZone = await prisma.deliveryZone.findUnique({
      where: { nameAr: zone.nameAr },
    });

    let zone;
    if (existingZone) {
      zone = await prisma.deliveryZone.update({
        where: { id: existingZone.id },
        data: {
          nameEn: zone.nameEn,
          aliases: [zone.nameAr],
          isActive: true,
          sortOrder: deliveryZones.findIndex(z => z.nameAr === zone.nameAr) + 1,
        },
      });
      console.log("Updated existing zone: " + zone.nameAr + " (id: " + zone.id + ")");
    } else {
      zone = await prisma.deliveryZone.create({
        data: {
          id: "dz-" + zone.nameAr.replace(/\s+/g, "-").toLowerCase(),
          nameAr: zone.nameAr,
          nameEn: zone.nameEn,
          aliases: [zone.nameAr],
          isActive: true,
          sortOrder: deliveryZones.findIndex(z => z.nameAr === zone.nameAr) + 1,
        },
      });
      console.log("Created zone: " + zone.nameAr + " (" + zone.nameEn + ") - Fee: " + zone.fee + " EGP");
    }

    // Create or update BranchDeliveryZone for New Damietta only
    await prisma.branchDeliveryZone.upsert({
      where: {
        branchId_deliveryZoneId: {
          branchId: newDamiettaBranch.id,
          deliveryZoneId: zone.id,
        },
      },
      create: {
        branchId: newDamiettaBranch.id,
        deliveryZoneId: zone.id,
        isEnabled: true,
        deliveryFee: zone.fee,
        minimumOrderAmount: zone.minOrder,
        estimatedDeliveryMinutes: zone.eta,
      },
      update: {
        isEnabled: true,
        deliveryFee: zone.fee,
        minimumOrderAmount: zone.minOrder,
        estimatedDeliveryMinutes: zone.eta,
      },
    });
  }

  console.log("\nSeeding complete!");
  console.log("Created/updated " + deliveryZones.length + " delivery zones for New Damietta branch (id: " + newDamiettaBranch.id + ").");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });