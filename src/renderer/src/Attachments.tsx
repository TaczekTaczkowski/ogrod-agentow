import { useEffect, useRef, useState } from 'react'
import { UPLOADS } from '../../shared/types'
import { Icon } from './Icon'
import { locale, t } from '../../shared/i18n'

/** Pliki czekające na wysłanie z wiadomością: wybrane, wklejone albo upuszczone na rozmowę. */
export function useAttachments(blocked: boolean) {
  const [files, setFiles] = useState<File[]>([])
  const [problem, setProblem] = useState('')

  function add(fresh: File[]) {
    if (!fresh.length || blocked) return
    const all = [...files, ...fresh]
    if (all.length > UPLOADS.count) return setProblem(t`Jedna wiadomość mieści ${UPLOADS.count} plików.`)
    const heavy = fresh.find((file) => file.size > UPLOADS.size)
    if (heavy) return setProblem(t`Plik „${heavy.name}” jest za duży. Limit to ${UPLOADS.size / 1024 / 1024} MB.`)
    if (all.reduce((sum, file) => sum + file.size, 0) > UPLOADS.total) return setProblem(t`Pliki są razem za duże. Wyślij je w kilku wiadomościach.`)
    setProblem('')
    setFiles(all)
  }

  return { files, setFiles, problem, setProblem, add }
}

/** Obrazek ze schowka nie ma swojej nazwy, więc dostaje godzinę wklejenia. */
export function pasted(data: DataTransfer): File[] {
  const time = new Date().toLocaleTimeString(locale()).replaceAll(':', '-')
  return [...data.files].map((file, i) => (file.name === 'image.png' ? new File([file], t`schowek ${time}${i ? ` ${i + 1}` : ''}.png`, { type: file.type }) : file))
}

export function ClipButton({ disabled, onPick }: { disabled: boolean; onPick: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={({ currentTarget }) => {
          onPick([...(currentTarget.files ?? [])])
          currentTarget.value = '' // żeby dało się wybrać ten sam plik drugi raz
        }}
      />
      <button className="pb light" type="button" aria-label={t`Dołącz pliki`} title={t`Dołącz pliki. Możesz je też upuścić na rozmowę albo wkleić przez Ctrl+V`} disabled={disabled} onClick={() => input.current!.click()}>
        <Icon name="clip" />
      </button>
    </>
  )
}

export function AttachmentList({ files, onRemove }: { files: File[]; onRemove: (index: number) => void }) {
  return (
    <ul className="attachments" aria-label={t`Załączniki`}>
      {files.map((file, index) => (
        <li key={`${file.name}-${file.lastModified}-${index}`} className="pb">
          <Thumb file={file} />
          <span title={file.name}>{file.name}</span>
          <button type="button" aria-label={t`Usuń załącznik ${file.name}`} title={t`Usuń załącznik`} onClick={() => onRemove(index)}>
            <Icon name="close" />
          </button>
        </li>
      ))}
    </ul>
  )
}

function Thumb({ file }: { file: File }) {
  const [link, setLink] = useState('')
  useEffect(() => {
    if (!file.type.startsWith('image/')) return
    const made = URL.createObjectURL(file)
    setLink(made)
    return () => URL.revokeObjectURL(made)
  }, [file])
  return link ? <img src={link} alt="" onError={() => setLink('')} /> : null
}
