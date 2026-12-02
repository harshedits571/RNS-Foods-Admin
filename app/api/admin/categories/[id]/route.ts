import { NextResponse } from 'next/server';
import { updateCategory, deleteCategory } from '@/lib/firebase/db';
import { requireAdminSession } from '@/lib/auth/admin-guard';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await params;
    const body = await request.json();
    const data = await updateCategory(id, body);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await params;
    await deleteCategory(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
