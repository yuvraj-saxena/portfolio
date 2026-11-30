import type { Project } from "./types";

export const projects: Project[] = [
  {
    id: "glossapi",
    index: "01",
    title: "GlossAPI — PII Anonymizer",
    category: "NLP / Information Extraction",
    summary:
      "A hybrid personally identifiable information detection and anonymisation pipeline combining Regex, GLiNER and transformer-based Named Entity Recognition.",
    features: [
      "Email detection",
      "Phone number detection",
      "Person name recognition",
      "Organisation recognition",
      "Location identification",
      "Sensitive information masking",
    ],
    stack: ["Regex", "GLiNER", "Transformer NER"],
    metrics: [],
    evaluatedWith: ["Precision", "Recall", "F1-score"],
    github:
      "https://github.com/yuvraj-saxena/Hugging-Face-NER-Anonymizers-Regex-etc-GSOC-26-Practice-",
    liveUrl: null,
    visualDirection:
      "Redacted documents, extracted entities, interconnected information graphs, data transformation visualisations.",
    caveat: "Evaluation scores not supplied; do not display numbers.",
  },
  {
    id: "phalanx",
    index: "02",
    title: "Phalanx — Renewable Energy Decision Engine",
    category: "Predictive Systems",
    summary:
      "A predictive energy allocation system forecasting campus electricity demand and solar generation.",
    features: [
      "Predictive modelling",
      "Energy allocation",
      "Renewable-first decision logic",
      "Streamlit dashboard",
      "Simulation and visualisation",
    ],
    stack: ["Streamlit"],
    metrics: [
      { label: "Demand prediction R²", value: "0.99" },
      { label: "Solar generation R²", value: "0.93" },
    ],
    github: "https://github.com/yuvraj-saxena/ICDCIT-26-Phalanx",
    liveUrl: null,
    visualDirection:
      "Energy networks, interconnected nodes, forecasting charts, dynamic allocation systems.",
  },
  {
    id: "ufc-fight-predictor",
    index: "03",
    title: "UFC Fight Predictor",
    category: "Machine Learning",
    summary:
      "Machine learning project for analysing UFC fighters and predicting fight outcomes.",
    features: [
      "Data collection covering 2,500+ fighters",
      "Striking and grappling statistics",
      "Historical fight data",
      "Feature engineering",
      "Predictive modelling",
      "Matchup analysis",
    ],
    stack: ["Python", "Pandas", "NumPy", "Scikit-Learn", "PyTorch"],
    metrics: [{ label: "Fighters in dataset", value: "2,500+" }],
    github: "https://github.com/yuvraj-saxena/Fight-Analysis",
    liveUrl: null,
    visualDirection:
      "Fight analytics, statistical breakdowns, fighter comparison systems, matchup visualisations.",
    caveat: "No prediction accuracy supplied. Never display one.",
  },
  {
    id: "reliable-tcp",
    index: "04",
    title: "Reliable TCP File Transfer System",
    category: "Systems Programming",
    summary: "Client-server file transfer implementation using TCP sockets in C.",
    features: [
      "Socket programming",
      "Byte-level data transfer",
      "Acknowledgement handling",
      "Buffers",
      "Message framing",
      "Client-server architecture",
      "Process synchronisation",
    ],
    stack: ["C", "TCP sockets"],
    metrics: [],
    github: null,
    liveUrl: null,
    visualDirection:
      "Network topology, packet transmission, data streams, system diagrams.",
    caveat: "No repository URL supplied. Render a placeholder, never a guessed link.",
  },
  {
    id: "spam-classifier",
    index: "05",
    title: "Email Spam Classifier",
    category: "NLP",
    summary: "NLP-based spam classification pipeline built with Scikit-Learn.",
    features: [
      "Text preprocessing",
      "Feature extraction",
      "Model training",
      "Evaluation",
    ],
    stack: ["Scikit-Learn"],
    metrics: [
      { label: "Accuracy", value: "98.16%" },
      { label: "F1-score", value: "96.8%" },
    ],
    github: "https://github.com/yuvraj-saxena/Spam-Email-Classifier",
    liveUrl: null,
    visualDirection:
      "Classification systems, text processing, prediction visualisations.",
  },
];
