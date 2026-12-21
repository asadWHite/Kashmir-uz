const paths = {
  compare: "M3 5h7v14H3zM14 5h7v14h-7z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18Zm0-14v5l3 2",
  expand: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  prev: "m15 5-7 7 7 7",
  more: "M5 12a.8.8 0 1 0 0 .01M12 12a.8.8 0 1 0 0 .01M19 12a.8.8 0 1 0 0 .01",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  collection: "M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z",
  blinds: "M3 4h18v3H3zM4 11h16M4 15h16M4 19h12M18 7v11m0 0-1 2h2z",
  heart: "M12 21 3.9 13A5.8 5.8 0 1 1 12 4.8 5.8 5.8 0 1 1 20.1 13Z",
  phone:
    "M4 3h4l2 5-3 2a17 17 0 0 0 7 7l2-3 5 2v4q0 2-3 1C10 20 4 14 3 6q-.5-3 1-3Z",
  gift: "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C2 8 5 0 9 4l3 4 3-4c4-4 7 4-3 4Z",
  share: "M8 9H5v12h14V9h-3M12 15V2m-4 4 4-4 4 4",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4h-2m-5-4v4h2m5-7h.01",
  copy: "M9 8h11v13H9zM5 16H4V3h11v1",
  people:
    "M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21a7 7 0 0 1 14 0m0-17a4 4 0 0 1 0 8m2 3q4 1 4 6",
  settings:
    "M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  card: "M3 5h18v14H3zM6 9h5m-5 6h2m6 0h4",
  window:
    "M3 3h18M4.5 3v15h4L7 11l2-8m10.5 0v15h-4l1.5-7-2-8M4.5 11H7m10 0h2.5M4 21h16m-16-1.5v3m16-3v3",
  swatches:
    "M3 18.3V3h6v15.3a3 3 0 1 1-6 0ZM3 8h6M3 13h6m0-3 5-5 4.3 4.3L8 20m5-6 2 2m-3.5 5H21v-6h-5.5M6 18h.01",
  estimate: "M5 3h14v18H5zM8.5 7h7m-7 4h4m-4 4h2m4.5-1.5v5m-2.5-2.5h5",
  studio:
    "M2 21h20M4 21V10a8 8 0 0 1 16 0v11M7 21V10a5 5 0 0 1 10 0v11M12 5v16M7 10h10",
  advice:
    "M3 5.5A2.5 2.5 0 0 1 5.5 3h13A2.5 2.5 0 0 1 21 5.5v10a2.5 2.5 0 0 1-2.5 2.5H10l-5 3v-3a2.5 2.5 0 0 1-2-2.5zM7 8h10M7 12h6",
  folds: "M2 4h20M4 4v16l3-1 3 1 4-1 3 1 3-1V4M8 4 7.5 16M12 4v13m4-13 .5 12",
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  services: "M4 21V11a8 8 0 0 1 16 0v10H4Zm4 0V11a4 4 0 0 1 8 0v10M12 7v14",
  requests:
    "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 8h6M9 12h6M9 16h3",
  person: "M16 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21a7.5 6.5 0 0 1 15 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  external: "M5 19 19 5M6 5h13v13",
  next: "m9 5 7 7-7 7",
  down: "m5 9 7 7 7-7",
  exit: "M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M10 12h11m-5-5 5 5-5 5",
  close: "M5 5l14 14M19 5 5 19",
  check: "m4 12 5 5L20 6",
  refresh: "M20 10a8 8 0 1 0-.5 6M20 4v6h-6",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  chat: "M21 11c0 4.6-4 8-9 8a10 10 0 0 1-4-.8L3 20l1.3-4.8A7.4 7.4 0 0 1 3 11c0-4.5 4-8 9-8s9 3.5 9 8ZM8 10h8M8 13h5",
  photo:
    "M4 6h4l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  plus: "M4 12h16M12 4v16",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
