import { contactLinks } from '@/lib/site'

type Props = {
  className?: string
}

// Plain <a>, not next/link: these leave the site (mailto, LinkedIn, GitHub)
export function ContactLinks ({ className = '' }: Props) {
  return (
    <ul className={`flex flex-wrap gap-4 ${className}`}>
      {contactLinks.map(link => (
        <li key={link.label}>
          <a href={link.href} className='rounded underline-offset-4 hover:text-neutral-900 hover:underline dark:hover:text-white'>
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  )
}
