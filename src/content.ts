// Everything the site says lives here. Edit this file to change the words.

export const email = "robertthomaskariankal@gmail.com";
export const github = "https://github.com/RobertThomasKariankal";
export const linkedin = "https://www.linkedin.com/in/robertthomaskariankal/";
export const formEndpoint = "https://formspree.io/f/mqkopwvd";
export const cv = "/Robert_Thomas_Resume.pdf";

export const intro =
  "Most of what I build comes back to one question: who else can read this? It has taken me from a chat app with post-quantum keys to simulating quantum key exchange one photon at a time.";

export const facts = [
  { term: "Studying", detail: "B.Tech Computer Science and Engineering (Cyber Security), SJCET Palai, 2023 to 2027" },
  { term: "Based in", detail: "Pala, Kerala, India" },
  { term: "Looking for", detail: "Internships and entry-level developer roles" },
];

export const otherWork = [
  {
    name: "File and audio encryption",
    detail: "A Flask app that locks any file with its own key and unlocks it again.",
    href: `${github}/Wave-Encryption-And-Audio-Security`,
  },
  {
    name: "DeSFAM seminar",
    detail: "Slides from my seminar on securing cloud containers with eBPF and AI.",
    href: `${github}/DeSFAM-Seminar`,
  },
  {
    name: "Pentest basics",
    detail: "Working notes on Nmap, Metasploit and Hydra.",
    href: `${github}/Pentest-Basics`,
  },
  {
    name: "Web application security basics",
    detail: "Notes from learning Burp Suite and common web attacks.",
    href: `${github}/Web-Application-Security-Basics`,
  },
];

export const skillFilters = [
  { id: "relayboy", label: "RelayBoy" },
  { id: "quantum", label: "Quantum keys" },
  { id: "aegis", label: "Aegis" },
  { id: "grammai", label: "Grammai" },
  { id: "practice", label: "Security practice" },
] as const;

export type SkillFilter = (typeof skillFilters)[number]["id"];

export const skills: { name: string; used: SkillFilter[] }[] = [
  { name: "Python", used: ["quantum", "aegis", "grammai"] },
  { name: "JavaScript", used: ["relayboy", "quantum", "aegis", "grammai"] },
  { name: "TypeScript", used: ["relayboy"] },
  { name: "React", used: ["relayboy"] },
  { name: "Node.js", used: ["relayboy", "quantum"] },
  { name: "Express", used: ["relayboy"] },
  { name: "Flask", used: ["aegis", "grammai"] },
  { name: "WebSocket", used: ["relayboy", "quantum"] },
  { name: "Kyber", used: ["relayboy"] },
  { name: "AES-256-GCM", used: ["relayboy"] },
  { name: "HKDF", used: ["relayboy"] },
  { name: "BB84", used: ["quantum"] },
  { name: "Qiskit", used: ["quantum"] },
  { name: "Supabase", used: ["relayboy"] },
  { name: "Redis", used: ["relayboy"] },
  { name: "SQL", used: ["relayboy"] },
  { name: "Tailwind CSS", used: ["relayboy"] },
  { name: "Nmap", used: ["practice"] },
  { name: "Burp Suite", used: ["practice"] },
  { name: "Wireshark", used: ["practice"] },
  { name: "Metasploit", used: ["practice"] },
  { name: "Hydra", used: ["practice"] },
  { name: "Kali Linux", used: ["practice"] },
  { name: "Bash", used: ["practice"] },
  { name: "C", used: [] },
  { name: "Java", used: [] },
  { name: "Git", used: ["relayboy", "quantum", "aegis", "grammai", "practice"] },
];

export const experience = [
  {
    when: "2025 to now",
    what: "Quantum-safe communication",
    where: "Personal project",
    detail: "Learning post-quantum cryptography by building with it: first a quantum key simulator, then a chat app that uses Kyber.",
  },
  {
    when: "2025",
    what: "CINEHACK AI hackathon",
    where: "FISAT, Angamaly",
    detail: "Built Aegis with my team to catch online harassment and piracy of original films.",
  },
  {
    when: "2024 to 2025",
    what: "NRPF Unit Coordinator",
    where: "National Service Scheme, SJCET",
    detail: "Coordinated student volunteers for tree planting, waste management and water conservation.",
  },
  {
    when: "2024",
    what: "Security Bootcamp",
    where: "Edwhere",
    detail: "A six-month programme covering basic to advanced security.",
  },
  {
    when: "2023 to 2025",
    what: "Freelance web penetration tester",
    where: "Small and medium web applications",
    detail: "Ran security audits for client sites.",
  },
  {
    when: "2023 to 2027",
    what: "B.Tech Computer Science and Engineering (Cyber Security)",
    where: "St. Joseph's College of Engineering and Technology, Palai",
    detail: "Cryptography, network security and ethical hacking.",
  },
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
