# Inventory Management System

A full-stack inventory management application built with React and Express.js with MongoDB backend.

## Project Structure

```
invmng/
├── invmngapp/          # React frontend
│   ├── src/
│   │   ├── App.js      # Main dashboard component
│   │   ├── invmngform.js # Transaction form component
│   │   ├── App.css
│   │   └── invmngform.css
│   └── package.json
├── invmngserver/       # Express.js backend API
│   ├── server.js       # Main server file
│   ├── .env            # Environment variables
│   └── package.json
└── README.md
```

## Features

- **Real-time Inventory Tracking**: Monitor stock levels across all items
- **Transaction Management**: Record stock IN/OUT transactions with references and notes
- **Low Stock Alerts**: Automatic alerts for items below reorder level
- **Item Management**: Create, update, and manage inventory items
- **Dashboard**: Overview with total items and inventory value
- **Responsive UI**: Clean, modern interface built with React

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or remote connection)
- npm or yarn

## Installation

### Backend Setup

```bash
cd invmngserver
npm install
```

Configure the `.env` file:
```
MONGODB_URI=mongodb://127.0.0.1:27017/inventorydb
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### Frontend Setup

```bash
cd invmngapp
npm install
```

## Running the Application

### Start the Backend Server

```bash
cd invmngserver
npm start
```

Server runs on `http://localhost:5000`

### Start the Frontend Application

In a new terminal:

```bash
cd invmngapp
npm start
```

Frontend runs on `http://localhost:3000`

## API Endpoints

### Items
- `POST /api/items` - Create a new item
- `GET /api/items` - Get all items (supports pagination)
- `GET /api/items/:itemCode` - Get specific item
- `PUT /api/items/:itemCode` - Update item
- `DELETE /api/items/:itemCode` - Delete item

### Transactions
- `POST /api/transactions` - Record transaction
- `GET /api/transactions` - Get all transactions
- `GET /api/transactions/:itemCode` - Get item transactions

### Inventory
- `GET /api/inventory` - Get current inventory status
- `GET /api/inventory/alerts/low-stock` - Get low stock alerts

## Usage

1. **Create Items**: Use the API or admin panel to create inventory items
2. **Record Transactions**: Use the "Add Transaction" tab to log stock movements
3. **Monitor Inventory**: View all items and their current stock levels
4. **Check Alerts**: Monitor low stock items that need reordering

## Technology Stack

### Frontend
- React 18
- CSS3 with responsive design
- Fetch API for HTTP requests

### Backend
- Express.js
- MongoDB with Mongoose ODM
- CORS for cross-origin requests
- Node.js

## Error Handling

The application includes comprehensive error handling:
- Form validation on the frontend
- Schema validation on the backend
- Clear error messages for user feedback
- Network error handling

## Future Enhancements

- User authentication and authorization
- Barcode scanning integration
- Advanced reporting and analytics
- Multi-warehouse support
- Email notifications for low stock
- Audit logs for all transactions

## License

ISC

## Support

For issues or questions, please check the server logs and browser console for error details.
