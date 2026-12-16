import Image from 'next/image'

type Props = {
  src: string
  alt: string
  caption?: string
  width?: number
  height?: number
}

// Architecture diagram for case studies, usable directly in MDX as <Diagram />.
// SVGs keep a light background in both themes: an <img> can't see the page's theme class.
export function Diagram ({ src, alt, caption, width = 800, height = 450 }: Props) {
  return (
    <figure className='my-8'>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className='h-auto w-full rounded-lg border border-neutral-200 bg-white dark:border-neutral-700'
      />
      {caption && (
        <figcaption className='mt-2 text-center text-sm text-neutral-600 dark:text-neutral-400'>
          {caption}
        </figcaption>
      )}
    </figure>
  )
}
