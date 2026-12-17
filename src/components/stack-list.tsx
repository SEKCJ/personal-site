type Props = {
  stack: readonly string[]
}

export function StackList ({ stack }: Props) {
  return (
    <ul aria-label='Stack' className='flex flex-wrap gap-2'>
      {stack.map(item => (
        <li
          key={item}
          className='rounded-full border border-accent-200 bg-accent-50 px-2.5 py-0.5 text-xs text-accent-900 dark:border-accent-900 dark:bg-accent-950 dark:text-accent-200'
        >
          {item}
        </li>
      ))}
    </ul>
  )
}
