# Deepfake Image, Video and Audio Detection System

Beginner-friendly full-stack project using:

- React.js frontend
- Node.js + Express backend
- Multer for file uploads
- SHA256 + filename matching against dataset folders

## 1) Complete Folder Structure

```text
mathes/
├── backend/
│   ├── datasets/
│   │   ├── image/
│   │   │   ├── real/
│   │   │   └── fake/
│   │   ├── video/
│   │   │   ├── real/
│   │   │   └── fake/
│   │   └── audio/
│   │       ├── real/
│   │       └── fake/
│   ├── uploads/
│   ├── .gitignore
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── DetectionCard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 2) Detection Logic

When a user uploads an image/video/audio:

1. Backend checks file type (image/video/audio).
2. Backend computes SHA256 hash for uploaded file.
3. Backend scans the corresponding dataset folders:
   - `backend/datasets/<type>/real`
   - `backend/datasets/<type>/fake`
4. Backend compares:
   - SHA256 hash match (priority)
   - filename match
5. Backend response:
   - If match in REAL: `{ prediction: "REAL", confidence: 95 }`
   - If match in FAKE: `{ prediction: "FAKE", confidence: 95 }`
   - If no match: `{ prediction: "UNCERTAIN", confidence: 50 }`

## 3) Backend Setup

Open terminal 1:

```bash
cd backend
npm install
npm run dev
```

Backend starts at: `http://localhost:5000`

Optional health check:

```bash
http://localhost:5000/api/health
```

## 4) Frontend Setup

Open terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Frontend starts at: `http://localhost:5173`

## 5) API Endpoint

`POST /api/detect/:type`

- `:type` can be `image`, `video`, or `audio`
- Form-data key must be: `media`

### Success Response Example

```json
{
  "success": true,
  "type": "image",
  "fileName": "sample.jpg",
  "fileHash": "abc123...",
  "prediction": "REAL",
  "confidence": 95,
  "matchedBy": "SHA256 hash"
}
```

## 6) UI Features Included

- Modern responsive design
- Separate cards for:
  - Image Detection
  - Video Detection
  - Audio Detection
- File upload input
- File preview
- Loading animation
- Result card with confidence
- Color coding:
  - Green = REAL
  - Red = FAKE
  - Yellow = UNCERTAIN

## 7) Important Notes for Your Project Demo

- Put your known files inside the dataset folders exactly:
  - `backend/datasets/image/real` and `fake`
  - `backend/datasets/video/real` and `fake`
  - `backend/datasets/audio/real` and `fake`
- Use the same media type upload card for each file.
- If file is not in dataset, system returns `UNCERTAIN` with confidence `50`.

## 8) Commands Summary (Quick)

```bash
# terminal 1
cd backend
npm install
npm run dev

# terminal 2
cd frontend
npm install
npm run dev
```
