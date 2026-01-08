# Money Tracker

A personal finance tool that uses AI to extract transactions from bank statements.

## Features

- Upload bank statements (PDF, CSV, images)
- AI-powered transaction extraction using Google Gemini
- Interactive dashboard with spending charts and heatmap
- Transaction categorization and editing
- Account management and merging
- Export/import data as JSON

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Create a new API key

### 3. Configure environment

Create a `.env` file in the project root:

```
VITE_GEMINI_API_KEY=your_api_key_here
```

### 4. Run the app

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Build for production

```bash
npm run build
```

Output will be in the `dist/` folder.
