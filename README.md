# Product Specifications API

A serverless REST API for accessing product specifications with flexible JSON schema support, built using AWS CDK.

## Architecture

The API is built using AWS serverless services:

- **API Gateway**: REST API endpoints
- **Lambda Functions**: Business logic for product operations
- **DynamoDB**: NoSQL database for flexible JSON product storage
- **CloudWatch**: Logging and monitoring

![Architecture Diagram](generated-diagrams/product-specs-api-architecture.png)

## API Endpoints

### Base URL
```
https://yoael5idc8.execute-api.us-east-1.amazonaws.com/prod/
```

### Endpoints

#### Get All Products
```
GET /products
```

Returns a list of all products with their specifications.

**Response Example:**
```json
{
  "products": [
    {
      "productId": "prod-001",
      "name": "iPhone 15 Pro",
      "category": "Electronics",
      "brand": "Apple",
      "specifications": {
        "display": "6.1-inch Super Retina XDR",
        "processor": "A17 Pro chip",
        "storage": "256GB",
        "camera": "48MP Main camera",
        "color": "Natural Titanium"
      },
      "createdAt": "2025-10-02T15:15:10.721Z",
      "updatedAt": "2025-10-02T15:15:10.721Z"
    }
  ],
  "count": 8
}
```

#### Get Product by ID
```
GET /products/{productId}
```

Returns specific product details by ID.

**Response Example:**
```json
{
  "productId": "prod-001",
  "name": "iPhone 15 Pro",
  "category": "Electronics",
  "brand": "Apple",
  "specifications": {
    "display": "6.1-inch Super Retina XDR",
    "processor": "A17 Pro chip",
    "storage": "256GB",
    "camera": "48MP Main camera",
    "color": "Natural Titanium"
  },
  "createdAt": "2025-10-02T15:15:10.721Z",
  "updatedAt": "2025-10-02T15:15:10.721Z"
}
```

**Error Response (404):**
```json
{
  "error": "Product not found"
}
```

## Sample Data

The API includes sample data across multiple categories:

- **Electronics**: iPhone 15 Pro, MacBook Pro 14-inch
- **Clothing**: Classic Cotton T-Shirt, Running Shoes
- **Home & Garden**: Modern Coffee Table, Smart Air Purifier
- **Books**: JavaScript: The Definitive Guide, The Great Gatsby

## Data Model

Products are stored with a flexible JSON schema:

```json
{
  "productId": "string",
  "name": "string",
  "category": "string",
  "brand": "string",
  "specifications": {
    // Flexible JSON object for product-specific attributes
  },
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

## Deployment

The infrastructure is deployed using AWS CDK:

```bash
cd cdk-app
npm run build
npx cdk deploy
```

## Testing

Test the API endpoints:

```bash
# Get all products
curl "https://yoael5idc8.execute-api.us-east-1.amazonaws.com/prod/products"

# Get specific product
curl "https://yoael5idc8.execute-api.us-east-1.amazonaws.com/prod/products/prod-001"

# Test error handling
curl "https://yoael5idc8.execute-api.us-east-1.amazonaws.com/prod/products/prod-999"
```

## AWS Resources

The following AWS resources are created with suffix `1759417339943`:

- DynamoDB Table: `ProductSpecifications-1759417339943`
- Lambda Functions:
  - `GetProductsFunction-1759417339943`
  - `GetProductByIdFunction-1759417339943`
  - `PopulateSampleDataFunction-1759417339943`
- API Gateway: `ProductSpecsApi-1759417339943`
- CloudFormation Stack: `ProductSpecsApiStack-1759417339943`

## Features

- ✅ Flexible JSON schema for different product types
- ✅ RESTful API design
- ✅ Error handling and validation
- ✅ CORS support for web clients
- ✅ Serverless architecture
- ✅ Sample data included
- ✅ Comprehensive logging and monitoring
