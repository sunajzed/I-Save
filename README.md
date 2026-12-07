# INSTAFLUX — Save What You Love.

Production-ready Instagram Media Downloader web application built with React, TypeScript, Tailwind CSS, Node.js, and Express.

## Features
- **Supported Content**: Reels, Image & Video Posts, Carousels (individual + ZIP download), Stories (where supported by provider), and Public Profiles / Profile Pictures.
- **Provider-Independent Architecture**: `InstagramMediaProvider` interface with RapidAPI Instagram Scraper adapter (`rapidapi-instagram`), keeping all API keys strictly on the backend.
- **Security**: URL allowlisting (`instagram.com`), SSRF protection on media CDN downloads, `helmet` headers, rate limiting, and 15-minute expiring download tokens.
- **User Experience**: Light/Dark mode, clipboard paste, auto URL type detection, local download history, loading skeletons, and toast notifications.

## Local Development

### 1. Backend
```bash
cd backend
cp .env.example .env
# Set MEDIA_PROVIDER_API_KEY in .env
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Production Deployment (Render / Railway)

### Backend Service
- **Root Directory**: `backend`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `PORT=4000`
  - `NODE_ENV=production`
  - `FRONTEND_URL=https://your-frontend-domain.com`
  - `MEDIA_PROVIDER=rapidapi-instagram`
  - `MEDIA_PROVIDER_API_KEY=<your_rapidapi_key>`
  - `MEDIA_PROVIDER_BASE_URL=https://instagram-scraper-api2.p.rapidapi.com`
- **Health Check Path**: `/api/health`

### Frontend Service
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL=https://your-backend-domain.com`
