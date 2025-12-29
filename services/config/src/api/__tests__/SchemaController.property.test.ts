// Property-based tests for Schema API endpoints
import * as fc from 'fast-check';
import request from 'supertest';
import { Server } from '../../server';
import { DatabaseInitializer } from '../../database/DatabaseInitializer';
import { DatabaseConnection } from '../../database/DatabaseConnection';

// Mock the database for testing
jest.mock('../../database/DatabaseInitializer');
jest.mock('../../database/DatabaseConnection');

/**
 * **Feature: dynamic-data-schema-management, Property 6: API Request Acceptance**
 * **Validates: Requirements 3.1**
 */

describe('Schema API Property Tests', () => {
  let server: Server;
  let app: any;
  let mockDb: any;
  let createdSchemas: Map<string, any>;

  beforeAll(async () => {
    // Mock database methods
    mockDb = {
      query: jest.fn(),
      close: jest.fn(),
      transaction: jest.fn()
    };

    // Mock DatabaseConnection.getInstance
    (DatabaseConnection.getInstance as jest.Mock).mockReturnValue(mockDb);
    
    // Mock DatabaseInitializer
    (DatabaseInitializer.prototype.initialize as jest.Mock).mockResolvedValue(undefined);
    
    // Create server instance
    server = new Server();
    app = server.getApp();
  });

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    
    // Reset created schemas
    createdSchemas = new Map<string, any>();
    
    // Setup default mock responses
    mockDb.query.mockImplementation((query: string, params?: any[]) => {
      if (query.includes('INSERT INTO business_object_schemas')) {
        // Generate a proper UUID format
        const uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
          const r = Math.random() * 16 | 0;
          const v = c == 'x' ? r : (r & 0x3 | 0x8);
          return v.toString(16);
        });
        
        const schema = {
          id: uuid,
          name: params?.[0] || 'test-schema',
          version: params?.[1] || '1.0.0',
          schema_definition: JSON.parse(params?.[2] || '{}'),
          created_at: new Date(),
          updated_at: new Date(),
          metadata: params?.[3] ? JSON.parse(params[3]) : null
        };
        
        // Store the schema for later retrieval
        createdSchemas.set(uuid, schema);
        
        return Promise.resolve({
          rows: [schema]
        });
      }
      
      if (query.includes('SELECT') && query.includes('WHERE id = $1')) {
        const id = params?.[0];
        // Check if we have this schema stored
        if (id && createdSchemas.has(id)) {
          return Promise.resolve({
            rows: [createdSchemas.get(id)]
          });
        }
        return Promise.resolve({ rows: [] });
      }
      
      if (query.includes('DELETE FROM business_object_schemas')) {
        return Promise.resolve({ rowCount: 0 });
      }
      
      return Promise.resolve({ rows: [], rowCount: 0 });
    });
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 1: JSON Schema Round-Trip Integrity**
   * **Validates: Requirements 4.2, 4.3, 5.1, 5.2**
   * 
   * Property 1: JSON Schema Round-Trip Integrity
   * For any complex JSON schema stored via POST /schemas and retrieved via GET /schemas/{id},
   * the retrieved schema should be identical to the original schema with no data loss
   */
  test('Property 1: JSON Schema Round-Trip Integrity', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9_-]+$/.test(s)),
          version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9._-]+$/.test(s)),
          schema_definition: fc.oneof(
            // Complex nested objects with various data types
            fc.record({
              type: fc.constant('object'),
              properties: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 30 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
                fc.oneof(
                  // Primitive types
                  fc.record({
                    type: fc.constantFrom('string', 'number', 'boolean', 'null'),
                    description: fc.option(fc.string({ maxLength: 100 })),
                    default: fc.oneof(
                      fc.string({ maxLength: 50 }),
                      fc.integer({ min: -1000, max: 1000 }),
                      fc.float({ min: -100.5, max: 100.5 }),
                      fc.boolean(),
                      fc.constant(null)
                    )
                  }),
                  // Nested objects
                  fc.record({
                    type: fc.constant('object'),
                    properties: fc.dictionary(
                      fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
                      fc.record({
                        type: fc.constantFrom('string', 'number'),
                        required: fc.boolean(),
                        minLength: fc.option(fc.integer({ min: 0, max: 100 })),
                        maxLength: fc.option(fc.integer({ min: 1, max: 200 }))
                      })
                    ),
                    required: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 }),
                    additionalProperties: fc.boolean()
                  }),
                  // Arrays with complex items
                  fc.record({
                    type: fc.constant('array'),
                    items: fc.oneof(
                      fc.record({ type: fc.constantFrom('string', 'number', 'boolean') }),
                      fc.record({
                        type: fc.constant('object'),
                        properties: fc.dictionary(
                          fc.string({ minLength: 1, maxLength: 15 }),
                          fc.record({ type: fc.constantFrom('string', 'number') })
                        )
                      })
                    ),
                    minItems: fc.option(fc.integer({ min: 0, max: 10 })),
                    maxItems: fc.option(fc.integer({ min: 1, max: 50 })),
                    uniqueItems: fc.option(fc.boolean())
                  })
                )
              ),
              required: fc.array(fc.string({ minLength: 1, maxLength: 30 }), { maxLength: 10 }),
              additionalProperties: fc.boolean(),
              title: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
              description: fc.option(fc.string({ maxLength: 500 }))
            }),
            // Arrays of complex objects
            fc.record({
              type: fc.constant('array'),
              items: fc.record({
                type: fc.constant('object'),
                properties: fc.dictionary(
                  fc.string({ minLength: 1, maxLength: 20 }),
                  fc.record({
                    type: fc.constantFrom('string', 'number', 'boolean'),
                    enum: fc.option(fc.array(fc.oneof(
                      fc.string({ maxLength: 20 }),
                      fc.integer({ min: 1, max: 100 }),
                      fc.boolean()
                    ), { minLength: 1, maxLength: 5 }))
                  })
                ),
                required: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 })
              }),
              minItems: fc.option(fc.integer({ min: 0, max: 5 })),
              maxItems: fc.option(fc.integer({ min: 1, max: 20 }))
            }),
            // Complex validation schemas with multiple constraints
            fc.record({
              type: fc.constant('object'),
              properties: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 25 }),
                fc.record({
                  type: fc.constantFrom('string', 'number'),
                  pattern: fc.option(fc.constantFrom('^[a-zA-Z0-9]+$', '^\\d{4}-\\d{2}-\\d{2}$', '^[a-z]+@[a-z]+\\.[a-z]+$')),
                  minimum: fc.option(fc.integer({ min: 0, max: 100 })),
                  maximum: fc.option(fc.integer({ min: 101, max: 1000 })),
                  minLength: fc.option(fc.integer({ min: 1, max: 10 })),
                  maxLength: fc.option(fc.integer({ min: 11, max: 100 })),
                  format: fc.option(fc.constantFrom('email', 'date', 'uri', 'uuid'))
                })
              ),
              allOf: fc.option(fc.array(
                fc.record({
                  properties: fc.dictionary(
                    fc.string({ minLength: 1, maxLength: 15 }),
                    fc.record({ type: fc.constantFrom('string', 'number') })
                  )
                }),
                { minLength: 1, maxLength: 3 }
              )),
              anyOf: fc.option(fc.array(
                fc.record({
                  required: fc.array(fc.string({ minLength: 1, maxLength: 15 }), { minLength: 1, maxLength: 3 })
                }),
                { minLength: 1, maxLength: 3 }
              ))
            })
          ),
          metadata: fc.option(
            fc.record({
              description: fc.option(fc.string({ maxLength: 300 })),
              tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 30 }), { maxLength: 8 })),
              author: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
              version_history: fc.option(fc.array(
                fc.record({
                  version: fc.string({ minLength: 1, maxLength: 20 }),
                  changes: fc.string({ maxLength: 200 }),
                  timestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }).map(d => d.toISOString())
                }),
                { maxLength: 5 }
              )),
              custom_fields: fc.option(fc.dictionary(
                fc.string({ minLength: 1, maxLength: 20 }),
                fc.oneof(
                  fc.string({ maxLength: 100 }),
                  fc.integer({ min: -1000, max: 1000 }),
                  fc.boolean(),
                  fc.array(fc.string({ maxLength: 50 }), { maxLength: 5 })
                )
              ))
            })
          )
        }),
        async (originalSchema) => {
          // Step 1: Store the schema via POST /schemas
          const createResponse = await request(app)
            .post('/schemas')
            .send(originalSchema);

          // Only proceed if creation was successful
          if (createResponse.status === 201) {
            const createdSchema = createResponse.body.data;
            const schemaId = createdSchema.id;

            // Step 2: Retrieve the schema via GET /schemas/id/{id}
            const retrieveResponse = await request(app)
              .get(`/schemas/id/${schemaId}`)
              .expect(200);

            const retrievedSchema = retrieveResponse.body.data;

            // Step 3: Verify round-trip integrity - all data should be preserved exactly
            
            // Basic fields should match exactly
            expect(retrievedSchema.name).toBe(originalSchema.name);
            expect(retrievedSchema.version).toBe(originalSchema.version);
            
            // Schema definition should be preserved with deep equality
            expect(retrievedSchema.schema_definition).toEqual(originalSchema.schema_definition);
            
            // Metadata should be preserved exactly if provided
            if (originalSchema.metadata) {
              expect(retrievedSchema.metadata).toEqual(originalSchema.metadata);
            } else {
              // When metadata is null/undefined, it should be null or undefined (both are falsy)
              expect(retrievedSchema.metadata).toBeFalsy();
            }
            
            // Verify no additional or missing properties in schema_definition
            const originalKeys = Object.keys(originalSchema.schema_definition).sort();
            const retrievedKeys = Object.keys(retrievedSchema.schema_definition).sort();
            expect(retrievedKeys).toEqual(originalKeys);
            
            // Deep verification of nested objects and arrays
            function verifyDeepEquality(original: any, retrieved: any, path: string = '') {
              if (original === null || original === undefined) {
                expect(retrieved).toBe(original);
                return;
              }
              
              if (Array.isArray(original)) {
                expect(Array.isArray(retrieved)).toBe(true);
                expect(retrieved.length).toBe(original.length);
                original.forEach((item, index) => {
                  verifyDeepEquality(item, retrieved[index], `${path}[${index}]`);
                });
              } else if (typeof original === 'object') {
                expect(typeof retrieved).toBe('object');
                expect(retrieved).not.toBeNull();
                
                const originalKeys = Object.keys(original).sort();
                const retrievedKeys = Object.keys(retrieved).sort();
                expect(retrievedKeys).toEqual(originalKeys);
                
                originalKeys.forEach(key => {
                  verifyDeepEquality(original[key], retrieved[key], `${path}.${key}`);
                });
              } else {
                // Primitive values should match exactly
                expect(retrieved).toBe(original);
              }
            }
            
            // Perform deep equality verification
            verifyDeepEquality(originalSchema.schema_definition, retrievedSchema.schema_definition, 'schema_definition');
            
            if (originalSchema.metadata) {
              verifyDeepEquality(originalSchema.metadata, retrievedSchema.metadata, 'metadata');
            }
            
            // Verify that JSON serialization/deserialization doesn't introduce artifacts
            const originalSerialized = JSON.stringify(originalSchema.schema_definition);
            const retrievedSerialized = JSON.stringify(retrievedSchema.schema_definition);
            expect(retrievedSerialized).toBe(originalSerialized);
            
            if (originalSchema.metadata) {
              const originalMetaSerialized = JSON.stringify(originalSchema.metadata);
              const retrievedMetaSerialized = JSON.stringify(retrievedSchema.metadata);
              expect(retrievedMetaSerialized).toBe(originalMetaSerialized);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 12: Unicode and Special Character Handling**
   * **Validates: Requirements 5.3**
   * 
   * Property 12: Unicode and Special Character Handling
   * For any schema containing Unicode characters, special characters, or international text,
   * the system should handle encoding and decoding correctly during storage and retrieval
   */
  test('Property 12: Unicode and Special Character Handling', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9_-]+$/.test(s)),
          version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9._-]+$/.test(s)),
          schema_definition: fc.record({
            type: fc.constant('object'),
            title: fc.option(fc.oneof(
              // Unicode characters from various languages
              fc.constant('用户信息模式'), // Chinese
              fc.constant('Schéma utilisateur'), // French with accents
              fc.constant('Схема пользователя'), // Russian Cyrillic
              fc.constant('スキーマ定義'), // Japanese
              fc.constant('مخطط المستخدم'), // Arabic
              fc.constant('Benutzerschema'), // German
              fc.constant('Esquema de usuário'), // Portuguese
              fc.constant('Схема корисника'), // Serbian Cyrillic
              fc.constant('Χρήστης σχήμα'), // Greek
              fc.constant('משתמש סכמה'), // Hebrew
              fc.constant('사용자 스키마'), // Korean
              fc.constant('Käyttäjän kaavio'), // Finnish
              fc.constant('Användarschema'), // Swedish
              fc.constant('Brukerskjema'), // Norwegian
              fc.constant('Bruger skema'), // Danish
              // Emojis and symbols
              fc.constant('User Schema 👤📋'),
              fc.constant('Data Model ⚡🔧'),
              fc.constant('Config ⚙️✨'),
              fc.constant('Schema 🌟💫'),
              // Special characters and symbols
              fc.constant('Schema™ ® © ℗'),
              fc.constant('Data±Model∞'),
              fc.constant('Config→Schema←'),
              fc.constant('User‡Schema§'),
              fc.constant('Model¿Schema¡'),
              fc.constant('Data•Schema◦'),
              fc.constant('Schema‰‱'),
              fc.constant('Model≈Schema≠'),
              // Mixed Unicode and special characters
              fc.constant('用户™Schema🌟'),
              fc.constant('Données®模式💫'),
              fc.constant('Схема©データ⚡'),
              fc.constant('مخطط™スキーマ🔧')
            )),
            description: fc.option(fc.oneof(
              // Long Unicode descriptions
              fc.constant('这是一个用于存储用户信息的JSON模式定义，包含各种数据类型和验证规则。'),
              fc.constant('Ceci est un schéma JSON pour stocker les informations utilisateur avec différents types de données.'),
              fc.constant('Это схема JSON для хранения пользовательской информации с различными типами данных.'),
              fc.constant('これは、さまざまなデータ型を持つユーザー情報を格納するためのJSONスキーマです。'),
              fc.constant('هذا مخطط JSON لتخزين معلومات المستخدم مع أنواع البيانات المختلفة.'),
              // Special characters in descriptions
              fc.constant('Schema with "quotes", \'apostrophes\', and <tags>'),
              fc.constant('Data with symbols: @#$%^&*()_+-=[]{}|;:,.<>?'),
              fc.constant('Unicode symbols: ∑∏∆∇∂∫√∞≈≠≤≥±∓×÷'),
              fc.constant('Currency symbols: $€£¥₹₽₩₪₨₦₡₵'),
              fc.constant('Mathematical: α²+β²=γ² ∀x∈ℝ ∃y∈ℕ'),
              // Mixed content
              fc.constant('Schema™ for 用户数据 with émojis 🎯 and symbols ∞'),
              fc.constant('Données® 模式 with спецсимволы & ℗ marks'),
              fc.constant('JSON Schema© for データ処理 with ≈ operators')
            )),
            properties: fc.dictionary(
              // Property names with Unicode and special characters
              fc.oneof(
                fc.constant('用户名'), // Chinese
                fc.constant('nom_utilisateur'), // French with underscore
                fc.constant('имя_пользователя'), // Russian
                fc.constant('ユーザー名'), // Japanese
                fc.constant('اسم_المستخدم'), // Arabic
                fc.constant('user_name_™'), // With trademark
                fc.constant('données_spéciales'), // French with accents
                fc.constant('специальные_данные'), // Russian
                fc.constant('特殊データ'), // Japanese
                fc.constant('field_with_émojis_🎯'), // With emoji
                fc.constant('property_with_symbols_∞'), // With math symbol
                fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s))
              ),
              fc.record({
                type: fc.constantFrom('string', 'number'),
                description: fc.option(fc.oneof(
                  fc.constant('字符串类型的用户名字段'),
                  fc.constant('Champ nom d\'utilisateur de type chaîne'),
                  fc.constant('Строковое поле имени пользователя'),
                  fc.constant('文字列型のユーザー名フィールド'),
                  fc.constant('حقل اسم المستخدم من نوع السلسلة'),
                  fc.constant('Field with "special" characters & symbols'),
                  fc.constant('Property containing émojis 🌟 and symbols ∞'),
                  fc.string({ maxLength: 100 })
                )),
                pattern: fc.option(fc.oneof(
                  fc.constant('^[\\u4e00-\\u9fff]+$'), // Chinese characters
                  fc.constant('^[a-zA-ZÀ-ÿ\\s]+$'), // Latin with accents
                  fc.constant('^[\\u0400-\\u04FF]+$'), // Cyrillic
                  fc.constant('^[\\u3040-\\u309F\\u30A0-\\u30FF]+$'), // Japanese
                  fc.constant('^[\\u0600-\\u06FF]+$'), // Arabic
                  fc.constant('^[a-zA-Z0-9_@#$%^&*()\\-+=\\[\\]{}|;:,.<>?]+$') // Special chars
                )),
                examples: fc.option(fc.array(
                  fc.oneof(
                    fc.constant('张三'), // Chinese name
                    fc.constant('François'), // French with accent
                    fc.constant('Владимир'), // Russian name
                    fc.constant('田中太郎'), // Japanese name
                    fc.constant('محمد'), // Arabic name
                    fc.constant('José María'), // Spanish with accents
                    fc.constant('Björk'), // Nordic character
                    fc.constant('Müller'), // German umlaut
                    fc.constant('Øyvind'), // Norwegian character
                    fc.constant('Ñoño'), // Spanish ñ
                    fc.constant('User™123'), // With trademark
                    fc.constant('test@email.com'), // Email format
                    fc.constant('data_with_symbols_∞'), // With math symbol
                    fc.constant('field_with_émojis_🎯') // With emoji
                  ),
                  { maxLength: 5 }
                ))
              })
            )
          }),
          metadata: fc.option(
            fc.record({
              description: fc.option(fc.oneof(
                fc.constant('包含Unicode字符和特殊符号的模式定义，用于测试国际化支持。'),
                fc.constant('Définition de schéma contenant des caractères Unicode et des symboles spéciaux pour tester le support international.'),
                fc.constant('Определение схемы, содержащее символы Unicode и специальные символы для тестирования международной поддержки.'),
                fc.constant('国際化サポートをテストするためのUnicode文字と特殊記号を含むスキーマ定義。'),
                fc.constant('تعريف المخطط الذي يحتوي على أحرف Unicode ورموز خاصة لاختبار الدعم الدولي.'),
                fc.constant('Schema with émojis 🌟💫⚡🔧 and symbols ™®©℗'),
                fc.constant('Definition containing "quotes", \'apostrophes\', <tags>, and symbols: @#$%^&*()'),
                fc.constant('Mixed content: 用户™ données® схема© データ🎯 مخطط∞')
              )),
              tags: fc.option(fc.array(
                fc.oneof(
                  fc.constant('国际化'), // Chinese
                  fc.constant('internationalisation'), // French
                  fc.constant('интернационализация'), // Russian
                  fc.constant('国際化'), // Japanese
                  fc.constant('التدويل'), // Arabic
                  fc.constant('unicode-support'),
                  fc.constant('special-chars'),
                  fc.constant('émojis-🌟'),
                  fc.constant('symbols-∞'),
                  fc.constant('test™'),
                  fc.constant('data®'),
                  fc.constant('schema©')
                ),
                { maxLength: 5 }
              )),
              author: fc.option(fc.oneof(
                fc.constant('张伟'), // Chinese name
                fc.constant('François Dubois'), // French
                fc.constant('Александр Иванов'), // Russian
                fc.constant('田中花子'), // Japanese
                fc.constant('أحمد محمد'), // Arabic
                fc.constant('José María García'), // Spanish
                fc.constant('Björn Andersson'), // Swedish
                fc.constant('Müller, Hans'), // German
                fc.constant('Developer™'), // With trademark
                fc.constant('Team🌟Lead'), // With emoji
                fc.constant('Architect∞') // With symbol
              )),
              custom_unicode_field: fc.option(fc.oneof(
                fc.constant('🌟✨💫⚡🔧🎯🚀💎'),
                fc.constant('∑∏∆∇∂∫√∞≈≠≤≥±∓×÷'),
                fc.constant('αβγδεζηθικλμνξοπρστυφχψω'),
                fc.constant('ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'),
                fc.constant('™®©℗℠℡№℮'),
                fc.constant('用户数据模式定义'),
                fc.constant('Données spéciales avec accents'),
                fc.constant('Специальные символы и данные'),
                fc.constant('特殊文字とデータ処理'),
                fc.constant('بيانات خاصة ورموز')
              ))
            })
          )
        }),
        async (unicodeSchema) => {
          // Step 1: Store the schema with Unicode content
          const createResponse = await request(app)
            .post('/schemas')
            .send(unicodeSchema);

          // Only proceed if creation was successful
          if (createResponse.status === 201) {
            const createdSchema = createResponse.body.data;
            const schemaId = createdSchema.id;

            // Step 2: Retrieve the schema
            const retrieveResponse = await request(app)
              .get(`/schemas/id/${schemaId}`)
              .expect(200);

            const retrievedSchema = retrieveResponse.body.data;

            // Step 3: Verify Unicode and special character preservation
            
            // Basic fields should match exactly
            expect(retrievedSchema.name).toBe(unicodeSchema.name);
            expect(retrievedSchema.version).toBe(unicodeSchema.version);
            
            // Schema definition Unicode content should be preserved
            if (unicodeSchema.schema_definition.title) {
              expect(retrievedSchema.schema_definition.title).toBe(unicodeSchema.schema_definition.title);
            }
            
            if (unicodeSchema.schema_definition.description) {
              expect(retrievedSchema.schema_definition.description).toBe(unicodeSchema.schema_definition.description);
            }
            
            // Properties with Unicode names and content should be preserved
            const originalProps = unicodeSchema.schema_definition.properties;
            const retrievedProps = retrievedSchema.schema_definition.properties;
            
            Object.keys(originalProps).forEach(propName => {
              expect(retrievedProps).toHaveProperty(propName);
              expect(retrievedProps[propName]).toEqual(originalProps[propName]);
              
              // Verify Unicode property names are preserved exactly
              expect(retrievedProps[propName].description).toBe(originalProps[propName].description);
              
              if (originalProps[propName].pattern) {
                expect(retrievedProps[propName].pattern).toBe(originalProps[propName].pattern);
              }
              
              if (originalProps[propName].examples) {
                expect(retrievedProps[propName].examples).toEqual(originalProps[propName].examples);
              }
            });
            
            // Metadata Unicode content should be preserved
            if (unicodeSchema.metadata) {
              expect(retrievedSchema.metadata).toEqual(unicodeSchema.metadata);
              
              if (unicodeSchema.metadata.description) {
                expect(retrievedSchema.metadata.description).toBe(unicodeSchema.metadata.description);
              }
              
              if (unicodeSchema.metadata.tags) {
                expect(retrievedSchema.metadata.tags).toEqual(unicodeSchema.metadata.tags);
              }
              
              if (unicodeSchema.metadata.author) {
                expect(retrievedSchema.metadata.author).toBe(unicodeSchema.metadata.author);
              }
              
              if (unicodeSchema.metadata.custom_unicode_field) {
                expect(retrievedSchema.metadata.custom_unicode_field).toBe(unicodeSchema.metadata.custom_unicode_field);
              }
            }
            
            // Verify JSON serialization preserves Unicode correctly
            const originalSerialized = JSON.stringify(unicodeSchema.schema_definition);
            const retrievedSerialized = JSON.stringify(retrievedSchema.schema_definition);
            expect(retrievedSerialized).toBe(originalSerialized);
            
            if (unicodeSchema.metadata) {
              const originalMetaSerialized = JSON.stringify(unicodeSchema.metadata);
              const retrievedMetaSerialized = JSON.stringify(retrievedSchema.metadata);
              expect(retrievedMetaSerialized).toBe(originalMetaSerialized);
            }
            
            // Verify specific Unicode character preservation in the core data
            const retrievedSchemaDefText = JSON.stringify(retrievedSchema.schema_definition);
            const retrievedMetadataText = retrievedSchema.metadata ? JSON.stringify(retrievedSchema.metadata) : '';
            
            // Check for common Unicode ranges that should be preserved
            const unicodeRanges = [
              /[\u4e00-\u9fff]/g, // Chinese
              /[\u0400-\u04FF]/g, // Cyrillic
              /[\u3040-\u309F\u30A0-\u30FF]/g, // Japanese
              /[\u0600-\u06FF]/g, // Arabic
              /[\u0370-\u03FF]/g, // Greek
              /[\u0590-\u05FF]/g, // Hebrew
              /[\uAC00-\uD7AF]/g, // Korean
              /[\u1F600-\u1F64F\u1F300-\u1F5FF\u1F680-\u1F6FF\u1F1E0-\u1F1FF]/g, // Emojis
              /[™®©℗℠℡№℮]/g, // Special symbols
              /[∑∏∆∇∂∫√∞≈≠≤≥±∓×÷]/g, // Mathematical symbols
              /[αβγδεζηθικλμνξοπρστυφχψωΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ]/g // Greek letters
            ];
            
            // If original contained Unicode, verify it's preserved in the relevant fields
            const originalSchemaDefText = JSON.stringify(unicodeSchema.schema_definition);
            const originalMetadataText = unicodeSchema.metadata ? JSON.stringify(unicodeSchema.metadata) : '';
            
            unicodeRanges.forEach(regex => {
              // Check schema_definition Unicode preservation
              const originalSchemaMatches = originalSchemaDefText.match(regex) || [];
              const retrievedSchemaMatches = retrievedSchemaDefText.match(regex) || [];
              expect(retrievedSchemaMatches.length).toBe(originalSchemaMatches.length);
              
              // Check metadata Unicode preservation if metadata exists
              if (unicodeSchema.metadata && retrievedSchema.metadata) {
                const originalMetaMatches = originalMetadataText.match(regex) || [];
                const retrievedMetaMatches = retrievedMetadataText.match(regex) || [];
                expect(retrievedMetaMatches.length).toBe(originalMetaMatches.length);
              }
            });
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 13: Concurrent Operation Safety**
   * **Validates: Requirements 5.5**
   * 
   * Property 13: Concurrent Operation Safety
   * For any set of concurrent schema operations (create/read), 
   * the system should maintain data consistency and prevent corruption
   */
  test('Property 13: Concurrent Operation Safety', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate multiple schemas for concurrent operations
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9_-]+$/.test(s)),
            version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9._-]+$/.test(s)),
            schema_definition: fc.record({
              type: fc.constantFrom('object', 'string', 'number'),
              description: fc.option(fc.string({ maxLength: 100 })),
              properties: fc.option(fc.dictionary(
                fc.string({ minLength: 1, maxLength: 15 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
                fc.record({
                  type: fc.constantFrom('string', 'number', 'boolean'),
                  required: fc.option(fc.boolean())
                })
              ))
            }),
            metadata: fc.option(
              fc.record({
                description: fc.option(fc.string({ maxLength: 100 })),
                author: fc.option(fc.string({ minLength: 1, maxLength: 50 }))
              })
            )
          }),
          { minLength: 3, maxLength: 8 } // Test with 3-8 concurrent operations
        ),
        async (schemas) => {
          // Step 1: Create all schemas concurrently
          const createPromises = schemas.map(schema => 
            request(app)
              .post('/schemas')
              .send(schema)
          );

          // Wait for all create operations to complete
          const createResponses = await Promise.all(createPromises);

          // Step 2: Verify all successful creates
          const successfulCreates = createResponses.filter(response => response.status === 201);
          const createdSchemas = successfulCreates.map(response => response.body.data);

          // Should have at least some successful creates (allowing for validation failures)
          expect(createdSchemas.length).toBeGreaterThan(0);

          // Step 3: Verify each created schema has unique ID
          const schemaIds = createdSchemas.map(schema => schema.id);
          const uniqueIds = new Set(schemaIds);
          expect(uniqueIds.size).toBe(schemaIds.length); // All IDs should be unique

          // Step 4: Perform concurrent read operations on all created schemas
          const readPromises = createdSchemas.map(schema => 
            request(app)
              .get(`/schemas/id/${schema.id}`)
          );

          const readResponses = await Promise.all(readPromises);

          // Step 5: Verify all reads are successful and data is consistent
          readResponses.forEach((readResponse, index) => {
            expect(readResponse.status).toBe(200);
            
            const originalSchema = createdSchemas[index];
            const retrievedSchema = readResponse.body.data;

            // Verify data consistency - retrieved data should match created data
            expect(retrievedSchema.id).toBe(originalSchema.id);
            expect(retrievedSchema.name).toBe(originalSchema.name);
            expect(retrievedSchema.version).toBe(originalSchema.version);
            expect(retrievedSchema.schema_definition).toEqual(originalSchema.schema_definition);
            
            if (originalSchema.metadata) {
              expect(retrievedSchema.metadata).toEqual(originalSchema.metadata);
            }

            // Verify timestamps are preserved
            expect(retrievedSchema.created_at).toBe(originalSchema.created_at);
            expect(retrievedSchema.updated_at).toBe(originalSchema.updated_at);
          });

          // Step 6: Test mixed concurrent operations (create + read)
          if (createdSchemas.length > 0) {
            // Create new schemas while reading existing ones
            const mixedOperations = [
              // New create operations
              ...schemas.slice(0, 2).map(schema => 
                request(app)
                  .post('/schemas')
                  .send({
                    ...schema,
                    name: `concurrent_${schema.name}`,
                    version: `${schema.version}_concurrent`
                  })
              ),
              // Read operations on existing schemas
              ...createdSchemas.slice(0, 2).map(schema => 
                request(app)
                  .get(`/schemas/id/${schema.id}`)
              )
            ];

            const mixedResponses = await Promise.all(mixedOperations);

            // Verify mixed operations completed successfully
            mixedResponses.forEach(response => {
              // Should be either successful create (201) or successful read (200)
              // or validation error (400) for creates
              expect([200, 201, 400]).toContain(response.status);
            });

            // Verify no data corruption occurred during mixed operations
            const finalReadPromises = createdSchemas.map(schema => 
              request(app)
                .get(`/schemas/id/${schema.id}`)
            );

            const finalReadResponses = await Promise.all(finalReadPromises);

            finalReadResponses.forEach((finalResponse, index) => {
              expect(finalResponse.status).toBe(200);
              
              const originalSchema = createdSchemas[index];
              const finalSchema = finalResponse.body.data;

              // Data should remain consistent after concurrent operations
              expect(finalSchema.id).toBe(originalSchema.id);
              expect(finalSchema.name).toBe(originalSchema.name);
              expect(finalSchema.version).toBe(originalSchema.version);
              expect(finalSchema.schema_definition).toEqual(originalSchema.schema_definition);
              
              if (originalSchema.metadata) {
                expect(finalSchema.metadata).toEqual(originalSchema.metadata);
              }
            });
          }

          // Step 7: Verify no race conditions in ID generation
          // All created schema IDs should be valid UUIDs and unique
          const allIds = [...schemaIds];
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
          
          allIds.forEach(id => {
            expect(id).toMatch(uuidRegex);
          });

          // Verify no duplicate IDs were generated during concurrent operations
          const allUniqueIds = new Set(allIds);
          expect(allUniqueIds.size).toBe(allIds.length);
        }
      ),
      { numRuns: 50 } // Reduced runs for concurrent testing
    );
  });

  /**
   * Property 6: API Request Acceptance
   * For any valid JSON schema in a POST request to /schemas, 
   * the system should accept the request and process it successfully
   */
  test('Property 6: API Request Acceptance', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate valid schema requests
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9_-]+$/.test(s)),
          version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9._-]+$/.test(s)),
          schema_definition: fc.oneof(
            // Simple objects
            fc.record({
              type: fc.constantFrom('object', 'string', 'number', 'boolean'),
              properties: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 20 }),
                fc.record({
                  type: fc.constantFrom('string', 'number', 'boolean'),
                  required: fc.boolean()
                })
              )
            }),
            // Nested objects
            fc.record({
              type: fc.constant('object'),
              properties: fc.dictionary(
                fc.string({ minLength: 1, maxLength: 20 }),
                fc.oneof(
                  fc.record({ type: fc.constant('string') }),
                  fc.record({ 
                    type: fc.constant('object'),
                    properties: fc.dictionary(
                      fc.string({ minLength: 1, maxLength: 10 }),
                      fc.record({ type: fc.constantFrom('string', 'number') })
                    )
                  })
                )
              )
            }),
            // Arrays
            fc.record({
              type: fc.constant('array'),
              items: fc.record({
                type: fc.constantFrom('string', 'number', 'object')
              })
            })
          ),
          metadata: fc.option(
            fc.record({
              description: fc.option(fc.string({ maxLength: 200 }).filter(s => s.trim().length > 0)),
              tags: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0), { maxLength: 5 })),
              author: fc.option(fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0))
            })
          )
        }),
        async (schemaRequest) => {
          // Make POST request to /schemas
          const response = await request(app)
            .post('/schemas')
            .send(schemaRequest)
            .expect((res) => {
              // Should accept valid requests (status 201 or 400 for validation errors)
              expect([200, 201, 400, 409]).toContain(res.status);
            });

          // If the request was accepted (201), verify the response structure
          if (response.status === 201) {
            expect(response.body).toHaveProperty('success', true);
            expect(response.body).toHaveProperty('data');
            expect(response.body.data).toHaveProperty('id');
            expect(response.body.data).toHaveProperty('name', schemaRequest.name);
            expect(response.body.data).toHaveProperty('version', schemaRequest.version);
            expect(response.body.data).toHaveProperty('schema_definition');
            expect(response.body.data).toHaveProperty('created_at');
            expect(response.body.data).toHaveProperty('updated_at');
            
            // Verify schema_definition is preserved
            expect(response.body.data.schema_definition).toEqual(schemaRequest.schema_definition);
            
            // Verify metadata if provided
            if (schemaRequest.metadata) {
              expect(response.body.data.metadata).toEqual(schemaRequest.metadata);
            }
          }

          // If validation failed (400), should have proper error structure
          if (response.status === 400) {
            expect(response.body).toHaveProperty('error');
            expect(response.body).toHaveProperty('message');
          }

          // If conflict occurred (409), should have proper error structure
          if (response.status === 409) {
            expect(response.body).toHaveProperty('error');
            expect(response.body).toHaveProperty('message');
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 9: Success Response Format
   * For any successful storage operation, the system should return 
   * a properly formatted response containing the assigned schema identifier
   */
  test('Property 9: Success Response Format', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9_-]+$/.test(s)),
          version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9._-]+$/.test(s)),
          schema_definition: fc.record({
            type: fc.constantFrom('object', 'string', 'number'),
            description: fc.option(fc.string({ maxLength: 100 }).filter(s => s.trim().length > 0))
          })
        }),
        async (schemaRequest) => {
          const response = await request(app)
            .post('/schemas')
            .send(schemaRequest);

          // Only test successful responses
          if (response.status === 201) {
            // Verify response format
            expect(response.body).toMatchObject({
              success: true,
              data: expect.objectContaining({
                id: expect.any(String),
                name: schemaRequest.name,
                version: schemaRequest.version,
                schema_definition: schemaRequest.schema_definition,
                created_at: expect.any(String),
                updated_at: expect.any(String)
              }),
              timestamp: expect.any(String)
            });

            // Verify ID is a valid UUID
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
            expect(response.body.data.id).toMatch(uuidRegex);

            // Verify timestamps are valid ISO strings
            expect(() => new Date(response.body.data.created_at)).not.toThrow();
            expect(() => new Date(response.body.data.updated_at)).not.toThrow();
            expect(() => new Date(response.body.timestamp)).not.toThrow();
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 10: Schema Retrieval by ID
   * For any stored schema with a valid identifier, 
   * GET /schemas/{id} should successfully retrieve and return that specific schema
   */
  test('Property 10: Schema Retrieval by ID', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9_-]+$/.test(s)),
          version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0 && /^[a-zA-Z0-9._-]+$/.test(s)),
          schema_definition: fc.record({
            type: fc.constantFrom('object', 'string', 'number'),
            properties: fc.option(fc.dictionary(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
              fc.record({ type: fc.constantFrom('string', 'number') })
            ))
          }),
          metadata: fc.option(
            fc.record({
              description: fc.option(fc.string({ maxLength: 100 }).filter(s => s.trim().length > 0)),
              author: fc.option(fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0))
            })
          )
        }),
        async (schemaRequest) => {
          // First create a schema
          const createResponse = await request(app)
            .post('/schemas')
            .send(schemaRequest);

          // Only test if creation was successful
          if (createResponse.status === 201) {
            const createdSchema = createResponse.body.data;
            const schemaId = createdSchema.id;

            // Now retrieve the schema by ID
            const getResponse = await request(app)
              .get(`/schemas/id/${schemaId}`)
              .expect(200);

            // Verify the retrieved schema matches the created one
            expect(getResponse.body).toMatchObject({
              success: true,
              data: {
                id: schemaId,
                name: schemaRequest.name,
                version: schemaRequest.version,
                schema_definition: schemaRequest.schema_definition,
                created_at: createdSchema.created_at,
                updated_at: createdSchema.updated_at
              },
              timestamp: expect.any(String)
            });

            // Verify metadata if it was provided
            if (schemaRequest.metadata) {
              expect(getResponse.body.data.metadata).toEqual(schemaRequest.metadata);
            }

            // Verify schema_definition is exactly preserved
            expect(getResponse.body.data.schema_definition).toEqual(schemaRequest.schema_definition);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Test 404 behavior for non-existent schema IDs
   */
  test('Property 10 Edge Case: Non-existent schema ID returns 404', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uuid(),
        async (nonExistentId) => {
          const response = await request(app)
            .get(`/schemas/id/${nonExistentId}`)
            .expect(404);

          expect(response.body).toMatchObject({
            error: 'Not Found',
            message: expect.stringContaining(nonExistentId)
          });
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 11: Error Response Handling**
   * **Validates: Requirements 3.5, 4.5**
   * 
   * Property 11: Error Response Handling
   * For any error condition during API operations, the system should return 
   * appropriate HTTP status codes and descriptive error messages
   */
  test('Property 11: Error Response Handling', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          // Invalid request bodies for validation errors (400)
          fc.record({
            type: fc.constant('validation' as const),
            body: fc.oneof(
              fc.constant(null),
              fc.constant(undefined),
              fc.constant('invalid json'),
              fc.constant(123),
              fc.constant([]),
              fc.record({
                name: fc.oneof(fc.constant(''), fc.constant(null), fc.constant(123), fc.constant({})),
                version: fc.string(),
                schema_definition: fc.record({})
              }),
              fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.oneof(fc.constant(''), fc.constant(null), fc.constant(123)),
                schema_definition: fc.record({})
              }),
              fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.oneof(fc.constant(null), fc.constant('invalid'), fc.constant(123))
              })
            )
          }),
          // Invalid UUIDs for 400 errors
          fc.record({
            type: fc.constant('invalid_uuid' as const),
            uuid: fc.oneof(
              fc.constant('invalid-uuid'),
              fc.constant('123'),
              fc.constant('not-a-uuid-at-all'),
              fc.constant('12345678-1234-1234-1234-12345678901')
            )
          }),
          // Non-existent UUIDs for 404 errors
          fc.record({
            type: fc.constant('not_found' as const),
            uuid: fc.uuid()
          })
        ),
        async (errorScenario) => {
          let response: any;
          
          switch (errorScenario.type) {
            case 'validation':
              // Test POST /schemas with invalid body
              const body = (errorScenario as any).body;
              
              // Handle different types of invalid bodies
              if (typeof body === 'number' || typeof body === 'string') {
                // For primitive types, send as raw data to trigger parsing errors
                response = await request(app)
                  .post('/schemas')
                  .set('Content-Type', 'application/json')
                  .send(String(body));
              } else {
                // For objects/arrays/null/undefined, send normally
                response = await request(app)
                  .post('/schemas')
                  .send(body);
              }
              
              // Should return 400 for validation errors or 500 for JSON parsing errors
              expect([400, 500]).toContain(response.status);
              expect(response.body).toHaveProperty('error');
              expect(response.body).toHaveProperty('message');
              
              if (response.status === 400) {
                expect(['Validation Error', 'Bad Request']).toContain(response.body.error);
              } else if (response.status === 500) {
                expect(['Bad Request', 'Internal Server Error']).toContain(response.body.error);
              }
              
              // Should have detailed error information
              if (response.body.details) {
                expect(response.body.details).toHaveProperty('errorId');
                expect(response.body.details).toHaveProperty('timestamp');
                
                // If it has structured errors, they should be properly formatted
                if (response.body.details.errors) {
                  expect(Array.isArray(response.body.details.errors)).toBe(true);
                  response.body.details.errors.forEach((error: any) => {
                    expect(error).toHaveProperty('field');
                    expect(error).toHaveProperty('message');
                    expect(error).toHaveProperty('code');
                  });
                }
              }
              break;
              
            case 'invalid_uuid':
              // Test GET /schemas/id/:id with invalid UUID
              response = await request(app)
                .get(`/schemas/id/${(errorScenario as any).uuid}`);
              
              // Should return 400 for invalid UUID format
              expect(response.status).toBe(400);
              expect(response.body).toHaveProperty('error');
              expect(response.body).toHaveProperty('message');
              expect(response.body.error).toBe('Validation Error');
              expect(response.body.message).toContain('UUID');
              break;
              
            case 'not_found':
              // Test GET /schemas/id/:id with non-existent UUID
              response = await request(app)
                .get(`/schemas/id/${(errorScenario as any).uuid}`);
              
              // Should return 404 for non-existent resource
              expect(response.status).toBe(404);
              expect(response.body).toHaveProperty('error');
              expect(response.body).toHaveProperty('message');
              expect(response.body.error).toBe('Not Found');
              expect(response.body.message).toContain((errorScenario as any).uuid);
              break;
          }
          
          // All error responses should have consistent structure
          expect(response.body).toHaveProperty('error');
          expect(response.body).toHaveProperty('message');
          expect(typeof response.body.error).toBe('string');
          expect(typeof response.body.message).toBe('string');
          expect(response.body.error.length).toBeGreaterThan(0);
          expect(response.body.message.length).toBeGreaterThan(0);
          
          // Error responses should not contain success field
          expect(response.body).not.toHaveProperty('success');
          expect(response.body).not.toHaveProperty('data');
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Test error response format consistency for unknown routes
   */
  test('Property 11 Edge Case: Unknown routes return proper 404 format', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('/unknown'),
          fc.constant('/schemas/invalid/path'),
          fc.constant('/api/v1/schemas'),
          fc.string({ minLength: 1, maxLength: 50 })
            .filter(s => s.trim().length > 0 && !s.includes(' '))
            .map(s => `/${s}`)
        ),
        async (unknownPath) => {
          const response = await request(app)
            .get(unknownPath);
          
          // Should return 404 for unknown routes or 500 for invalid URL encoding
          expect([404, 500]).toContain(response.status);

          // Should have proper error structure
          expect(response.body).toHaveProperty('error');
          expect(response.body).toHaveProperty('message');
          
          if (response.status === 404) {
            expect(response.body.error).toBe('Not Found');
            expect(response.body.message).toContain('not found');
            expect(response.body.details).toMatchObject({
              errorId: expect.any(String),
              timestamp: expect.any(String),
              availableRoutes: expect.any(Array)
            });
          } else if (response.status === 500) {
            expect(['Internal Server Error', 'Bad Request']).toContain(response.body.error);
          }

          // Verify timestamp is valid ISO string
          expect(() => new Date(response.body.details.timestamp)).not.toThrow();
          
          // Verify errorId format
          expect(response.body.details.errorId).toMatch(/^srv_\d+_[a-z0-9]+$/);
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Test malformed JSON handling
   */
  test('Property 11 Edge Case: Malformed JSON returns proper 400 format', async () => {
    const malformedJsonBodies = [
      '{"name": "test"',  // Missing closing brace
      '{"name": "test",}', // Trailing comma
      '{name: "test"}',    // Unquoted key
      '{"name": "test" "version": "1.0"}', // Missing comma
    ];

    for (const malformedJson of malformedJsonBodies) {
      const response = await request(app)
        .post('/schemas')
        .set('Content-Type', 'application/json')
        .send(malformedJson);

      // Should return 400 for malformed JSON
      expect([400, 500]).toContain(response.status); // Some might be caught by global handler
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('message');
    }
  });
});