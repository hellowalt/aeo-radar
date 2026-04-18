import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const prompts = await prisma.aeoPrompt.findMany({
    include: { keyword: true },
    orderBy: { id: 'asc' },
  });

  const data = prompts.map((p) => ({
    id: p.id,
    keywordId: p.keywordId,
    promptText: p.promptText,
    intentType: p.intentType,
    isActive: p.isActive,
    createdAt: p.createdAt,
    keywordName: p.keyword.keyword,
  }));

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { keywordId, promptText, intentType } = body;

  if (!keywordId || !promptText || !intentType) {
    return NextResponse.json(
      { error: 'keywordId, promptText, and intentType are required' },
      { status: 400 }
    );
  }

  const created = await prisma.aeoPrompt.create({
    data: { keywordId, promptText, intentType },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { id, ...updates } = body;

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const updated = await prisma.aeoPrompt.update({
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

  await prisma.aeoPrompt.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
