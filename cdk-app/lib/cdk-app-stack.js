"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CdkAppStack = void 0;
const cdk = __importStar(require("aws-cdk-lib"));
const dynamodb = __importStar(require("aws-cdk-lib/aws-dynamodb"));
const lambda = __importStar(require("aws-cdk-lib/aws-lambda"));
const apigateway = __importStar(require("aws-cdk-lib/aws-apigateway"));
class CdkAppStack extends cdk.Stack {
    constructor(scope, id, props) {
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
exports.CdkAppStack = CdkAppStack;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY2RrLWFwcC1zdGFjay5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbImNkay1hcHAtc3RhY2sudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSxpREFBbUM7QUFDbkMsbUVBQXFEO0FBQ3JELCtEQUFpRDtBQUNqRCx1RUFBeUQ7QUFJekQsTUFBYSxXQUFZLFNBQVEsR0FBRyxDQUFDLEtBQUs7SUFDeEMsWUFBWSxLQUFnQixFQUFFLEVBQVUsRUFBRSxLQUFzQjtRQUM5RCxLQUFLLENBQUMsS0FBSyxFQUFFLEVBQUUsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUV4QixNQUFNLE1BQU0sR0FBRyxlQUFlLENBQUM7UUFFL0IsNENBQTRDO1FBQzVDLE1BQU0sWUFBWSxHQUFHLElBQUksUUFBUSxDQUFDLEtBQUssQ0FBQyxJQUFJLEVBQUUseUJBQXlCLE1BQU0sRUFBRSxFQUFFO1lBQy9FLFNBQVMsRUFBRSx5QkFBeUIsTUFBTSxFQUFFO1lBQzVDLFlBQVksRUFBRTtnQkFDWixJQUFJLEVBQUUsV0FBVztnQkFDakIsSUFBSSxFQUFFLFFBQVEsQ0FBQyxhQUFhLENBQUMsTUFBTTthQUNwQztZQUNELFdBQVcsRUFBRSxRQUFRLENBQUMsV0FBVyxDQUFDLGVBQWU7WUFDakQsYUFBYSxFQUFFLEdBQUcsQ0FBQyxhQUFhLENBQUMsT0FBTztTQUN6QyxDQUFDLENBQUM7UUFFSCxzQ0FBc0M7UUFDdEMsTUFBTSxtQkFBbUIsR0FBRyxJQUFJLE1BQU0sQ0FBQyxRQUFRLENBQUMsSUFBSSxFQUFFLHVCQUF1QixNQUFNLEVBQUUsRUFBRTtZQUNyRixZQUFZLEVBQUUsdUJBQXVCLE1BQU0sRUFBRTtZQUM3QyxPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLE9BQU8sRUFBRSxlQUFlO1lBQ3hCLElBQUksRUFBRSxNQUFNLENBQUMsSUFBSSxDQUFDLFVBQVUsQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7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Q0FBQyxDQUFDLENBQUM7UUFFL0YsVUFBVTtRQUNWLElBQUksR0FBRyxDQUFDLFNBQVMsQ0FBQyxJQUFJLEVBQUUsUUFBUSxFQUFFO1lBQ2hDLEtBQUssRUFBRSxHQUFHLENBQUMsR0FBRztZQUNkLFdBQVcsRUFBRSxpQkFBaUI7U0FDL0IsQ0FBQyxDQUFDO1FBRUgsSUFBSSxHQUFHLENBQUMsU0FBUyxDQUFDLElBQUksRUFBRSxXQUFXLEVBQUU7WUFDbkMsS0FBSyxFQUFFLFlBQVksQ0FBQyxTQUFTO1lBQzdCLFdBQVcsRUFBRSxxQkFBcUI7U0FDbkMsQ0FBQyxDQUFDO1FBRUgsSUFBSSxHQUFHLENBQUMsU0FBUyxDQUFDLElBQUksRUFBRSxzQkFBc0IsRUFBRTtZQUM5QyxLQUFLLEVBQUUsMEJBQTBCLENBQUMsWUFBWTtZQUM5QyxXQUFXLEVBQUUsa0NBQWtDO1NBQ2hELENBQUMsQ0FBQztJQUNMLENBQUM7Q0FDRjtBQXpXRCxrQ0F5V0MiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBjZGsgZnJvbSAnYXdzLWNkay1saWInO1xuaW1wb3J0ICogYXMgZHluYW1vZGIgZnJvbSAnYXdzLWNkay1saWIvYXdzLWR5bmFtb2RiJztcbmltcG9ydCAqIGFzIGxhbWJkYSBmcm9tICdhd3MtY2RrLWxpYi9hd3MtbGFtYmRhJztcbmltcG9ydCAqIGFzIGFwaWdhdGV3YXkgZnJvbSAnYXdzLWNkay1saWIvYXdzLWFwaWdhdGV3YXknO1xuaW1wb3J0ICogYXMgaWFtIGZyb20gJ2F3cy1jZGstbGliL2F3cy1pYW0nO1xuaW1wb3J0IHsgQ29uc3RydWN0IH0gZnJvbSAnY29uc3RydWN0cyc7XG5cbmV4cG9ydCBjbGFzcyBDZGtBcHBTdGFjayBleHRlbmRzIGNkay5TdGFjayB7XG4gIGNvbnN0cnVjdG9yKHNjb3BlOiBDb25zdHJ1Y3QsIGlkOiBzdHJpbmcsIHByb3BzPzogY2RrLlN0YWNrUHJvcHMpIHtcbiAgICBzdXBlcihzY29wZSwgaWQsIHByb3BzKTtcblxuICAgIGNvbnN0IHN1ZmZpeCA9ICcxNzU5NDE3MzM5OTQzJztcblxuICAgIC8vIER5bmFtb0RCIHRhYmxlIGZvciBwcm9kdWN0IHNwZWNpZmljYXRpb25zXG4gICAgY29uc3QgcHJvZHVjdFRhYmxlID0gbmV3IGR5bmFtb2RiLlRhYmxlKHRoaXMsIGBQcm9kdWN0U3BlY2lmaWNhdGlvbnMtJHtzdWZmaXh9YCwge1xuICAgICAgdGFibGVOYW1lOiBgUHJvZHVjdFNwZWNpZmljYXRpb25zLSR7c3VmZml4fWAsXG4gICAgICBwYXJ0aXRpb25LZXk6IHtcbiAgICAgICAgbmFtZTogJ3Byb2R1Y3RJZCcsXG4gICAgICAgIHR5cGU6IGR5bmFtb2RiLkF0dHJpYnV0ZVR5cGUuU1RSSU5HXG4gICAgICB9LFxuICAgICAgYmlsbGluZ01vZGU6IGR5bmFtb2RiLkJpbGxpbmdNb2RlLlBBWV9QRVJfUkVRVUVTVCxcbiAgICAgIHJlbW92YWxQb2xpY3k6IGNkay5SZW1vdmFsUG9saWN5LkRFU1RST1lcbiAgICB9KTtcblxuICAgIC8vIExhbWJkYSBmdW5jdGlvbiB0byBnZXQgYWxsIHByb2R1Y3RzXG4gICAgY29uc3QgZ2V0UHJvZHVjdHNGdW5jdGlvbiA9IG5ldyBsYW1iZGEuRnVuY3Rpb24odGhpcywgYEdldFByb2R1Y3RzRnVuY3Rpb24tJHtzdWZmaXh9YCwge1xuICAgICAgZnVuY3Rpb25OYW1lOiBgR2V0UHJvZHVjdHNGdW5jdGlvbi0ke3N1ZmZpeH1gLFxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXG4gICAgICBoYW5kbGVyOiAnaW5kZXguaGFuZGxlcicsXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tSW5saW5lKGBcbiAgICAgICAgY29uc3QgeyBEeW5hbW9EQkNsaWVudCB9ID0gcmVxdWlyZSgnQGF3cy1zZGsvY2xpZW50LWR5bmFtb2RiJyk7XG4gICAgICAgIGNvbnN0IHsgRHluYW1vREJEb2N1bWVudENsaWVudCwgU2NhbkNvbW1hbmQgfSA9IHJlcXVpcmUoJ0Bhd3Mtc2RrL2xpYi1keW5hbW9kYicpO1xuXG4gICAgICAgIGNvbnN0IGNsaWVudCA9IG5ldyBEeW5hbW9EQkNsaWVudCh7fSk7XG4gICAgICAgIGNvbnN0IGRvY0NsaWVudCA9IER5bmFtb0RCRG9jdW1lbnRDbGllbnQuZnJvbShjbGllbnQpO1xuXG4gICAgICAgIGV4cG9ydHMuaGFuZGxlciA9IGFzeW5jIChldmVudCkgPT4ge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBjb21tYW5kID0gbmV3IFNjYW5Db21tYW5kKHtcbiAgICAgICAgICAgICAgVGFibGVOYW1lOiBwcm9jZXNzLmVudi5UQUJMRV9OQU1FXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgZG9jQ2xpZW50LnNlbmQoY29tbWFuZCk7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgIHN0YXR1c0NvZGU6IDIwMCxcbiAgICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAgICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsXG4gICAgICAgICAgICAgICAgJ0FjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbic6ICcqJ1xuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7XG4gICAgICAgICAgICAgICAgcHJvZHVjdHM6IHJlc3VsdC5JdGVtcyB8fCBbXSxcbiAgICAgICAgICAgICAgICBjb3VudDogcmVzdWx0LkNvdW50IHx8IDBcbiAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0Vycm9yOicsIGVycm9yKTtcbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgIHN0YXR1c0NvZGU6IDUwMCxcbiAgICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAgICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsXG4gICAgICAgICAgICAgICAgJ0FjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbic6ICcqJ1xuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IGVycm9yOiAnSW50ZXJuYWwgc2VydmVyIGVycm9yJyB9KVxuICAgICAgICAgICAgfTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICBgKSxcbiAgICAgIGVudmlyb25tZW50OiB7XG4gICAgICAgIFRBQkxFX05BTUU6IHByb2R1Y3RUYWJsZS50YWJsZU5hbWVcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIExhbWJkYSBmdW5jdGlvbiB0byBnZXQgcHJvZHVjdCBieSBJRFxuICAgIGNvbnN0IGdldFByb2R1Y3RCeUlkRnVuY3Rpb24gPSBuZXcgbGFtYmRhLkZ1bmN0aW9uKHRoaXMsIGBHZXRQcm9kdWN0QnlJZEZ1bmN0aW9uLSR7c3VmZml4fWAsIHtcbiAgICAgIGZ1bmN0aW9uTmFtZTogYEdldFByb2R1Y3RCeUlkRnVuY3Rpb24tJHtzdWZmaXh9YCxcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxuICAgICAgaGFuZGxlcjogJ2luZGV4LmhhbmRsZXInLFxuICAgICAgY29kZTogbGFtYmRhLkNvZGUuZnJvbUlubGluZShgXG4gICAgICAgIGNvbnN0IHsgRHluYW1vREJDbGllbnQgfSA9IHJlcXVpcmUoJ0Bhd3Mtc2RrL2NsaWVudC1keW5hbW9kYicpO1xuICAgICAgICBjb25zdCB7IER5bmFtb0RCRG9jdW1lbnRDbGllbnQsIEdldENvbW1hbmQgfSA9IHJlcXVpcmUoJ0Bhd3Mtc2RrL2xpYi1keW5hbW9kYicpO1xuXG4gICAgICAgIGNvbnN0IGNsaWVudCA9IG5ldyBEeW5hbW9EQkNsaWVudCh7fSk7XG4gICAgICAgIGNvbnN0IGRvY0NsaWVudCA9IER5bmFtb0RCRG9jdW1lbnRDbGllbnQuZnJvbShjbGllbnQpO1xuXG4gICAgICAgIGV4cG9ydHMuaGFuZGxlciA9IGFzeW5jIChldmVudCkgPT4ge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBwcm9kdWN0SWQgPSBldmVudC5wYXRoUGFyYW1ldGVycz8uaWQ7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIGlmICghcHJvZHVjdElkKSB7XG4gICAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgICAgc3RhdHVzQ29kZTogNDAwLFxuICAgICAgICAgICAgICAgIGhlYWRlcnM6IHtcbiAgICAgICAgICAgICAgICAgICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsXG4gICAgICAgICAgICAgICAgICAnQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luJzogJyonXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IGVycm9yOiAnUHJvZHVjdCBJRCBpcyByZXF1aXJlZCcgfSlcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgY29tbWFuZCA9IG5ldyBHZXRDb21tYW5kKHtcbiAgICAgICAgICAgICAgVGFibGVOYW1lOiBwcm9jZXNzLmVudi5UQUJMRV9OQU1FLFxuICAgICAgICAgICAgICBLZXk6IHsgcHJvZHVjdElkIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBkb2NDbGllbnQuc2VuZChjb21tYW5kKTtcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgaWYgKCFyZXN1bHQuSXRlbSkge1xuICAgICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICAgIHN0YXR1c0NvZGU6IDQwNCxcbiAgICAgICAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAgICAgICAnQ29udGVudC1UeXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nLFxuICAgICAgICAgICAgICAgICAgJ0FjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbic6ICcqJ1xuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBlcnJvcjogJ1Byb2R1Y3Qgbm90IGZvdW5kJyB9KVxuICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgXG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICBzdGF0dXNDb2RlOiAyMDAsXG4gICAgICAgICAgICAgIGhlYWRlcnM6IHtcbiAgICAgICAgICAgICAgICAnQ29udGVudC1UeXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nLFxuICAgICAgICAgICAgICAgICdBY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4nOiAnKidcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkocmVzdWx0Lkl0ZW0pXG4gICAgICAgICAgICB9O1xuICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdFcnJvcjonLCBlcnJvcik7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICBzdGF0dXNDb2RlOiA1MDAsXG4gICAgICAgICAgICAgIGhlYWRlcnM6IHtcbiAgICAgICAgICAgICAgICAnQ29udGVudC1UeXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nLFxuICAgICAgICAgICAgICAgICdBY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4nOiAnKidcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBlcnJvcjogJ0ludGVybmFsIHNlcnZlciBlcnJvcicgfSlcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuICAgICAgYCksXG4gICAgICBlbnZpcm9ubWVudDoge1xuICAgICAgICBUQUJMRV9OQU1FOiBwcm9kdWN0VGFibGUudGFibGVOYW1lXG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBMYW1iZGEgZnVuY3Rpb24gdG8gcG9wdWxhdGUgc2FtcGxlIGRhdGFcbiAgICBjb25zdCBwb3B1bGF0ZVNhbXBsZURhdGFGdW5jdGlvbiA9IG5ldyBsYW1iZGEuRnVuY3Rpb24odGhpcywgYFBvcHVsYXRlU2FtcGxlRGF0YUZ1bmN0aW9uLSR7c3VmZml4fWAsIHtcbiAgICAgIGZ1bmN0aW9uTmFtZTogYFBvcHVsYXRlU2FtcGxlRGF0YUZ1bmN0aW9uLSR7c3VmZml4fWAsXG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMThfWCxcbiAgICAgIGhhbmRsZXI6ICdpbmRleC5oYW5kbGVyJyxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDUpLFxuICAgICAgY29kZTogbGFtYmRhLkNvZGUuZnJvbUlubGluZShgXG4gICAgICAgIGNvbnN0IHsgRHluYW1vREJDbGllbnQgfSA9IHJlcXVpcmUoJ0Bhd3Mtc2RrL2NsaWVudC1keW5hbW9kYicpO1xuICAgICAgICBjb25zdCB7IER5bmFtb0RCRG9jdW1lbnRDbGllbnQsIEJhdGNoV3JpdGVDb21tYW5kIH0gPSByZXF1aXJlKCdAYXdzLXNkay9saWItZHluYW1vZGInKTtcblxuICAgICAgICBjb25zdCBjbGllbnQgPSBuZXcgRHluYW1vREJDbGllbnQoe30pO1xuICAgICAgICBjb25zdCBkb2NDbGllbnQgPSBEeW5hbW9EQkRvY3VtZW50Q2xpZW50LmZyb20oY2xpZW50KTtcblxuICAgICAgICBjb25zdCBzYW1wbGVQcm9kdWN0cyA9IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBwcm9kdWN0SWQ6ICdwcm9kLTAwMScsXG4gICAgICAgICAgICBuYW1lOiAnaVBob25lIDE1IFBybycsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ0VsZWN0cm9uaWNzJyxcbiAgICAgICAgICAgIGJyYW5kOiAnQXBwbGUnLFxuICAgICAgICAgICAgc3BlY2lmaWNhdGlvbnM6IHtcbiAgICAgICAgICAgICAgZGlzcGxheTogJzYuMS1pbmNoIFN1cGVyIFJldGluYSBYRFInLFxuICAgICAgICAgICAgICBwcm9jZXNzb3I6ICdBMTcgUHJvIGNoaXAnLFxuICAgICAgICAgICAgICBzdG9yYWdlOiAnMjU2R0InLFxuICAgICAgICAgICAgICBjYW1lcmE6ICc0OE1QIE1haW4gY2FtZXJhJyxcbiAgICAgICAgICAgICAgY29sb3I6ICdOYXR1cmFsIFRpdGFuaXVtJ1xuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgdXBkYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKClcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHByb2R1Y3RJZDogJ3Byb2QtMDAyJyxcbiAgICAgICAgICAgIG5hbWU6ICdNYWNCb29rIFBybyAxNC1pbmNoJyxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnRWxlY3Ryb25pY3MnLFxuICAgICAgICAgICAgYnJhbmQ6ICdBcHBsZScsXG4gICAgICAgICAgICBzcGVjaWZpY2F0aW9uczoge1xuICAgICAgICAgICAgICBwcm9jZXNzb3I6ICdNMyBQcm8gY2hpcCcsXG4gICAgICAgICAgICAgIG1lbW9yeTogJzE4R0IgdW5pZmllZCBtZW1vcnknLFxuICAgICAgICAgICAgICBzdG9yYWdlOiAnNTEyR0IgU1NEJyxcbiAgICAgICAgICAgICAgZGlzcGxheTogJzE0LjItaW5jaCBMaXF1aWQgUmV0aW5hIFhEUicsXG4gICAgICAgICAgICAgIHBvcnRzOiAnM3ggVGh1bmRlcmJvbHQgNCwgSERNSSwgU0RYQydcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBjcmVhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgICAgICAgIHVwZGF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBwcm9kdWN0SWQ6ICdwcm9kLTAwMycsXG4gICAgICAgICAgICBuYW1lOiAnQ2xhc3NpYyBDb3R0b24gVC1TaGlydCcsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ0Nsb3RoaW5nJyxcbiAgICAgICAgICAgIGJyYW5kOiAnQmFzaWNXZWFyJyxcbiAgICAgICAgICAgIHNwZWNpZmljYXRpb25zOiB7XG4gICAgICAgICAgICAgIG1hdGVyaWFsOiAnMTAwJSBDb3R0b24nLFxuICAgICAgICAgICAgICBmaXQ6ICdSZWd1bGFyJyxcbiAgICAgICAgICAgICAgc2l6ZXM6IFsnUycsICdNJywgJ0wnLCAnWEwnXSxcbiAgICAgICAgICAgICAgY29sb3JzOiBbJ1doaXRlJywgJ0JsYWNrJywgJ05hdnknLCAnR3JheSddLFxuICAgICAgICAgICAgICBjYXJlOiAnTWFjaGluZSB3YXNoIGNvbGQnXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgY3JlYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICAgICAgICB1cGRhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKVxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgcHJvZHVjdElkOiAncHJvZC0wMDQnLFxuICAgICAgICAgICAgbmFtZTogJ1J1bm5pbmcgU2hvZXMnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdDbG90aGluZycsXG4gICAgICAgICAgICBicmFuZDogJ1Nwb3J0TWF4JyxcbiAgICAgICAgICAgIHNwZWNpZmljYXRpb25zOiB7XG4gICAgICAgICAgICAgIHR5cGU6ICdSdW5uaW5nJyxcbiAgICAgICAgICAgICAgbWF0ZXJpYWw6ICdNZXNoIHVwcGVyIHdpdGggcnViYmVyIHNvbGUnLFxuICAgICAgICAgICAgICBzaXplczogWyc3JywgJzgnLCAnOScsICcxMCcsICcxMScsICcxMiddLFxuICAgICAgICAgICAgICBmZWF0dXJlczogWydCcmVhdGhhYmxlJywgJ0xpZ2h0d2VpZ2h0JywgJ0N1c2hpb25lZCddLFxuICAgICAgICAgICAgICBjb2xvcnM6IFsnQmxhY2svV2hpdGUnLCAnQmx1ZS9HcmF5JywgJ1JlZC9CbGFjayddXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAgY3JlYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICAgICAgICB1cGRhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKVxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgcHJvZHVjdElkOiAncHJvZC0wMDUnLFxuICAgICAgICAgICAgbmFtZTogJ01vZGVybiBDb2ZmZWUgVGFibGUnLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdIb21lICYgR2FyZGVuJyxcbiAgICAgICAgICAgIGJyYW5kOiAnSG9tZVN0eWxlJyxcbiAgICAgICAgICAgIHNwZWNpZmljYXRpb25zOiB7XG4gICAgICAgICAgICAgIG1hdGVyaWFsOiAnT2FrIHdvb2Qgd2l0aCBtZXRhbCBsZWdzJyxcbiAgICAgICAgICAgICAgZGltZW5zaW9uczogJzEyMGNtIHggNjBjbSB4IDQ1Y20nLFxuICAgICAgICAgICAgICB3ZWlnaHQ6ICcyNWtnJyxcbiAgICAgICAgICAgICAgZmluaXNoOiAnTmF0dXJhbCBvYWsgc3RhaW4nLFxuICAgICAgICAgICAgICBhc3NlbWJseTogJ1JlcXVpcmVkJ1xuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgdXBkYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKClcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHByb2R1Y3RJZDogJ3Byb2QtMDA2JyxcbiAgICAgICAgICAgIG5hbWU6ICdTbWFydCBBaXIgUHVyaWZpZXInLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdIb21lICYgR2FyZGVuJyxcbiAgICAgICAgICAgIGJyYW5kOiAnQ2xlYW5BaXInLFxuICAgICAgICAgICAgc3BlY2lmaWNhdGlvbnM6IHtcbiAgICAgICAgICAgICAgY292ZXJhZ2U6ICdVcCB0byA1MDAgc3EgZnQnLFxuICAgICAgICAgICAgICBmaWx0cmF0aW9uOiAnSEVQQSArIENhcmJvbiBmaWx0ZXInLFxuICAgICAgICAgICAgICBjb25uZWN0aXZpdHk6ICdXaS1GaSBlbmFibGVkJyxcbiAgICAgICAgICAgICAgZmVhdHVyZXM6IFsnQXBwIGNvbnRyb2wnLCAnQWlyIHF1YWxpdHkgc2Vuc29yJywgJ1RpbWVyJ10sXG4gICAgICAgICAgICAgIHBvd2VyOiAnNDVXJ1xuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgdXBkYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKClcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHByb2R1Y3RJZDogJ3Byb2QtMDA3JyxcbiAgICAgICAgICAgIG5hbWU6ICdKYXZhU2NyaXB0OiBUaGUgRGVmaW5pdGl2ZSBHdWlkZScsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ0Jvb2tzJyxcbiAgICAgICAgICAgIGJyYW5kOiAnVGVjaEJvb2tzJyxcbiAgICAgICAgICAgIHNwZWNpZmljYXRpb25zOiB7XG4gICAgICAgICAgICAgIGF1dGhvcjogJ0RhdmlkIEZsYW5hZ2FuJyxcbiAgICAgICAgICAgICAgcGFnZXM6IDEwOTYsXG4gICAgICAgICAgICAgIGVkaXRpb246ICc3dGggRWRpdGlvbicsXG4gICAgICAgICAgICAgIHB1Ymxpc2hlcjogXCJPJ1JlaWxseSBNZWRpYVwiLFxuICAgICAgICAgICAgICBpc2JuOiAnOTc4LTE0OTE5NTIwMjMnLFxuICAgICAgICAgICAgICBmb3JtYXQ6IFsnUGFwZXJiYWNrJywgJ0tpbmRsZScsICdQREYnXVxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIGNyZWF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgICAgICAgICAgdXBkYXRlZEF0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKClcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHByb2R1Y3RJZDogJ3Byb2QtMDA4JyxcbiAgICAgICAgICAgIG5hbWU6ICdUaGUgR3JlYXQgR2F0c2J5JyxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnQm9va3MnLFxuICAgICAgICAgICAgYnJhbmQ6ICdDbGFzc2ljTGl0JyxcbiAgICAgICAgICAgIHNwZWNpZmljYXRpb25zOiB7XG4gICAgICAgICAgICAgIGF1dGhvcjogJ0YuIFNjb3R0IEZpdHpnZXJhbGQnLFxuICAgICAgICAgICAgICBwYWdlczogMTgwLFxuICAgICAgICAgICAgICBnZW5yZTogJ0NsYXNzaWMgRmljdGlvbicsXG4gICAgICAgICAgICAgIHB1Ymxpc2hlcjogJ1NjcmlibmVyJyxcbiAgICAgICAgICAgICAgaXNibjogJzk3OC0wNzQzMjczNTY1JyxcbiAgICAgICAgICAgICAgZm9ybWF0OiBbJ0hhcmRjb3ZlcicsICdQYXBlcmJhY2snLCAnS2luZGxlJ11cbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBjcmVhdGVkQXQ6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgICAgICAgIHVwZGF0ZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpXG4gICAgICAgICAgfVxuICAgICAgICBdO1xuXG4gICAgICAgIGV4cG9ydHMuaGFuZGxlciA9IGFzeW5jIChldmVudCkgPT4ge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCBjaHVua3MgPSBbXTtcbiAgICAgICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2FtcGxlUHJvZHVjdHMubGVuZ3RoOyBpICs9IDI1KSB7XG4gICAgICAgICAgICAgIGNodW5rcy5wdXNoKHNhbXBsZVByb2R1Y3RzLnNsaWNlKGksIGkgKyAyNSkpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBmb3IgKGNvbnN0IGNodW5rIG9mIGNodW5rcykge1xuICAgICAgICAgICAgICBjb25zdCBwdXRSZXF1ZXN0cyA9IGNodW5rLm1hcChwcm9kdWN0ID0+ICh7XG4gICAgICAgICAgICAgICAgUHV0UmVxdWVzdDoge1xuICAgICAgICAgICAgICAgICAgSXRlbTogcHJvZHVjdFxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfSkpO1xuXG4gICAgICAgICAgICAgIGNvbnN0IGNvbW1hbmQgPSBuZXcgQmF0Y2hXcml0ZUNvbW1hbmQoe1xuICAgICAgICAgICAgICAgIFJlcXVlc3RJdGVtczoge1xuICAgICAgICAgICAgICAgICAgW3Byb2Nlc3MuZW52LlRBQkxFX05BTUVdOiBwdXRSZXF1ZXN0c1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgICAgYXdhaXQgZG9jQ2xpZW50LnNlbmQoY29tbWFuZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICAgIHN0YXR1c0NvZGU6IDIwMCxcbiAgICAgICAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoe1xuICAgICAgICAgICAgICAgIG1lc3NhZ2U6ICdTYW1wbGUgZGF0YSBwb3B1bGF0ZWQgc3VjY2Vzc2Z1bGx5JyxcbiAgICAgICAgICAgICAgICBjb3VudDogc2FtcGxlUHJvZHVjdHMubGVuZ3RoXG4gICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICB9O1xuICAgICAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgICAgICBjb25zb2xlLmVycm9yKCdFcnJvcjonLCBlcnJvcik7XG4gICAgICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgICBzdGF0dXNDb2RlOiA1MDAsXG4gICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgZXJyb3I6ICdGYWlsZWQgdG8gcG9wdWxhdGUgc2FtcGxlIGRhdGEnIH0pXG4gICAgICAgICAgICB9O1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgIGApLFxuICAgICAgZW52aXJvbm1lbnQ6IHtcbiAgICAgICAgVEFCTEVfTkFNRTogcHJvZHVjdFRhYmxlLnRhYmxlTmFtZVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gR3JhbnQgRHluYW1vREIgcGVybWlzc2lvbnMgdG8gTGFtYmRhIGZ1bmN0aW9uc1xuICAgIHByb2R1Y3RUYWJsZS5ncmFudFJlYWREYXRhKGdldFByb2R1Y3RzRnVuY3Rpb24pO1xuICAgIHByb2R1Y3RUYWJsZS5ncmFudFJlYWREYXRhKGdldFByb2R1Y3RCeUlkRnVuY3Rpb24pO1xuICAgIHByb2R1Y3RUYWJsZS5ncmFudFdyaXRlRGF0YShwb3B1bGF0ZVNhbXBsZURhdGFGdW5jdGlvbik7XG5cbiAgICAvLyBBUEkgR2F0ZXdheVxuICAgIGNvbnN0IGFwaSA9IG5ldyBhcGlnYXRld2F5LlJlc3RBcGkodGhpcywgYFByb2R1Y3RTcGVjc0FwaS0ke3N1ZmZpeH1gLCB7XG4gICAgICByZXN0QXBpTmFtZTogYFByb2R1Y3RTcGVjc0FwaS0ke3N1ZmZpeH1gLFxuICAgICAgZGVzY3JpcHRpb246ICdBUEkgZm9yIGFjY2Vzc2luZyBwcm9kdWN0IHNwZWNpZmljYXRpb25zJyxcbiAgICAgIGRlZmF1bHRDb3JzUHJlZmxpZ2h0T3B0aW9uczoge1xuICAgICAgICBhbGxvd09yaWdpbnM6IGFwaWdhdGV3YXkuQ29ycy5BTExfT1JJR0lOUyxcbiAgICAgICAgYWxsb3dNZXRob2RzOiBhcGlnYXRld2F5LkNvcnMuQUxMX01FVEhPRFMsXG4gICAgICAgIGFsbG93SGVhZGVyczogWydDb250ZW50LVR5cGUnLCAnWC1BbXotRGF0ZScsICdBdXRob3JpemF0aW9uJywgJ1gtQXBpLUtleSddXG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBBUEkgR2F0ZXdheSByZXNvdXJjZXMgYW5kIG1ldGhvZHNcbiAgICBjb25zdCBwcm9kdWN0c1Jlc291cmNlID0gYXBpLnJvb3QuYWRkUmVzb3VyY2UoJ3Byb2R1Y3RzJyk7XG4gICAgXG4gICAgLy8gR0VUIC9wcm9kdWN0c1xuICAgIHByb2R1Y3RzUmVzb3VyY2UuYWRkTWV0aG9kKCdHRVQnLCBuZXcgYXBpZ2F0ZXdheS5MYW1iZGFJbnRlZ3JhdGlvbihnZXRQcm9kdWN0c0Z1bmN0aW9uKSk7XG4gICAgXG4gICAgLy8gR0VUIC9wcm9kdWN0cy97aWR9XG4gICAgY29uc3QgcHJvZHVjdEJ5SWRSZXNvdXJjZSA9IHByb2R1Y3RzUmVzb3VyY2UuYWRkUmVzb3VyY2UoJ3tpZH0nKTtcbiAgICBwcm9kdWN0QnlJZFJlc291cmNlLmFkZE1ldGhvZCgnR0VUJywgbmV3IGFwaWdhdGV3YXkuTGFtYmRhSW50ZWdyYXRpb24oZ2V0UHJvZHVjdEJ5SWRGdW5jdGlvbikpO1xuXG4gICAgLy8gT3V0cHV0c1xuICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdBcGlVcmwnLCB7XG4gICAgICB2YWx1ZTogYXBpLnVybCxcbiAgICAgIGRlc2NyaXB0aW9uOiAnQVBJIEdhdGV3YXkgVVJMJ1xuICAgIH0pO1xuXG4gICAgbmV3IGNkay5DZm5PdXRwdXQodGhpcywgJ1RhYmxlTmFtZScsIHtcbiAgICAgIHZhbHVlOiBwcm9kdWN0VGFibGUudGFibGVOYW1lLFxuICAgICAgZGVzY3JpcHRpb246ICdEeW5hbW9EQiBUYWJsZSBOYW1lJ1xuICAgIH0pO1xuXG4gICAgbmV3IGNkay5DZm5PdXRwdXQodGhpcywgJ1BvcHVsYXRlRnVuY3Rpb25OYW1lJywge1xuICAgICAgdmFsdWU6IHBvcHVsYXRlU2FtcGxlRGF0YUZ1bmN0aW9uLmZ1bmN0aW9uTmFtZSxcbiAgICAgIGRlc2NyaXB0aW9uOiAnRnVuY3Rpb24gdG8gcG9wdWxhdGUgc2FtcGxlIGRhdGEnXG4gICAgfSk7XG4gIH1cbn1cbiJdfQ==