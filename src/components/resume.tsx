import type { ReactNode } from 'react'

// Building blocks used inside content/resume.mdx (passed in by the resume page)

type OrgProps = {
  name: string
  // Website or location, shown after the name
  detail?: string
  children: ReactNode
}

export function Org ({ name, detail, children }: OrgProps) {
  return (
    <section className='mt-6 first:mt-0 print:mt-3'>
      <h3 className='font-semibold print:break-after-avoid'>
        {name}
        {detail && <span className='font-normal text-neutral-600 dark:text-neutral-400'> · {detail}</span>}
      </h3>
      {children}
    </section>
  )
}

type RoleProps = {
  title: string
  dates: string
  children: ReactNode
}

export function Role ({ title, dates, children }: RoleProps) {
  return (
    <div className='mt-3 print:mt-2'>
      <div className='flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 print:break-after-avoid print:flex-row print:items-baseline print:justify-between print:gap-4'>
        <h4 className='font-medium'>{title}</h4>
        <p className='shrink-0 text-sm text-neutral-600 dark:text-neutral-400'>{dates}</p>
      </div>
      {children}
    </div>
  )
}
