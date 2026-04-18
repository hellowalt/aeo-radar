import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const keywords = await prisma.aeoKeyword.findMany({
    orderBy: { id: 'asc' },
  });
  return NextResponse.json(keywords);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { keyword, category } = body;

  if (!keyword || !category) {
    return NextResponse.json({ error: 'keyword and category are required' }, { status: 400 });
  }

  const created = await prisma.aeoKeyword.create({
    data: { keyword, category },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { id, ...updates } = body;

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const updated = await prisma.aeoKeyword.update({
    where: { id },
    data: updates,
  });

  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest) {
  const body = await request.json();
  const { id } = body;

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  await prisma.aeoKeyword.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
