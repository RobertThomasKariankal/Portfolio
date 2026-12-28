// The words on the site. Edit here to change them.

export const email = "robertthomaskariankal@gmail.com";
export const github = "https://github.com/RobertThomasKariankal";
export const linkedin = "https://www.linkedin.com/in/robertthomaskariankal/";
export const formEndpoint = "https://formspree.io/f/mqkopwvd";
export const cv = "/Robert_Thomas_Resume.pdf";

export const hero = {
  line: "I build web apps, and the encryption that keeps them private.",
  about: "Final-year computer science student in Kerala, open to internships and junior developer roles.",
};

export const question = "Who else can read this?";

export const statement = [
  "Move a little and the words fall apart.",
  "Encryption works the same way. A message only makes sense from one position, and the key tells you where to stand.",
];

export const projects = {
  relayboy: {
    title: "RelayBoy",
    line: "Private chat, built for the day quantum computers can break today's keys.",
    body: "Two people agree on a secret with Kyber, a post-quantum key exchange. From then on, every message is locked with AES-256-GCM.",
    notes: [
      "Every message gets its own key, so one stolen key opens one message.",
      "Messages are padded before they're sent, so even their length gives nothing away.",
      "Your private key is backed up under a password that never leaves your browser.",
    ],
    built: "React, TypeScript, Node.js, WebSocket, Supabase, Redis",
    href: `${github}/Relayboy`,
  },
  quantum: {
    title: "Quantum keys",
    line: "A key that shows when someone has touched it.",
    body: "BB84 sends a key as single photons, each turned to one of four angles. Anyone listening in has to guess the angle, and wrong guesses leave errors behind. I simulated the whole exchange in Python.",
    notes: [
      "Random bits come from a simulated quantum circuit, not an ordinary random function.",
      "It compares both sides and works out the error rate that gives a listener away.",
      "A second version runs the exchange between two machines over a network.",
    ],
    built: "Python, Qiskit",
    href: `${github}/Quantum-Enhance-Secure-Communication-System`,
  },
  aegis: {
    title: "Aegis",
    line: "Finds the comments that do harm, before people have to read them.",
    body: "A comment checker for people who post videos. My team built it at CINEHACK AI, a national hackathon at FISAT, in 2025.",
    notes: [
      "Three or more comments that are over 85% alike count as a bot flood.",
      "Harassment is sorted into body shaming, threats, personal attacks and hate speech.",
      "Piracy links are caught too, and everything goes into a PDF report.",
    ],
    built: "Python, Flask, JavaScript",
    href: "https://github.com/richujoseph/Aegis",
  },
  grammai: {
    title: "Grammai",
    line: "Talk to it in English. It talks back.",
    body: "A voice assistant for getting your grammar right by using it. Still in progress.",
    notes: [
      "It listens through your browser's own speech recognition.",
      "A Llama model running on Groq writes the reply.",
      "Murf reads the reply aloud in an Indian English voice.",
    ],
    built: "Python, Flask, JavaScript, Groq, Murf",
    href: `${github}/Grammai`,
  },
};

export const otherWork = [
  { name: "File and audio encryption", detail: "A Flask app that locks any file with its own key and unlocks it again.", href: `${github}/Wave-Encryption-And-Audio-Security` },
  { name: "DeSFAM seminar", detail: "Slides from my seminar on securing cloud containers with eBPF and AI.", href: `${github}/DeSFAM-Seminar` },
  { name: "Pentest basics", detail: "Working notes on Nmap, Metasploit and Hydra.", href: `${github}/Pentest-Basics` },
  { name: "Web application security basics", detail: "Notes from learning Burp Suite and common web attacks.", href: `${github}/Web-Application-Security-Basics` },
];

export const wires = [
  { id: "relayboy", label: "RelayBoy", colour: "#1f46ff" },
  { id: "quantum", label: "Quantum keys", colour: "#f0a000" },
  { id: "aegis", label: "Aegis", colour: "#ff4713" },
  { id: "grammai", label: "Grammai", colour: "#00b368" },
  { id: "practice", label: "Security practice", colour: "#000000" },
] as const;
export type WireId = (typeof wires)[number]["id"];

export const skills: { name: string; used: WireId[] }[] = [
  { name: "React", used: ["relayboy"] },
  { name: "TypeScript", used: ["relayboy"] },
  { name: "Tailwind CSS", used: ["relayboy"] },
  { name: "Express", used: ["relayboy"] },
  { name: "Supabase and SQL", used: ["relayboy"] },
  { name: "Redis", used: ["relayboy"] },
  { name: "Kyber", used: ["relayboy"] },
  { name: "AES-256-GCM", used: ["relayboy"] },
  { name: "Node.js", used: ["relayboy", "quantum"] },
  { name: "WebSocket", used: ["relayboy", "quantum"] },
  { name: "JavaScript", used: ["relayboy", "quantum", "aegis", "grammai"] },
  { name: "BB84", used: ["quantum"] },
  { name: "Qiskit", used: ["quantum"] },
  { name: "Python", used: ["quantum", "aegis", "grammai"] },
  { name: "Flask", used: ["aegis", "grammai"] },
  { name: "Groq and Llama", used: ["grammai"] },
  { name: "Git", used: ["relayboy", "quantum", "aegis", "grammai", "practice"] },
  { name: "Nmap", used: ["practice"] },
  { name: "Burp Suite", used: ["practice"] },
  { name: "Wireshark", used: ["practice"] },
  { name: "Metasploit", used: ["practice"] },
  { name: "Hydra", used: ["practice"] },
  { name: "Kali Linux", used: ["practice"] },
  { name: "Bash", used: ["practice"] },
];
export const alsoKnow = "I also write C and Java.";

export const experience = [
  { year: 2025, when: "2025 to now", what: "Quantum-safe communication", where: "Personal project", detail: "Learning post-quantum cryptography by building with it: first a quantum key simulator, then a chat app that uses Kyber." },
  { year: 2025, when: "2025", what: "CINEHACK AI hackathon", where: "FISAT, Angamaly", detail: "Built Aegis with my team to catch online harassment and piracy of original films." },
  { year: 2024, when: "2024 to 2025", what: "NRPF Unit Coordinator", where: "National Service Scheme, SJCET", detail: "Coordinated student volunteers for tree planting, waste management and water conservation." },
  { year: 2024, when: "2024", what: "Security Bootcamp", where: "Edwhere", detail: "A six-month programme covering basic to advanced security." },
  { year: 2023, when: "2023 to 2025", what: "Freelance web penetration tester", where: "Small and medium web applications", detail: "Ran security audits for client sites." },
  { year: 2023, when: "2023 to 2027", what: "B.Tech Computer Science and Engineering (Cyber Security)", where: "St. Joseph's College of Engineering and Technology, Palai", detail: "Cryptography, network security and ethical hacking." },
];

const linkedinCert = (id: string) =>
  `https://www.linkedin.com/in/robertthomaskariankal/overlay/Certifications/${id}/treasury/?profileId=ACoAADyS3KUBiV8PKS6OhMOwxRHms6Ys2CLodkQ`;

export const certificates: { year: string; name: string; from: string; href?: string }[] = [
  { year: "2025", name: "Blockchain Foundation Program", from: "Kerala Blockchain Academy" },
  { year: "2025", name: "The Joy of Computing Using Python", from: "IIT Ropar", href: linkedinCert("85423494") },
  { year: "2025", name: "CINEHACK AI national hackathon", from: "FISAT" },
  { year: "2024", name: "AI Fusion: Robotics and Artificial Intelligence", from: "SJCET", href: linkedinCert("1171940031") },
  { year: "2023", name: "TECHLETIC 4.0 capture the flag", from: "Christ College of Engineering, Irinjalakuda", href: linkedinCert("1172161230") },
  { year: "2023", name: "Quantum Computing and Security", from: "Manorama Horizon" },
];
