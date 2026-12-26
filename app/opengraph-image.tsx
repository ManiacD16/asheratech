import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Asheraa Tech - Compile complexity into progress';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        overflow: 'hidden',
        background:
          'linear-gradient(180deg, #2343c9 0%, #141a8f 22%, #0d0b5a 48%, #070535 72%, #13278f 100%)',
        color: '#ffffff',
        padding: '72px 76px',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.12,
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 380,
          height: 380,
          borderRadius: 999,
          background: '#01e6ff',
          filter: 'blur(130px)',
          opacity: 0.16,
          right: -80,
          top: -80,
        }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 15,
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0f0b4d',
              fontWeight: 800,
              fontSize: 24,
            }}
          >
            A
          </div>
          <div style={{ fontSize: 26, fontWeight: 700 }}>
            Asheraa<span style={{ color: '#01e6ff' }}>tech</span>
          </div>
        </div>
        <div
          style={{
            maxWidth: 930,
            fontSize: 74,
            lineHeight: 0.99,
            letterSpacing: '-0.055em',
            fontWeight: 700,
          }}
        >
          Compile complexity into{' '}
          <span style={{ color: '#01e6ff' }}>progress.</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: 'rgba(255,255,255,0.62)',
            fontSize: 20,
          }}
        >
          <span>Digital product & engineering agency</span>
          <span>Strategy · Experience · Engineering</span>
        </div>
      </div>
    </div>,
    size,
  );
}
