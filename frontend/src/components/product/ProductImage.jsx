import { useState } from 'react';

function getTone(productId) {
  const tones = ['blue', 'pink', 'paper'];
  const numericId = Number(productId);
  const index = Number.isFinite(numericId) ? Math.abs(numericId) % tones.length : 0;
  return tones[index];
}

export default function ProductImage({ src, alt, productId }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const tone = getTone(productId);

  if (!src || failedSrc === src) {
    return (
      <div
        aria-label={`${alt || 'Product'} — product photography not provided`}
        className={`product-image product-image--placeholder product-image--${tone}`}
        role="img"
      >
        <span>IMAGE NOT PROVIDED</span>
      </div>
    );
  }

  return (
    <img
      alt={alt || 'Product'}
      className="product-image"
      onError={() => setFailedSrc(src)}
      src={src}
    />
  );
}
