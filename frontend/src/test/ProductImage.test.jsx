import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ProductImage from '../components/product/ProductImage';

describe('ProductImage', () => {
  it('renders an honest accessible placeholder when no product image exists', () => {
    render(<ProductImage alt="Desk lamp" productId={1} src={null} />);

    expect(
      screen.getByRole('img', {
        name: 'Desk lamp — product photography not provided',
      }),
    ).toBeInTheDocument();
  });

  it('falls back when a supplied image fails to load', () => {
    render(
      <ProductImage
        alt="Desk lamp"
        productId={1}
        src="/missing-product-image.jpg"
      />,
    );

    fireEvent.error(screen.getByRole('img', { name: 'Desk lamp' }));

    expect(
      screen.getByRole('img', {
        name: 'Desk lamp — product photography not provided',
      }),
    ).toBeInTheDocument();
  });
});
