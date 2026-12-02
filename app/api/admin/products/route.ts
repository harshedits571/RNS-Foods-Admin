import { NextResponse } from "next/server";
import { getProductsWithMeta, createProduct } from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("category");
    const search = searchParams.get("search");
    const data = await getProductsWithMeta({ categoryId, search });
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const body = await request.json();
    const { variants, ...productData } = body;
    const product = await createProduct({
      ...productData,
      variants: Array.isArray(variants) ? variants : [],
    });
    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
