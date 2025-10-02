import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class CdkAppStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '1759417339943';

    // DynamoDB table for product specifications
    const productTable = new dynamodb.Table(this, `ProductSpecifications-${suffix}`, {
      tableName: `ProductSpecifications-${suffix}`,
      partitionKey: {
        name: 'productId',
        type: dynamodb.AttributeType.STRING
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    // Lambda function to get all products
    const getProductsFunction = new lambda.Function(this, `GetProductsFunction-${suffix}`, {
      functionName: `GetProductsFunction-${suffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, ScanCommand } = require('@aws-sdk/lib-dynamodb');

        const client = new DynamoDBClient({});
        const docClient = DynamoDBDocumentClient.from(client);

        exports.handler = async (event) => {
          try {
            const command = new ScanCommand({
              TableName: process.env.TABLE_NAME
            });
            
            const result = await docClient.send(command);
            
            return {
              statusCode: 200,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
              },
              body: JSON.stringify({
                products: result.Items || [],
                count: result.Count || 0
              })
            };
          } catch (error) {
            console.error('Error:', error);
            return {
              statusCode: 500,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
              },
              body: JSON.stringify({ error: 'Internal server error' })
            };
          }
        };
      `),
      environment: {
        TABLE_NAME: productTable.tableName
      }
    });

    // Lambda function to get product by ID
    const getProductByIdFunction = new lambda.Function(this, `GetProductByIdFunction-${suffix}`, {
      functionName: `GetProductByIdFunction-${suffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, GetCommand } = require('@aws-sdk/lib-dynamodb');

        const client = new DynamoDBClient({});
        const docClient = DynamoDBDocumentClient.from(client);

        exports.handler = async (event) => {
          try {
            const productId = event.pathParameters?.id;
            
            if (!productId) {
              return {
                statusCode: 400,
                headers: {
                  'Content-Type': 'application/json',
                  'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({ error: 'Product ID is required' })
              };
            }

            const command = new GetCommand({
              TableName: process.env.TABLE_NAME,
              Key: { productId }
            });
            
            const result = await docClient.send(command);
            
            if (!result.Item) {
              return {
                statusCode: 404,
                headers: {
                  'Content-Type': 'application/json',
                  'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({ error: 'Product not found' })
              };
            }
            
            return {
              statusCode: 200,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
              },
              body: JSON.stringify(result.Item)
            };
          } catch (error) {
            console.error('Error:', error);
            return {
              statusCode: 500,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
              },
              body: JSON.stringify({ error: 'Internal server error' })
            };
          }
        };
      `),
      environment: {
        TABLE_NAME: productTable.tableName
      }
    });

    // Lambda function to populate sample data
    const populateSampleDataFunction = new lambda.Function(this, `PopulateSampleDataFunction-${suffix}`, {
      functionName: `PopulateSampleDataFunction-${suffix}`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      timeout: cdk.Duration.minutes(5),
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, BatchWriteCommand } = require('@aws-sdk/lib-dynamodb');

        const client = new DynamoDBClient({});
        const docClient = DynamoDBDocumentClient.from(client);

        const sampleProducts = [
          {
            productId: 'prod-001',
            name: 'iPhone 15 Pro',
            category: 'Electronics',
            brand: 'Apple',
            specifications: {
              display: '6.1-inch Super Retina XDR',
              processor: 'A17 Pro chip',
              storage: '256GB',
              camera: '48MP Main camera',
              color: 'Natural Titanium'
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-002',
            name: 'MacBook Pro 14-inch',
            category: 'Electronics',
            brand: 'Apple',
            specifications: {
              processor: 'M3 Pro chip',
              memory: '18GB unified memory',
              storage: '512GB SSD',
              display: '14.2-inch Liquid Retina XDR',
              ports: '3x Thunderbolt 4, HDMI, SDXC'
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-003',
            name: 'Classic Cotton T-Shirt',
            category: 'Clothing',
            brand: 'BasicWear',
            specifications: {
              material: '100% Cotton',
              fit: 'Regular',
              sizes: ['S', 'M', 'L', 'XL'],
              colors: ['White', 'Black', 'Navy', 'Gray'],
              care: 'Machine wash cold'
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-004',
            name: 'Running Shoes',
            category: 'Clothing',
            brand: 'SportMax',
            specifications: {
              type: 'Running',
              material: 'Mesh upper with rubber sole',
              sizes: ['7', '8', '9', '10', '11', '12'],
              features: ['Breathable', 'Lightweight', 'Cushioned'],
              colors: ['Black/White', 'Blue/Gray', 'Red/Black']
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-005',
            name: 'Modern Coffee Table',
            category: 'Home & Garden',
            brand: 'HomeStyle',
            specifications: {
              material: 'Oak wood with metal legs',
              dimensions: '120cm x 60cm x 45cm',
              weight: '25kg',
              finish: 'Natural oak stain',
              assembly: 'Required'
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-006',
            name: 'Smart Air Purifier',
            category: 'Home & Garden',
            brand: 'CleanAir',
            specifications: {
              coverage: 'Up to 500 sq ft',
              filtration: 'HEPA + Carbon filter',
              connectivity: 'Wi-Fi enabled',
              features: ['App control', 'Air quality sensor', 'Timer'],
              power: '45W'
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-007',
            name: 'JavaScript: The Definitive Guide',
            category: 'Books',
            brand: 'TechBooks',
            specifications: {
              author: 'David Flanagan',
              pages: 1096,
              edition: '7th Edition',
              publisher: "O'Reilly Media",
              isbn: '978-1491952023',
              format: ['Paperback', 'Kindle', 'PDF']
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            productId: 'prod-008',
            name: 'The Great Gatsby',
            category: 'Books',
            brand: 'ClassicLit',
            specifications: {
              author: 'F. Scott Fitzgerald',
              pages: 180,
              genre: 'Classic Fiction',
              publisher: 'Scribner',
              isbn: '978-0743273565',
              format: ['Hardcover', 'Paperback', 'Kindle']
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        ];

        exports.handler = async (event) => {
          try {
            const chunks = [];
            for (let i = 0; i < sampleProducts.length; i += 25) {
              chunks.push(sampleProducts.slice(i, i + 25));
            }

            for (const chunk of chunks) {
              const putRequests = chunk.map(product => ({
                PutRequest: {
                  Item: product
                }
              }));

              const command = new BatchWriteCommand({
                RequestItems: {
                  [process.env.TABLE_NAME]: putRequests
                }
              });

              await docClient.send(command);
            }

            return {
              statusCode: 200,
              body: JSON.stringify({
                message: 'Sample data populated successfully',
                count: sampleProducts.length
              })
            };
          } catch (error) {
            console.error('Error:', error);
            return {
              statusCode: 500,
              body: JSON.stringify({ error: 'Failed to populate sample data' })
            };
          }
        };
      `),
      environment: {
        TABLE_NAME: productTable.tableName
      }
    });

    // Grant DynamoDB permissions to Lambda functions
    productTable.grantReadData(getProductsFunction);
    productTable.grantReadData(getProductByIdFunction);
    productTable.grantWriteData(populateSampleDataFunction);

    // API Gateway
    const api = new apigateway.RestApi(this, `ProductSpecsApi-${suffix}`, {
      restApiName: `ProductSpecsApi-${suffix}`,
      description: 'API for accessing product specifications',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'X-Amz-Date', 'Authorization', 'X-Api-Key']
      }
    });

    // API Gateway resources and methods
    const productsResource = api.root.addResource('products');
    
    // GET /products
    productsResource.addMethod('GET', new apigateway.LambdaIntegration(getProductsFunction));
    
    // GET /products/{id}
    const productByIdResource = productsResource.addResource('{id}');
    productByIdResource.addMethod('GET', new apigateway.LambdaIntegration(getProductByIdFunction));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL'
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: productTable.tableName,
      description: 'DynamoDB Table Name'
    });

    new cdk.CfnOutput(this, 'PopulateFunctionName', {
      value: populateSampleDataFunction.functionName,
      description: 'Function to populate sample data'
    });
  }
}
