import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import DetectionCard from "./components/DetectionCard";
import DashboardStats from "./components/DashboardStats";
import InfoSection from "./components/InfoSection";

const detectionTypes = [
  {
    key: "image",
    title: "Image Detection",
    subtitle: "Upload image files and compare with real/fake dataset"
  },
  {
    key: "video",
    title: "Video Detection",
    subtitle: "Upload video files and detect deepfake probability"
  },
  {
    key: "audio",
    title: "Audio Detection",
    subtitle: "Upload audio clips and verify authenticity"
  }
];

function App() {
  const [scanStats, setScanStats] = useState({
    total: 0,
    real: 0,
    fake: 0
  });

  const accuracy = useMemo(() => {
    if (scanStats.total === 0) return 0;
    return Math.round(((scanStats.real + scanStats.fake) / scanStats.total) * 100);
  }, [scanStats]);

  const handleDetectionResult = (prediction) => {
    setScanStats((prev) => ({
      total: prev.total + 1,
      real: prev.real + (prediction === "REAL" ? 1 : 0),
      fake: prev.fake + (prediction === "FAKE" ? 1 : 0)
    }));
  };

  return (
    <div className="app-shell">
      <div className="particle-bg" />
      <div className="bg-orb orb-one" />
      <div className="bg-orb orb-two" />
      <div className="bg-orb orb-three" />

      <motion.header
        className="hero"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <span className="hero-tag">AI-Powered Media Authenticity Check</span>
        <h1>Deepfake Image, Video and Audio Detection System</h1>
        <p className="animated-subtitle">
          Final-year project demo app using filename + SHA256 matching with your real/fake datasets.
        </p>
        <div className="hero-chips">
          <span>Fast Detection</span>
          <span>Hash-Based Match</span>
          <span>Modern UI</span>
        </div>
      </motion.header>

      <nav className="top-nav">
        <a href="#image-section">Image Detection</a>
        <a href="#video-section">Video Detection</a>
        <a href="#audio-section">Audio Detection</a>
      </nav>

      <DashboardStats
        total={scanStats.total}
        real={scanStats.real}
        fake={scanStats.fake}
        accuracy={accuracy}
      />

      <main className="section-stack">
        {detectionTypes.map((type) => (
          <section
            id={`${type.key}-section`}
            key={type.key}
            className={`detect-section detect-section-${type.key}`}
          >
            <div className="section-heading">
              <h2>{type.title}</h2>
              <p>{type.subtitle}</p>
            </div>

            <div className="section-divider" />

          <DetectionCard
            type={type.key}
            title={type.title}
            subtitle={type.subtitle}
            onDetection={handleDetectionResult}
          />
          </section>
        ))}
      </main>

      <InfoSection
        title="How It Works"
        items={[
          "Upload image, video, or audio securely.",
          "System compares filename and SHA256 hash with REAL/FAKE datasets.",
          "Prediction is returned instantly with confidence score."
        ]}
      />

      <InfoSection
        title="Supported Formats"
        items={[
          "Images: JPG, JPEG, PNG, WEBP, GIF",
          "Videos: MP4, MOV, MKV, WEBM",
          "Audio: MP3, WAV, OGG, M4A"
        ]}
      />

      <InfoSection
        title="Technology Stack"
        items={[
          "Frontend: React + Vite + Framer Motion + Plain CSS",
          "Backend: Node.js + Express + Multer",
          "Detection: Filename matching + SHA256 hash verification"
        ]}
      />

      <InfoSection
        title="Why Deepfake Detection Matters"
        items={[
          "Protects digital trust in media and communication.",
          "Helps identify manipulated or synthetic content quickly.",
          "Supports safer information sharing for institutions and users."
        ]}
      />
    </div>
  );
}

export default App;
