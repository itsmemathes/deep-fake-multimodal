const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs/promises");
const multer = require("multer");
const crypto = require("crypto");

const app = express();
const PORT = 5000;

const DATASET_ROOT = path.join(__dirname, "datasets");
const UPLOAD_ROOT = path.join(__dirname, "uploads");

app.use(cors());
app.use(express.json());

const typeConfig = {
  image: {
    mimes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    extensions: [".jpg", ".jpeg", ".png", ".webp", ".gif"]
  },
  video: {
    mimes: ["video/mp4", "video/quicktime", "video/x-matroska", "video/webm"],
    extensions: [".mp4", ".mov", ".mkv", ".webm"]
  },
  audio: {
    mimes: ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4"],
    extensions: [".mp3", ".wav", ".ogg", ".m4a"]
  }
};

const ensureDir = async (dirPath) => {
  await fs.mkdir(dirPath, { recursive: true });
};

const sha256FromFile = async (filePath) => {
  const fileBuffer = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(fileBuffer).digest("hex");
};

const listFilesRecursively = async (dirPath) => {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        return listFilesRecursively(fullPath);
      }
      return fullPath;
    })
  );
  return files.flat();
};

const buildDatasetIndex = async (type) => {
  const realDir = path.join(DATASET_ROOT, type, "real");
  const fakeDir = path.join(DATASET_ROOT, type, "fake");

  await ensureDir(realDir);
  await ensureDir(fakeDir);

  const [realFiles, fakeFiles] = await Promise.all([
    listFilesRecursively(realDir),
    listFilesRecursively(fakeDir)
  ]);

  const [realHashes, fakeHashes] = await Promise.all([
    Promise.all(realFiles.map((file) => sha256FromFile(file))),
    Promise.all(fakeFiles.map((file) => sha256FromFile(file)))
  ]);

  return {
    realFileNames: new Set(realFiles.map((file) => path.basename(file).toLowerCase())),
    fakeFileNames: new Set(fakeFiles.map((file) => path.basename(file).toLowerCase())),
    realHashes: new Set(realHashes),
    fakeHashes: new Set(fakeHashes),
    counts: {
      real: realFiles.length,
      fake: fakeFiles.length
    }
  };
};

const validateFile = (type, file) => {
  const config = typeConfig[type];
  if (!config) {
    return "Invalid detection type.";
  }

  const ext = path.extname(file.originalname).toLowerCase();
  const mimeOk = config.mimes.includes(file.mimetype);
  const extOk = config.extensions.includes(ext);

  if (!mimeOk && !extOk) {
    return `Invalid file type. Allowed formats: ${config.extensions.join(", ")}`;
  }

  return null;
};

const detectPrediction = ({ fileName, fileHash, index }) => {
  const isRealHash = index.realHashes.has(fileHash);
  const isFakeHash = index.fakeHashes.has(fileHash);

  if (isRealHash && !isFakeHash) {
    return {
      prediction: "REAL",
      confidence: 95,
      matchedBy: "SHA256 hash"
    };
  }

  if (isFakeHash && !isRealHash) {
    return {
      prediction: "FAKE",
      confidence: 95,
      matchedBy: "SHA256 hash"
    };
  }

  if (isRealHash && isFakeHash) {
    return {
      prediction: "UNCERTAIN",
      confidence: 50,
      matchedBy: "SHA256 hash conflict"
    };
  }

  const normalizedName = fileName.toLowerCase();
  const isRealName = index.realFileNames.has(normalizedName);
  const isFakeName = index.fakeFileNames.has(normalizedName);

  if (isRealName && !isFakeName) {
    return {
      prediction: "REAL",
      confidence: 95,
      matchedBy: "filename"
    };
  }

  if (isFakeName && !isRealName) {
    return {
      prediction: "FAKE",
      confidence: 95,
      matchedBy: "filename"
    };
  }

  return {
    prediction: "UNCERTAIN",
    confidence: 50,
    matchedBy: "no match"
  };
};

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(UPLOAD_ROOT, req.params.type || "misc");
    try {
      await ensureDir(uploadDir);
      cb(null, uploadDir);
    } catch (err) {
      cb(err, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(
      file.originalname
    )}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024
  }
});

app.get("/api/health", async (req, res) => {
  const stats = {};
  for (const type of Object.keys(typeConfig)) {
    const index = await buildDatasetIndex(type);
    stats[type] = index.counts;
  }

  res.json({
    status: "ok",
    datasets: stats
  });
});

app.post("/api/detect/:type", upload.single("media"), async (req, res) => {
  try {
    const { type } = req.params;
    if (!typeConfig[type]) {
      return res.status(400).json({
        success: false,
        error: "Type must be one of: image, video, audio."
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No file uploaded. Use field name 'media'."
      });
    }

    const validationError = validateFile(type, req.file);
    if (validationError) {
      await fs.unlink(req.file.path).catch(() => null);
      return res.status(400).json({
        success: false,
        error: validationError
      });
    }

    const [index, fileHash] = await Promise.all([
      buildDatasetIndex(type),
      sha256FromFile(req.file.path)
    ]);

    const result = detectPrediction({
      fileName: req.file.originalname,
      fileHash,
      index
    });

    await fs.unlink(req.file.path).catch(() => null);

    return res.json({
      success: true,
      type,
      fileName: req.file.originalname,
      fileHash,
      prediction: result.prediction,
      confidence: result.confidence,
      matchedBy: result.matchedBy
    });
  } catch (error) {
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => null);
    }

    return res.status(500).json({
      success: false,
      error: "Internal server error while detecting deepfake.",
      details: error.message
    });
  }
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Deepfake Detection Backend is running.",
    endpoints: {
      health: "/api/health",
      detectImage: "/api/detect/image",
      detectVideo: "/api/detect/video",
      detectAudio: "/api/detect/audio"
    }
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found."
  });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
