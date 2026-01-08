# Money Wrapped

A modern React application for analyzing your financial transactions and generating insights similar to Spotify Wrapped. Upload your bank statement (CSV or Excel) to get a visual breakdown of your spending habits, top categories, recurring subscriptions, and personalized financial insights.

## Features

- 📊 **Visual Analytics** - Interactive treemap visualization of spending by category, payee, or month
- 💰 **Financial Summary** - Overview of income, expenses, and net change
- 📅 **Monthly Insights** - Identify your best and worst spending months
- 🔄 **Subscription Detection** - Automatically detect and calculate recurring payments
- 🎯 **Spending Categories** - Top 5 categories, payees, and months at a glance
- 🧠 **Money Personality** - Get personalized spending personality insights
- ✨ **Smart Insights** - AI-powered recommendations based on your spending patterns

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Usage

1. Open the app in your browser (default: http://localhost:5173)
2. Click "Import CSV File" to upload your bank statement
3. Ensure your file has header columns with:
   - Date (required)
   - Amount or Money In/Money Out (required)
   - Description/Counterparty (optional)
   - Category/Type (optional)
   - Balance (optional)
4. View your personalized financial wrapped summary!

## Supported File Formats

- CSV (.csv)
- Excel (.xlsx, .xls)

## Tech Stack

- **React** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **XLSX** - Excel file parsing
- **Squarify** - Treemap visualization

## Project Structure

```
src/
├── components/
│   ├── Importer.tsx      # File upload and parsing logic
│   └── Summary.tsx       # Main visualization and insights
├── moneyWrapped.utils.ts # Financial analysis utilities
├── formatters.ts         # Number and currency formatting
├── utils.ts              # General utilities
├── App.tsx               # Main app component
└── index.css             # Global styles
```

## Privacy

All file processing happens locally in your browser. No data is uploaded to any server.

## License

MIT

## Contributing

Contributions welcome! Please open an issue or submit a pull request.
