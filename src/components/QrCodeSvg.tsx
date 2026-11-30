import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 148, className = '' }) => {
  const { moduleCount, pathData } = useMemo(() => {
    try {
      const qr = QRCode.create(value || ' ', { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const data = qr.modules.data;
      const parts: string[] = [];

      for (let r = 0; r < count; r += 1) {
        for (let c = 0; c < count; c += 1) {
          if (data[r * count + c]) {
            parts.push(`M${c},${r}h1v1h-1z`);
          }
        }
      }

      return { moduleCount: count, pathData: parts.join('') };
    } catch {
      return { moduleCount: 21, pathData: '' };
    }
  }, [value]);

  const quietZone = 4;
  const totalView = moduleCount + quietZone * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-${quietZone} -${quietZone} ${totalView} ${totalView}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`QR code for ${value}`}
    >
      <rect
        x={-quietZone}
        y={-quietZone}
        width={totalView}
        height={totalView}
        fill="#FFFFFF"
      />
      <path d={pathData} fill="#000000" />
    </svg>
  );
};
