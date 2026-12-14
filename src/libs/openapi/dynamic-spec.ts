import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import '@/libs/openapi/registry';
import { getAllApiConfigs, ContentApiConfig } from '@/libs/supabase/queries/content-api-configs';
import { registerHealthPaths } from '@/libs/openapi/schemas/health.schema';

const errorSchema = z.object({ error: z.string() });
const pageQuerySchema = z.object({
  page: z.string().optional().openapi({ example: '1', description: '페이지 번호 (기본값: 1)' }),
  limit: z.string().optional().openapi({ example: '10', description: '페이지당 건수 (기본값: 10)' }),
});

function registerDynamicPaths(reg: OpenAPIRegistry, config: ContentApiConfig) {
  const { resource_slug: slug, label, identifier_column, identifier_type } = config;

  const identifierSchema =
    identifier_type === 'uuid'
      ? z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000', description: 'UUID' })
      : z.string().openapi({ example: 'example-value', description: identifier_column });

  reg.registerPath({
    method: 'get',
    path: `/api/v1/${slug}`,
    summary: `${label} 목록 조회`,
    description: `${label} 목록을 페이지네이션으로 반환합니다.`,
    security: [{ ApiKeyAuth: [] }],
    request: { query: pageQuerySchema },
    responses: {
      200: {
        description: `${label} 목록`,
        content: {
          'application/json': {
            schema: z.object({
              data: z.array(z.record(z.string(), z.unknown())),
              total: z.number().int().openapi({ example: 100 }),
              page: z.number().int().openapi({ example: 1 }),
              limit: z.number().int().openapi({ example: 10 }),
            }),
          },
        },
      },
      401: { description: '인증 실패', content: { 'application/json': { schema: errorSchema } } },
    },
  });

  reg.registerPath({
    method: 'get',
    path: `/api/v1/${slug}/{${identifier_column}}`,
    summary: `${label} 단건 조회`,
    description: `${identifier_column}으로 ${label} 상세를 반환합니다.`,
    security: [{ ApiKeyAuth: [] }],
    request: {
      params: z.object({ [identifier_column]: identifierSchema }),
    },
    responses: {
      200: {
        description: `${label} 상세`,
        content: {
          'application/json': {
            schema: z.object({ data: z.record(z.string(), z.unknown()) }),
          },
        },
      },
      401: { description: '인증 실패', content: { 'application/json': { schema: errorSchema } } },
      404: {
        description: `${label}를 찾을 수 없음`,
        content: { 'application/json': { schema: errorSchema } },
      },
    },
  });
}

export async function buildDynamicOpenApiSpec(baseUrl?: string) {
  const reg = new OpenAPIRegistry();

  reg.registerComponent('securitySchemes', 'ApiKeyAuth', {
    type: 'apiKey',
    in: 'header',
    name: 'X-API-Key',
    description: '.env.local의 INTERNAL_API_KEY 값',
  });

  registerHealthPaths(reg);

  const configs = await getAllApiConfigs();
  for (const config of configs) {
    if (!config.is_enabled) continue;
    registerDynamicPaths(reg, config);
  }

  const generator = new OpenApiGeneratorV31(reg.definitions);

  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Deartintsanta CMS API',
      version: '1.0.0',
      description: 'Deartintsanta 관리자 CMS의 REST API 문서입니다.',
    },
    servers: [
      {
        url: baseUrl ?? 'http://localhost:3001',
        description: 'API Server',
      },
    ],
  });
}
