import {
  siCss,
  siDocker,
  siExpo,
  siHtml5,
  siJavascript,
  siLaragon,
  siLaravel,
  siMysql,
  siNeon,
  siPhp,
  siPostgresql,
  siPostman,
  siReact,
  siRedis,
  siRender,
  siTypescript,
  siVite,
} from "simple-icons";

// Simple Icons (CC0) and the original portfolio’s glyphs for REST, Sanctum and Reverb.
const BRANDS = {
  react: siReact,
  typescript: siTypescript,
  javascript: siJavascript,
  expo: siExpo,
  php: siPhp,
  laravel: siLaravel,
  mysql: siMysql,
  postgresql: siPostgresql,
  redis: siRedis,
  docker: siDocker,
  postman: siPostman,
  neon: siNeon,
  laragon: siLaragon,
  render: siRender,
  html5: siHtml5,
  css: siCss,
  vite: siVite,
};

// Drawn stand-ins: a coloured tile with a white glyph on it.
const cut = { fill: "none", stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" };
const DRAWN = {
  rest: (
    <>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#14B8A6" />
      <path {...cut} d="M9.5 6H9a2 2 0 0 0-2 2v2.2a1.8 1.8 0 0 1-1.8 1.8 1.8 1.8 0 0 1 1.8 1.8V16a2 2 0 0 0 2 2h.5M14.5 6h.5a2 2 0 0 1 2 2v2.2a1.8 1.8 0 0 0 1.8 1.8 1.8 1.8 0 0 0-1.8 1.8V16a2 2 0 0 1-2 2h-.5" />
      <circle cx="12" cy="12" r="1.3" fill="#fff" />
    </>
  ),
  sanctum: (
    <>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#F0453A" />
      <path fill="#fff" d="M12 4.6 18 7v4.7c0 3.7-2.5 6.4-6 7.7-3.5-1.3-6-4-6-7.7V7Z" />
      <path fill="#F0453A" d="M12 9a1.7 1.7 0 0 0-.9 3.1l-.5 2.9h2.8l-.5-2.9A1.7 1.7 0 0 0 12 9Z" />
    </>
  ),
  reverb: (
    <>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#8B5CF6" />
      <circle cx="12" cy="12" r="2" fill="#fff" />
      <path {...cut} d="M8.6 8.6a4.8 4.8 0 0 0 0 6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8M6 6a8.5 8.5 0 0 0 0 12M18 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
};

export function BrandIcon({ name }) {
  const icon = BRANDS[name];
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      {icon ? <path d={icon.path} fill="currentColor" /> : DRAWN[name]}
    </svg>
  );
}
