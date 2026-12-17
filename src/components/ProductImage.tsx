interface ProductImageProps {
  url: string;
  sizes: string;
  className: string;
  alt?: string;
  isPriority?: boolean;
}

const WIDTHS = [160, 480, 720, 1000];

export const ProductImage = ({
  url,
  sizes,
  className,
  alt = '',
  isPriority = false,
}: ProductImageProps) => (
  <img
    srcSet={WIDTHS.map((width) => `${url.replace('.webp', `-${width}.avif`)} ${width}w`).join()}
    sizes={sizes}
    src={url}
    onError={({ currentTarget }) => currentTarget.removeAttribute('srcset')}
    alt={alt}
    width={1000}
    height={1000}
    draggable={false}
    fetchPriority={isPriority ? 'high' : 'auto'}
    className={`object-contain ${className}`}
  />
);
