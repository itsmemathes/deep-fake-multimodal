import { useMemo, useState } from "react";
import { motion } from "framer-motion";

const acceptedTypes = {
  image: ".jpg,.jpeg,.png",
  video: ".mp4,.avi,.mov",
  audio: ".mp3,.wav"
};

const typeMeta = {
  image: { label: "Image", icon: "IMG" },
  video: { label: "Video", icon: "VID" },
  audio: { label: "Audio", icon: "AUD" }
};

const resultClass = {
  REAL: "result-real",
  FAKE: "result-fake",
  UNCERTAIN: "result-uncertain"
};

function DetectionCard({ type, title, subtitle, onDetection }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const accept = acceptedTypes[type];
  const allowedExtensions = accept.split(",").map((ext) => ext.trim().toLowerCase());

  const validateFrontFile = (file) => {
    const name = file.name?.toLowerCase() || "";
    const ext = name.slice(name.lastIndexOf("."));
    if (!allowedExtensions.includes(ext)) {
      return `Invalid file type. Please upload ${type} files only.`;
    }
    return null;
  };

  const predictionColorClass = useMemo(() => {
    if (!result?.prediction) return "";
    return resultClass[result.prediction] || "";
  }, [result]);

  const assignSelectedFile = (file) => {
    if (!file) return;
    const validationMessage = validateFrontFile(file);
    if (validationMessage) {
      setSelectedFile(null);
      setResult(null);
      setError(validationMessage);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl("");
      return;
    }

    setResult(null);
    setError("");
    setSelectedFile(file);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    assignSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    assignSelectedFile(file);
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      setError("Please select a file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("media", selectedFile);

    try {
      const response = await fetch(`/api/detect/${type}`, {
        method: "POST",
        body: formData
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Detection failed.");
      }

      setResult(data);
      onDetection?.(data.prediction);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.section
      className={`detect-card ${dragActive ? "detect-card-drag" : ""}`}
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2 }}
    >
      <div className="card-header">
        <div className="type-icon">{typeMeta[type].icon}</div>
        <span className="type-label">{typeMeta[type].label}</span>
      </div>
      <h2>{title}</h2>
      <p>{subtitle}</p>

      <div
        className="upload-zone"
        onDragEnter={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragActive(false);
        }}
        onDrop={handleDrop}
      >
        <p className="upload-text">Drag and drop your file here</p>
        <p className="upload-subtext">
          Supported: {allowedExtensions.join(", ")} (only {type} files)
        </p>
        <input type="file" accept={accept} onChange={handleFileChange} />
      </div>

      <div className="input-group">
        <button className="detect-btn" type="button" onClick={handleSubmit} disabled={loading}>
          {loading ? "Detecting..." : "Upload and Detect"}
        </button>
      </div>

      {previewUrl && (
        <div className="preview-wrap">
          {type === "image" && <img src={previewUrl} alt="Preview" className="preview-media" />}
          {type === "video" && <video src={previewUrl} controls className="preview-media" />}
          {type === "audio" && <audio src={previewUrl} controls className="preview-media" />}
        </div>
      )}

      {loading && (
        <div className="loader-wrap">
          <div className="loader" />
          <span>Analyzing with filename and SHA256 matching...</span>
        </div>
      )}

      {error && <div className="result-card result-fake">{error}</div>}

      {result && (
        <motion.div
          className={`result-card ${predictionColorClass}`}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <h3>Prediction: {result.prediction}</h3>
          <div className="confidence-track">
            <motion.div
              className="confidence-bar"
              initial={{ width: 0 }}
              animate={{ width: `${result.confidence}%` }}
              transition={{ duration: 0.6 }}
            />
          </div>
          <p>Confidence: {result.confidence}%</p>
        </motion.div>
      )}
    </motion.section>
  );
}

export default DetectionCard;
