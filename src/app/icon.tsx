/*
  To use your own logo as the application's favicon (the icon in the browser tab):
  1. Delete this file (`src/app/icon.tsx`).
  2. Add your logo image file (named `icon.png`, `icon.jpg`, or `favicon.ico`) to the `src/app/` directory.

  Next.js will automatically detect your file and use it as the favicon.
  This file is no longer needed. For now, it returns a blank response.
  Learn more: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
*/
import { ImageResponse } from 'next/og'

export const runtime = 'edge'

export const size = {
  width: 32,
  height: 32,
}
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
        }}
      >
      </div>
    ),
    {
      ...size,
    }
  )
}
