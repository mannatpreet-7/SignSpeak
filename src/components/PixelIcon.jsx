const PIXELS = {
  home: <><path d="M3 11 12 3l9 8h-3v9h-5v-6h-3v6H6v-9H3Z" /></>,
  communicate: <><path d="M3 5h18v12H12l-5 4v-4H3z" /><path d="M7 10h2m2 0h2m2 0h2" /></>,
  conversation: <><path d="M3 4h15v11H9l-4 3v-3H3z" /><path d="M9 8h2m2 0h2m2 0h1" /><path d="M13 16h8v5l-3-2h-5z" /></>,
  vocabulary: <><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></>,
  practice: <><path d="M4 4h16v16H4z" /><path d="M8 12h2v2H8zM12 8h2v2h-2zM15 13h2v2h-2z" /></>,
  studio: <><path d="M5 3h14v18H5z" /><path d="M8 7h8v2H8zM8 11h2v2H8zM12 11h2v2h-2zM8 15h8v2H8z" /></>,
  emergency: <><path d="M10 2h4v7h7v4h-7v7h-4v-7H3V9h7z" /></>,
  speech: <><path d="M5 4h14v16H5z" /><path d="M8 8h8M8 12h5M8 16h7" /></>,
  about: <><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" /><path d="M10 9a2 2 0 1 1 3 2c-1 .6-1 1-1 2m0 3v.1" /></>,
  sun: <><path d="M10 10h4v4h-4zM11 2h2v4h-2zM11 18h2v4h-2zM2 11h4v2H2zM18 11h4v2h-4zM4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2" /></>,
  moon: <path d="M18 15a8 8 0 0 1-9-9 8 8 0 1 0 9 9Z" />,
  menu: <><path d="M4 6h16v2H4zM4 11h16v2H4zM4 16h16v2H4z" /></>,
  close: <><path d="M5 4h4v4H5zM15 4h4v4h-4zM9 8h6v2H9zM11 10h2v5h-2zM8 15h8v2H8zM6 17h4v3H6zM14 17h4v3h-4z" /></>,
}

export default function PixelIcon({ name, size = 20, className = '' }) {
  return (
    <svg className={`pixel-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges">
      {PIXELS[name] || PIXELS.practice}
    </svg>
  )
}
