import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
export async function GET(){
  await requireAdmin(["OWNER","ADMIN","EDITOR"]);
  const offers = await prisma.offer.findMany({orderBy:[{sortOrder:"asc"},{createdAt:"desc"}], select:{id:true,titleAr:true,isActive:true,startDate:true,endDate:true,allowedOrderTypes:true}});
  return NextResponse.json({offers});
}
