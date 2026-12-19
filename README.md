# OurPrompt — Discover. Copy. Create.

OurPrompt is a full-stack, Pinterest-style AI image prompt discovery, organization, and sharing platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Firebase** (Authentication, Cloud Firestore, and Firebase Storage).

## Features

- **Pinterest-Style Masonry Discovery (`/home`)**: Infinite scroll powered by paginated Firestore queries, lazy-loaded images, skeleton loaders, category pills, and Trending / Latest / Most Copied sorting.
- **Instant Search (`/search`)**: Keyword & tag search via Firestore `searchKeywords`, trending searches, recent search history, category filters, and sorting.
- **20 Curated Categories (`/categories`)**: Browse Image Prompts, Cinematic, Portrait, Product Photography, Architecture, Fashion, Luxury Cars, Real Estate, Food, Anime, Fantasy, Digital Art, 3D Art, Minimalist, Landscape, Interior Design, Character Design, Abstract Art, Photography, and Illustration.
- **Prompt Detail (`/prompt/[id]`)**: Hero image preview, syntax-highlight-style prompt viewer, one-click Copy Prompt with Firestore copy counter, Like (atomic transaction), Save to Library, Add to Collection, Web Share API, and Owner Edit/Delete.
- **Community Upload System (`/upload`)**: Drag-and-drop image upload (JPG, JPEG, PNG, WEBP up to 10MB) with live progress indicator to Firebase Storage (`prompts/{userId}/{promptId}/original-image.*`) and metadata persistence in Cloud Firestore.
- **Collections (`/collections`) & Library (`/library`)**: Create, rename, and delete Pinterest-style boards; view Saved, Liked, Recently Viewed, and Personal Uploads.
- **Authentication & Profiles (`/login`, `/signup`, `/profile`)**: Email/Password, Google Sign-In, Password Reset, Profile Editing, and Avatar Upload.
- **Dark Mode First (`/settings`)**: Dark, Light, and System theme preferences, password change, and legal/about info.
- **115+ Sample Prompts**: Integrates all 25 images & prompts from the `Assets/` folder (`Assets/1.webp`–`25.webp` and `Assets/prompts.txt`) plus 90+ curated prompts across all 20 categories.

## Project Structure

```text
├── Assets/                  # Original sample images (1..25.webp) & prompts.txt
├── public/                  # Static assets, SVG logo, manifest, copied prompt images
├── firebase/
│   ├── firestore.rules      # Cloud Firestore security rules
│   ├── storage.rules        # Firebase Storage security rules
│   └── firestore.indexes.json # Composite indexes for paginated & sorted queries
├── src/
│   ├── app/                 # Next.js App Router pages
│   ├── components/          # Reusable UI components (layout, prompts, collections, shared)
│   ├── constants/           # App constants & 20 category definitions
│   ├── contexts/            # AuthContext, ThemeContext, ToastContext
│   ├── data/                # Parsed Assets prompts & 115+ seed dataset
│   ├── features/            # Feature-level views
│   ├── repositories/        # Repository pattern (Prompt, Category, Collection, User)
│   ├── services/            # Firebase config, AuthService, StorageService
│   ├── types/               # TypeScript domain interfaces
│   └── utils/               # Formatting, search keyword builder, cn helper
├── .env.example
└── next.config.ts
```

## Firebase Setup Guide

1. **Create a Firebase Project** at [https://console.firebase.google.com](https://console.firebase.google.com).
2. **Enable Authentication**:
   - Go to **Build → Authentication → Sign-in method**.
   - Enable **Email/Password** and **Google**.
3. **Create Cloud Firestore**:
   - Go to **Build → Firestore Database → Create database**.
   - Deploy the rules from `firebase/firestore.rules` and indexes from `firebase/firestore.indexes.json` using the Firebase CLI:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes
     ```
4. **Enable Firebase Storage**:
   - Go to **Build → Storage → Get started**.
   - Deploy `firebase/storage.rules`:
     ```bash
     firebase deploy --only storage
     ```
5. **Configure Environment Variables**:
   - Copy `.env.example` to `.env.local`:
     ```bash
     cp .env.example .env.local
     ```
   - Fill in your Firebase Web App credentials (`NEXT_PUBLIC_FIREBASE_*`).

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Seeding the 115+ Sample Prompts to Cloud Firestore

1. Sign in to the app with your Firebase account.
2. On the `/home` screen, click **"Seed Dataset to Firestore"** in the hero banner.
3. This migrates all 20 categories and 115+ prompts (including all 25 prompts from `Assets/`) into your Cloud Firestore database.

## Production Build & Vercel Deployment

```bash
npm run build
npm run start
```

To deploy on **Vercel**:
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in Vercel.
3. Add all `NEXT_PUBLIC_FIREBASE_*` environment variables in **Project Settings → Environment Variables**.
4. Deploy! Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**.
