# SmartGrocer

A modern grocery shopping application built with React and Supabase.

## 🚀 Technology Stack

- **Frontend**: React + Vite + TailwindCSS + ShadCN UI
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Authentication**: Supabase Auth with JWT
- **Database**: PostgreSQL via Supabase
- **Real-time**: Supabase Realtime subscriptions

## 📋 Features

- 🔐 User Authentication (Email/Password + OAuth)
- 🛒 Product Catalog with Categories
- 🛍️ Shopping Cart with Persistent Storage
- 📦 Order Management
- ⭐ Product Reviews & Ratings
- 🔍 Search & Filter Products
- 📱 Fully Responsive Design
- 🔒 Row Level Security

## 🏗️ Project Structure

```
SmartGroc/
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # React Context (Auth, Cart, Theme)
│   │   ├── lib/             # Supabase client configuration
│   │   ├── pages/           # Page components
│   │   ├── services/        # API service layer
│   │   └── styles/          # Global styles
│   ├── .env                 # Environment variables (create from .env.example)
│   └── package.json
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## 🛠️ Quick Start

### Prerequisites
- Node.js 18+
- A Supabase account ([sign up here](https://supabase.com))

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd SmartGroc
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Supabase**
   - Create a new Supabase project at [supabase.com](https://supabase.com)
   - Copy the database schema from your Supabase SQL Editor
   - Enable Row Level Security policies

4. **Configure environment variables**
   ```bash
   cd frontend
   cp .env.example .env
   ```
   
   Add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   ```
   http://localhost:5173
   ```

## 🔑 Environment Variables

Create a `.env` file in the `frontend` directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

```env
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 🗄️ Database Schema

The database includes:
- **users** - User profiles
- **categories** - Product categories
- **products** - Product listings with images
- **product_reviews** - Customer reviews and ratings
- **cart_items** - Shopping cart data
- **orders** - Order records
- **order_items** - Order line items
- **offers** - Promotional offers
- **wishlist** - User favorites

All tables have Row Level Security (RLS) policies enabled.

## 🔒 Security

- Row Level Security (RLS) on all tables
- JWT-based authentication
- Secure session management
- Protected API endpoints

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For issues or questions, please create an issue on GitHub.