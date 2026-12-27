const PATHS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  user: <><circle cx="12" cy="7.5" r="4" /><path d="M4 21c0-4 3-6.5 8-6.5s8 2.5 8 6.5z" /></>,
  bag: <><path d="M4.5 7.5h15V21h-15z" /><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" /></>,
  heart: <path d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.6c0 6.2-8.5 11.2-8.5 11.2z" />,
  menu: <path d="M4 5h12M4 12h16M4 19h8" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  left: <path d="m15 5-7 7 7 7" />,
  right: <path d="m9 5 7 7-7 7" />,
  down: <path d="m5 9 7 7 7-7" />,
  play: <path d="M7 4.5v15l12-7.5z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  sound: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" />,
  muted: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5m0-5-5 5" />,
  whatsapp: <><path d="M3.5 20.5 4.8 16A8.6 8.6 0 1 1 8 19.2z" /><path d="M8.9 8c-.8.7-.7 2.2.9 4.2s3.4 2.9 4.6 2.4c.9-.4 1-1.400.7-1.7l-1.5-.9-1 .8c-1-.4-1.8-1.3-2.2-2.3l.8-.9-.7-1.6c-.3-.4-1.1-.4-1.6 0z" /></>,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" /></>,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, fill }: { name: IconName; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
