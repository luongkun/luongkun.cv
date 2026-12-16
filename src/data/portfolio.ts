export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  year: string;
  role: string;
  client: string;
  category: 'Systems' | 'Creative UI' | 'Full-Stack';
  summary: string;
  description: string;
  challenge: string;
  solution: string;
  architecture: string[];
  stack: string[];
  metrics: ProjectMetric[];
  image: string;
  imageAlt: string;
  liveUrl: string;
  repoUrl: string;
  featuredSpan: 'flagship' | 'wide' | 'tall';
}

export interface ArchiveItem {
  id: string;
  name: string;
  year: string;
  category: 'Systems' | 'Creative UI' | 'Open Source';
  stack: string;
  summary: string;
  metric: string;
  url: string;
  previewImage: string;
}

export interface CapabilityItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  tools: string[];
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  location: string;
  summary: string;
  highlights: string[];
}

export interface MotionPreset {
  id: string;
  name: string;
  useCase: string;
  stiffness: number;
  damping: number;
  mass: number;
  feel: string;
}

export const SITE_META = {
  name: 'Luong Kun',
  handle: 'luongkun.cv',
  discordId: '1222143238056574990',
  discordInviteCode: 'KUwRdanes8',
  discordInviteUrl: 'https://discord.com/invite/KUwRdanes8',
  role: 'Full-Stack & Creative Developer',
  location: 'Ho Chi Minh City, VN',
  timezone: 'Asia/Ho_Chi_Minh',
  availability: 'Available for Q1 2027 collaborations',
  email: 'hello@luongkun.cv',
  github: 'https://github.com/luongkun',
  x: 'https://x.com/luongkun',
  linkedin: 'https://linkedin.com/in/luongkun',
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'kinetix-studio',
    title: 'Kinetix Studio',
    year: '2026',
    role: 'Lead Creative Engineer',
    client: 'Kinetix Labs',
    category: 'Creative UI',
    summary:
      'Browser-native WebGPU timeline and collaborative scene engine built for real-time interactive product launches.',
    description:
      'A multiplayer motion editor running straight in the browser. Designed and engineered the timeline compositor, CRDT state sync layer, and GPU-accelerated curve inspector so design and engineering teams ship identical physics.',
    challenge:
      'Traditional canvas tools drop frames above 400 animated layers and lose fidelity when handing motion specs off to production web builds.',
    solution:
      'Built a Rust/WASM keyframe evaluator paired with a zero-allocation WebGPU render pass and direct Motion/WAAPI code export, maintaining locked 120Hz scrubbing even during multi-user collaboration.',
    architecture: [
      'Rust/WASM Bezier & Spring solver compiling timelines in under 0.6ms per frame',
      'Yjs CRDT multiplayer document layer over Cloudflare Durable Objects WebSockets',
      'Direct one-click export to Motion React spring configs and CSS @keyframes',
    ],
    stack: ['TypeScript', 'React 19', 'Rust / WASM', 'WebGPU', 'Cloudflare DO'],
    metrics: [
      { label: 'Frame Budget', value: '120 fps' },
      { label: 'Multiplayer Sync', value: '14ms p95' },
      { label: 'Runtime Footprint', value: '38 KB' },
    ],
    image: '/images/project-kinetix.jpg',
    imageAlt: 'Sculptural smoked glass and obsidian ribbon lit by directional vermilion studio light',
    liveUrl: 'https://kinetix.luongkun.cv',
    repoUrl: 'https://github.com/luongkun/kinetix-studio',
    featuredSpan: 'flagship',
  },
  {
    id: 'vanguard-cloud',
    title: 'Vanguard Cloud',
    year: '2026',
    role: 'Principal Full-Stack Engineer',
    client: 'Vanguard Telemetry',
    category: 'Systems',
    summary:
      'Distributed edge observability platform rendering millions of live trace spans with instant zoomable flamegraphs.',
    description:
      'Engineered both the Go ingestion pipeline and the ultra-responsive canvas flamegraph workbench, enabling SRE teams to isolate tail-latency anomalies across global edge PoPs in seconds.',
    challenge:
      'DOM-based trace viewers freeze when inspecting microservices producing 50,000+ spans per request, turning incident response into guesswork.',
    solution:
      'Replaced DOM trees with a tiled Canvas 2D renderer backed by ClickHouse materialized rollups and streaming Server-Sent Events, cutting time-to-root-cause dramatically.',
    architecture: [
      'High-throughput Go collectors batching OpenTelemetry spans into ClickHouse clusters',
      'Custom spatial-indexed Canvas 2D flamegraph supporting 100k spans with fluid pinch-zoom',
      'Keyboard-first instant query palette with zero-delay command execution',
    ],
    stack: ['Go', 'ClickHouse', 'TypeScript', 'React', 'Canvas 2D'],
    metrics: [
      { label: 'Ingest Throughput', value: '2.4M/s' },
      { label: 'Cold Query', value: '160ms' },
      { label: 'Flamegraph Pan', value: '60 fps' },
    ],
    image: '/images/project-vanguard.jpg',
    imageAlt: 'Macro architectural photograph of warm optical light filaments inside dark brushed titanium channels',
    liveUrl: 'https://vanguard.luongkun.cv',
    repoUrl: 'https://github.com/luongkun/vanguard-cloud',
    featuredSpan: 'wide',
  },
  {
    id: 'monolith-commerce',
    title: 'Monolith Commerce',
    year: '2025',
    role: 'Design Systems & Full-Stack Lead',
    client: 'Atelier Monolith',
    category: 'Full-Stack',
    summary:
      'Headless architectural commerce platform with zero-CLS editorial transitions and multi-region edge caching.',
    description:
      'Architected a custom storefront and multi-brand token system for an industrial design house. Focused on tactile image reveals, sub-second product switches, and seamless localized checkout.',
    challenge:
      'Editorial storefronts often sacrifice conversion speed for heavy animations, creating layout shifts and sluggish mobile interactions.',
    solution:
      'Combined edge-rendered product payloads with compositor-only clip-path gallery transitions and optimistic cart mutations, delivering an editorial feel with utility-grade speed.',
    architecture: [
      'Edge GraphQL federation stitching inventory, localized pricing, and Stripe checkout',
      'W3C DTCG design token pipeline syncing Figma variables directly to Tailwind v4 CSS',
      'Strict compositor-only motion layer keeping Cumulative Layout Shift at exact zero',
    ],
    stack: ['Next.js', 'GraphQL', 'PostgreSQL', 'Motion', 'Tailwind CSS'],
    metrics: [
      { label: 'Layout Shift', value: '0.00 CLS' },
      { label: 'Checkout Lift', value: '+34%' },
      { label: 'Edge TTFB', value: '42ms' },
    ],
    image: '/images/project-monolith.jpg',
    imageAlt: 'Minimalist brushed steel ring and dark stoneware balanced on a charcoal basalt plinth under studio light',
    liveUrl: 'https://monolith.luongkun.cv',
    repoUrl: 'https://github.com/luongkun/monolith-commerce',
    featuredSpan: 'tall',
  },
  {
    id: 'aether-audio',
    title: 'Aether Audio',
    year: '2025',
    role: 'Creative Systems Architect',
    client: 'Aether Sound Collective',
    category: 'Creative UI',
    summary:
      'Sample-accurate browser DAW and spatial sound synthesizer driven by custom AudioWorklet DSP nodes.',
    description:
      'Created a tactile browser-based modular synthesizer and spatial mixer featuring precision rotary controls, real-time oscilloscope shaders, and offline IndexedDB session persistence.',
    challenge:
      'Web audio applications routinely glitch when main-thread UI updates collide with audio synthesis callbacks.',
    solution:
      'Isolated all DSP synthesis inside dedicated AudioWorklet threads communicating over SharedArrayBuffer ring buffers, paired with GPU-composited rotary encoders.',
    architecture: [
      'Lock-free SharedArrayBuffer parameter bridge between React UI and AudioWorklet DSP',
      'Custom pointer-captured rotary dials with velocity-scaled fine-tuning on Shift drag',
      'WebGL spectral visualizer pausing automatically when hidden or reduced-motion enabled',
    ],
    stack: ['WebAudio', 'AudioWorklet', 'WebGL', 'TypeScript', 'IndexedDB'],
    metrics: [
      { label: 'Audio Buffer', value: '3.2ms' },
      { label: 'Polyphony', value: '64 voices' },
      { label: 'Offline Ready', value: '100%' },
    ],
    image: '/images/project-aether.jpg',
    imageAlt: 'Close-up of matte black anodized aluminum rotary audio encoders with a glowing vermilion indicator ring',
    liveUrl: 'https://aether.luongkun.cv',
    repoUrl: 'https://github.com/luongkun/aether-audio',
    featuredSpan: 'wide',
  },
];

export const ARCHIVE_ITEMS: ArchiveItem[] = [
  {
    id: 'spring-physics-kit',
    name: 'spring-physics-kit',
    year: '2026',
    category: 'Open Source',
    stack: 'TypeScript · WAAPI · 2.1KB',
    summary: 'Zero-dependency spring solver compiling real physics to hardware-accelerated Web Animations.',
    metric: '1.8k ★',
    url: 'https://github.com/luongkun/spring-physics-kit',
    previewImage: '/images/project-kinetix.jpg',
  },
  {
    id: 'vermilion-tokens',
    name: 'vermilion-tokens',
    year: '2026',
    category: 'Systems',
    stack: 'Node · DTCG · Tailwind v4',
    summary: 'Deterministic design token compiler enforcing WCAG contrast floors during CI builds.',
    metric: '940 ★',
    url: 'https://github.com/luongkun/vermilion-tokens',
    previewImage: '/images/project-monolith.jpg',
  },
  {
    id: 'edge-kv-inspector',
    name: 'edge-kv-inspector',
    year: '2025',
    category: 'Systems',
    stack: 'Cloudflare Workers · SQLite · React',
    summary: 'Local-first visual workbench for inspecting distributed edge caches and TTL eviction graphs.',
    metric: '620 ★',
    url: 'https://github.com/luongkun/edge-kv-inspector',
    previewImage: '/images/project-vanguard.jpg',
  },
  {
    id: 'glyph-field',
    name: 'glyph-field',
    year: '2025',
    category: 'Creative UI',
    stack: 'GLSL · WebGL2 · MSDF',
    summary: 'Crisp multi-channel signed distance field typography renderer for kinetic editorial headlines.',
    metric: '1.2k ★',
    url: 'https://github.com/luongkun/glyph-field',
    previewImage: '/images/hero-studio.jpg',
  },
  {
    id: 'drift-router',
    name: 'drift-router',
    year: '2025',
    category: 'Open Source',
    stack: 'React 19 · View Transitions API',
    summary: 'Lightweight declarative router orchestrating interruptible shared-element page transitions.',
    metric: '780 ★',
    url: 'https://github.com/luongkun/drift-router',
    previewImage: '/images/project-aether.jpg',
  },
  {
    id: 'cron-pulse',
    name: 'cron-pulse',
    year: '2024',
    category: 'Systems',
    stack: 'Go · Postgres · SSE',
    summary: 'Minimalist distributed job scheduler with real-time execution timelines and dead-letter replay.',
    metric: '510 ★',
    url: 'https://github.com/luongkun/cron-pulse',
    previewImage: '/images/project-vanguard.jpg',
  },
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    id: 'interactive-frontend',
    title: 'Interactive Frontend & Motion',
    tagline: 'Interfaces that respond with real mass, interruptible physics, and zero dropped frames.',
    description:
      'From tactile micro-interactions and clip-path transitions to full editorial web experiences. Every motion curve is measured on 120Hz displays, composited on the GPU, and gracefully reduced when requested.',
    deliverables: [
      'Choreographed product launches & editorial web experiences',
      'Interruptible spring drawers, gesture sheets, and fluid transitions',
      '60/120fps WebGL / Canvas visualizers and interactive playgrounds',
    ],
    tools: ['React 19', 'TypeScript', 'Motion', 'WebGPU / GLSL', 'WAAPI', 'Tailwind CSS'],
  },
  {
    id: 'fullstack-systems',
    title: 'Full-Stack & Edge Architecture',
    tagline: 'Resilient APIs, low-latency databases, and real-time sync pipelines built to scale cleanly.',
    description:
      'End-to-end ownership from schema design and edge workers to real-time WebSocket collaboration. Focused on deterministic data flow, tight tail latency, and maintainable production infrastructure.',
    deliverables: [
      'Edge-distributed APIs, GraphQL federation & Durable Object sync',
      'High-throughput telemetry & real-time streaming pipelines',
      'PostgreSQL, ClickHouse & Redis data modeling and optimization',
    ],
    tools: ['Node.js', 'Go', 'PostgreSQL', 'ClickHouse', 'Cloudflare Workers', 'Docker'],
  },
  {
    id: 'design-systems',
    title: 'Design Systems & UI Craft',
    tagline: 'Unified token pipelines and accessible component libraries teams actually love using.',
    description:
      'Bridging design direction and production engineering. I architect composable headless primitives, strict keyboard navigation, contrast-verified dark/light palettes, and zero-drift Figma-to-code pipelines.',
    deliverables: [
      'Accessible multi-brand React component libraries (WCAG AA+)',
      'W3C DTCG design tokens, fluid typography & layout grids',
      'Visual regression gates, Storybook documentation & CLS hardening',
    ],
    tools: ['Base UI', 'Radix', 'CSS Architecture', 'Storybook', 'Playwright', 'Figma API'],
  },
  {
    id: 'performance-craft',
    title: 'Performance & Web Engineering',
    tagline: 'Sub-second loads, zero layout shift, and disciplined main-thread budgets.',
    description:
      'Treating perceived and measured performance as a core design feature. Profiling render trees, isolating heavy compute into Web Workers or WASM, and trimming bundle footprints ruthlessly.',
    deliverables: [
      'Core Web Vitals audits (LCP, INP, 0.00 CLS) and main-thread profiling',
      'Rust / WebAssembly compute offloading for browser-heavy apps',
      'Automated CI performance budgets and real-device frame testing',
    ],
    tools: ['Rust / WASM', 'Vite', 'Chrome DevTools', 'Lighthouse CI', 'Web Workers'],
  },
];

export const EXPERIENCE: ExperienceItem[] = [
  {
    id: 'exp-independent',
    period: '2025 — Present',
    role: 'Independent Full-Stack & Creative Developer',
    company: 'Luong Kun Studio',
    location: 'Ho Chi Minh City · Remote Worldwide',
    summary:
      'Partnering with early-stage founders, developer tools, and design studios to architect flagship web products and interactive launches.',
    highlights: [
      'Shipped 6 end-to-end production platforms spanning WebGPU editors, observability workbenches, and headless storefronts.',
      'Established reusable Motion + Tailwind v4 architecture reducing client frontend delivery cycles by 40%.',
    ],
  },
  {
    id: 'exp-kinetix',
    period: '2023 — 2025',
    role: 'Senior Design Engineer',
    company: 'Kinetix Labs',
    location: 'Singapore · Remote',
    summary:
      'Led frontend architecture and real-time collaborative canvas engineering for browser-based motion tooling used by 40,000+ builders.',
    highlights: [
      'Migrated timeline rendering from DOM to hybrid Canvas/WebGPU, raising median interaction frame rate from 38fps to 120fps.',
      'Built company-wide headless component system with complete keyboard accessibility and zero layout shift.',
    ],
  },
  {
    id: 'exp-vanguard',
    period: '2021 — 2023',
    role: 'Full-Stack Software Engineer',
    company: 'Vanguard Telemetry',
    location: 'Ho Chi Minh City',
    summary:
      'Engineered Go microservices, ClickHouse query pipelines, and interactive developer dashboards for real-time infrastructure monitoring.',
    highlights: [
      'Designed streaming SSE trace viewer handling 100k+ concurrent spans without blocking main-thread input.',
      'Cut p95 API query latency by 62% through materialized aggregations and edge caching layers.',
    ],
  },
];

export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: 'snappy',
    name: 'Snappy Control',
    useCase: 'Buttons, toggles & active pills',
    stiffness: 420,
    damping: 32,
    mass: 0.8,
    feel: 'Immediate response, zero overshoot — ideal for frequent actions.',
  },
  {
    id: 'editorial',
    name: 'Editorial Settle',
    useCase: 'Drawers, case studies & gallery reveals',
    stiffness: 220,
    damping: 28,
    mass: 1.0,
    feel: 'Weighted deceleration that gives large architectural surfaces physical presence.',
  },
  {
    id: 'playful',
    name: 'Tactile Spring',
    useCase: 'Drag-to-dismiss & magnetic pointers',
    stiffness: 300,
    damping: 18,
    mass: 0.9,
    feel: 'Subtle elastic rebound carrying pointer momentum through interruptions.',
  },
  {
    id: 'heavy',
    name: 'Architectural Mass',
    useCase: 'Full-bleed curtains & stage transitions',
    stiffness: 150,
    damping: 26,
    mass: 1.35,
    feel: 'Composed, deliberate arrival tailored to first-visit hero choreography.',
  },
];

export const MARQUEE_ITEMS = [
  'Full-Stack Systems',
  'Interactive Motion',
  'WebGPU & Shaders',
  'Design Engineering',
  'Edge Architecture',
  'React & TypeScript',
  'Rust / WebAssembly',
  'Zero-CLS Craft',
];
