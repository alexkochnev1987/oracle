import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    if (!userId) {
      return NextResponse.json({ error: "User ID not found" }, { status: 401 });
    }

    const readings = await prisma.reading.findMany({
      where: {
        userId,
        NOT: { id: { startsWith: "dash_" }, predictionText: "" },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        question: true,
        createdAt: true,
        tarotReaderId: true,
        shareToken: true,
        userImageUrl: true,
        qrCodeId: true,
      },
    });

    return NextResponse.json(readings);
  } catch (error) {
    console.error("Error fetching readings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
