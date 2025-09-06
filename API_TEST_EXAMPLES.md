# Example API Requests

## Register User
```
POST /auth/register
Content-Type: application/json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "user"
}
```

## Login
```
POST /auth/login
Content-Type: application/json
{
  "email": "john@example.com",
  "password": "password123"
}
```

## Get All Users (Admin Only)
```
GET /users
Authorization: Bearer <JWT_TOKEN>
```

## Create Report
```
POST /reports
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
{
  "title": "Jalan rusak",
  "description": "Aspal berlubang",
  "latitude": -6.200,
  "longitude": 106.800,
  "image_url": "https://example.com/image.jpg"
}
```

## Get All Reports
```
GET /reports
```

## Get Report by ID
```
GET /reports/1
```

## Update Report (Admin or Owner)
```
PUT /reports/1
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
{
  "status": "resolved"
}
```

## Delete Report (Admin Only)
```
DELETE /reports/1
Authorization: Bearer <JWT_TOKEN>
```

## Get Reports as GeoJSON
```
GET /reports/geojson
```

## Get Reports Near Location
```
GET /reports/near?lat=-6.200&lng=106.800&radius=5
```

## Get Reports in Bounding Box
```
GET /reports/bbox?minLat=-6.201&minLng=106.799&maxLat=-6.199&maxLng=106.801
```