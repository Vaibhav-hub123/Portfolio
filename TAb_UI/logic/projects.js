export const projects = [
  {
    id: "SpaceSense",
    name: "SpaceSense",
    summary: "Plan a room with AI photo edits and an interactive 3D designer.",
    category: "Web",
    status: "Hackathon prototype",
    image: "spacesense.jpg",
    alt: "SpaceSense landing page with room planning and 3D design options",
    demo: "https://space-sense-xzym.vercel.app",
    stack: ["Python", "FastAPI", "React", "Three.js", "Gemini", "Vite"],
    problem:
      "Planning a room means balancing style, layout and a real budget before committing to changes.",
    work: "I connected the edit result to the 3D designer. Its reference panel and AI arrangement tool use the edited photo when available.",
    design:
      "The challenge was keeping the design useful even if someone skips generation. The React client retains the original photo. FastAPI separates advice from approved edits, with rule-based recommendations when Gemini is unavailable.",
  },
  {
    id: "Portfolio",
    name: "Space Portfolio",
    summary: "Explore my work in a real-time solar system with a custom flight camera.",
    category: "Web",
    status: "Interactive build",
    image: "portfolio.jpg",
    alt: "Portfolio flight deck and blue Origin planet",
    stack: ["JavaScript", "Three.js", "HTML", "CSS", "Git"],
    problem:
      "How can visitors fly through a portfolio and still get to a project in one click?",
    work: "I built the planet navigator, radar, expression system and draggable terminals around a Three.js scene.",
    design:
      "A camera turn and a flight can compete for control. One state machine owns both, while direct section links load the same content independently of WebGL.",
  },
  {
    id: "CampusGuessr",
    name: "CampusGuessr",
    category: "Games",
    status: "Prototype",
    demo: "https://campus-guessr-web.vercel.app",
    stack: ["Godot", "GDScript", "Supabase"],
    problem:
      "A location guessing game that asks how well you know your campus. The Godot project separates team state and network connections from individual scenes.",
  },
  {
    id: "devflow",
    name: "DevFlow",
    category: "Web",
    status: "In development",
    stack: ["Node.js", "Express", "MongoDB", "Mongoose"],
    problem:
      "A workspace for organizing team projects and tasks. I’m building the server with Express and Mongoose.",
  },
  {
    id: "GameEngine",
    name: "XRay Engine",
    category: "Systems",
    status: "Foundation",
    stack: ["C++20", "OpenGL"],
    problem:
      "A small engine for learning how games run. The foundation opens a window, runs a fixed-timestep loop and clears the screen with OpenGL.",
  },
  {
    id: "geonerds",
    name: "GeoNerds",
    summary: "A team-built map game about linking neighboring countries.",
    category: "Games",
    status: "Team game",
    source: false,
    image: "geonerds.png",
    alt: "GeoNerds game screen from the project README",
    demo: "https://geo-nerds-the-game.vercel.app",
    stack: ["Godot", "GDScript"],
    problem:
      "Build the longest chain of neighboring countries on an interactive map. I contributed to this Godot game with Aman Chaudhary.",
  },
  {
    id: "DoorGambler",
    name: "DoorGambler",
    category: "Games",
    status: "Experiment",
    stack: ["Godot"],
    problem:
      "A Godot 4.6 game experiment. The source includes the main scene and project configuration.",
  },
];
export const disciplines = [
  ["Languages", "JavaScript", "GDScript", "Python", "C++20"],
  ["Frontend", "HTML", "CSS", "React"],
  ["Backend", "Node.js", "Express", "FastAPI"],
  ["Databases", "MongoDB", "Supabase"],
  ["AI & machine learning", "Gemini"],
  ["Game development", "Godot", "Unreal Engine"],
  ["3D & graphics", "Three.js", "OpenGL"],
  ["Developer tools", "Git", "Vite"],
];
