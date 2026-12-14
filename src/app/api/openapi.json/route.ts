import { NextRequest, NextResponse } from 'next/server';
import { buildDynamicOpenApiSpec } from '@/libs/openapi/dynamic-spec';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  return NextResponse.json(await buildDynamicOpenApiSpec(origin));
}
