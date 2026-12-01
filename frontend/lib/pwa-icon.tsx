import { ImageResponse } from "next/og";

/** Shared Ghost mark PNG used for PWA / home-screen icons. */
export function ghostIconResponse(size: number) {
  const mark = Math.round(size * 0.6);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#252324",
        }}
      >
        <svg width={mark} height={Math.round(mark * (20 / 19))} viewBox="0 0 19 20" fill="none">
          <path
            d="M2 9a7.5 7.5 0 0115 0v10.5l-2.5-2.2-2.5 2.2-2.5-2.2-2.5 2.2L4.5 17.3 2 19.5z"
            fill="#FEFBF6"
          />
          <rect x="6" y="7.5" width="2.4" height="4" rx="1.2" fill="#252324" />
          <rect x="10.6" y="7.5" width="2.4" height="4" rx="1.2" fill="#252324" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
