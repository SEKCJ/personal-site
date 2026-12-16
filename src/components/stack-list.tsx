type Props = {
  stack: readonly string[]
}

export function StackList ({ stack }: Props) {
  return (
    <ul aria-label='Stack' className='flex flex-wrap gap-2'>
      {stack.map(item => (
        <li
          key={item}
          className='rounded-full border border-neutral-300 px-2.5 py-0.5 text-xs text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
        >
          {item}
        </li>
      ))}
    </ul>
  )
}
