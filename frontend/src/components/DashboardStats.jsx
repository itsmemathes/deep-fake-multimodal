import { motion, animate } from "framer-motion";
import { useEffect, useState } from "react";

function Counter({ value }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration: 0.8,
      onUpdate: (latest) => setDisplayValue(Math.round(latest))
    });
    return () => controls.stop();
  }, [value]);

  return <span>{displayValue}</span>;
}

function DashboardStats({ total, real, fake, accuracy }) {
  const cards = [
    { label: "Total Scans", value: total },
    { label: "Real Detected", value: real },
    { label: "Fake Detected", value: fake },
    { label: "Detection Accuracy", value: accuracy, suffix: "%" }
  ];

  return (
    <section className="stats-grid">
      {cards.map((card, index) => (
        <motion.article
          key={card.label}
          className="stats-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.08 }}
        >
          <p>{card.label}</p>
          <h3>
            <Counter value={card.value} />
            {card.suffix || ""}
          </h3>
        </motion.article>
      ))}
    </section>
  );
}

export default DashboardStats;
