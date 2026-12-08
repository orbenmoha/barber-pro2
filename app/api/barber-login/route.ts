import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { barberId, password } = await req.json();

    if (!barberId || !password) {
      return NextResponse.json(
        { error: "יש לבחור ספר ולהזין סיסמה" },
        { status: 400 }
      );
    }

    const rawMap = process.env.BARBER_PASSWORDS || "{}";
    let passwordsMap: Record<string, string> = {};

    try {
      passwordsMap = JSON.parse(rawMap);
    } catch {
      return NextResponse.json(
        { error: "שגיאה בהגדרת סיסמאות הספרים בשרת" },
        { status: 500 }
      );
    }

    const expectedPassword = passwordsMap[barberId];

    if (!expectedPassword || password !== expectedPassword) {
      return NextResponse.json(
        { error: "סיסמה שגויה עבור ספר זה" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      barberId,
    });
  } catch {
    return NextResponse.json(
      { error: "שגיאת שרת בהתחברות" },
      { status: 500 }
    );
  }
}