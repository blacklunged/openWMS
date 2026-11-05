import { describe, expect, it } from 'vitest';
import { PATH, SPEC_DEVIATIONS, cutPaths, cutSchemaNames, validateRequest, validateResponse } from './helpers.ts';

describe('вырезка схем Ozon (test/fixtures/ozon-spec-cut.json)', () => {
  it('содержит ровно пять путей v0', () => {
    expect(cutPaths().sort()).toEqual(Object.values(PATH).sort());
  });

  it('не содержит лишних схем и самосогласована (все $ref разрешаются)', () => {
    expect(cutSchemaNames().length).toBeGreaterThan(5);
    // Компиляция схем ответов бросает исключение при неразрешённом $ref.
    for (const p of Object.values(PATH)) {
      expect(() => validateRequest(p, {})).not.toThrow();
      expect(() => validateResponse(p, 200, {})).not.toThrow();
    }
  });

  it('отступления формальной схемы снимка — только известные (допущение стенда 7)', () => {
    expect(SPEC_DEVIATIONS.map((d) => d.split(' | ')[1]).sort()).toEqual(
      [
        '/FbsPostingShipV4ResponseShipAdditionalData/properties/products',
        '/fbsv4FbsPostingShipV4Request/properties/packages',
        '/fbsv4FbsPostingShipV4Response/properties/additional_data',
        '/fbsv4FbsPostingShipV4Response/properties/result',
        '/fbsv4PostingProductDetailWithoutDimensions/properties/mandatory_mark',
        '/v3FbsPostingDetail/properties/available_actions',
        '/v3FbsPostingDetailRelatedPostings/properties/related_posting_numbers',
        '/v3PostingProductDetail/properties/jw_uin',
      ].sort(),
    );
  });

  it('валидатор различает верное и неверное (защита от пустой проверки)', () => {
    expect(validateRequest(PATH.get, { posting_number: 'x' })).toEqual([]);
    expect(validateRequest(PATH.get, {})).not.toEqual([]);
    expect(validateResponse(PATH.labelCreate, 200, { tasks: [{ task_id: 'не число' }] })).not.toEqual([]);
  });
});
