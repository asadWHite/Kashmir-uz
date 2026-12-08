const paths = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  services: "M4 21V11a8 8 0 0 1 16 0v10H4Zm4 0V11a4 4 0 0 1 8 0v10M12 7v14",
  requests:
    "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 8h6M9 12h6M9 16h3",
  person: "M16 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21a7.5 6.5 0 0 1 15 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  external: "M5 19 19 5M6 5h13v13",
  next: "m9 5 7 7-7 7",
  down: "m5 9 7 7 7-7",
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
