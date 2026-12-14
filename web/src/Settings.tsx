// «Настройки → Сервер → Колонки дома» (admins): the speakers OwnTone found on
// the home network, as an inset grouped list (an icon of the kind of device,
// its name, what it is and speaks, what it asks for). While OwnTone is not
// found, the compose block to add; once it is, how it works folds under the list.
import { useEffect, useState } from 'react'
import { Icon, ui, useAddonT } from '@antresol/addon-sdk'
import { DeviceIcon } from './DeviceIcon'
import type { Output, State } from './outputs'
import { api, ID } from './remote'
import styles from './Settings.module.css'

const { Badge, GroupedSection, ListRow, Notice, Spinner } = ui

/** A speaker is looked for again while the page is open and shown: the network finds them over time. */
const REFRESH_MS = 5000

type T = (key: string, vars?: Record<string, string | number>) => string

/** «Колонка · AirPlay 2»: what it is, and the protocol it speaks. */
export function outputLine(o: Output, t: T): string {
  const proto = o.kind === 'chromecast' ? 'Chromecast' : o.type
  return [t(`device.${o.device}`), proto].filter(Boolean).join(' · ')
}

function Speaker({ o, playing, t }: { o: Output; playing: boolean; t: T }) {
  const note = o.needsPin ? t('settings.stateHint.pin') : o.locked ? t('settings.stateHint.locked') : ''
  return (
    <ListRow label={o.name} hint={outputLine(o, t)} status={note} leading={<span className={styles.device}><DeviceIcon device={o.device} size={26} /></span>}>
      {o.selected && playing && <Badge tone="accent" round>{t('settings.state.playing')}</Badge>}
      {o.needsPin && <Badge tone="warning" round>{t('settings.state.pin')}</Badge>}
      {o.locked && !o.needsPin && <Badge round>{t('settings.state.locked')}</Badge>}
    </ListRow>
  )
}

export function Settings() {
  const t = useAddonT(ID)
  const [st, setSt] = useState<State | null>(null)
  const [failed, setFailed] = useState('')
  useEffect(() => {
    let alive = true
    const load = () =>
      api.get<State>('state').then(
        (s) => {
          if (!alive) return
          setSt(s)
          setFailed('')
        },
        (e: unknown) => alive && setFailed(e instanceof Error && e.message ? e.message : t('err.generic')),
      )
    void load()
    // a tab in the background asks nothing (each read asks OwnTone twice, or looks for it); it reads at once when shown
    const id = setInterval(() => !document.hidden && void load(), REFRESH_MS)
    const onVisible = () => !document.hidden && void load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [t])

  const outputs = st?.outputs ?? []
  const playing = st?.status.state === 'play'
  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h2 className={styles.title}>{t('settings.title')}</h2>
        {st?.ready && <p className={styles.subtitle}>{t('settings.found', { n: outputs.length })}</p>}
      </header>
      {failed && <Notice tone="destructive">{failed}</Notice>}
      {!st && !failed && (
        <div className={styles.loading} role="status">
          <Spinner track /> {t('picker.looking')}
        </div>
      )}
      {st && !st.ready && (
        <div className={styles.missing}>
          <Notice tone="warning">{t('settings.missing')}</Notice>
          <p className={styles.note}>
            {t('settings.how')} {t('settings.install')}
          </p>
          {st.compose && <pre className={styles.compose}>{st.compose}</pre>}
          <p className={styles.note}>{t('settings.notes')}</p>
        </div>
      )}
      {st?.ready && (
        <>
          <GroupedSection title={t('picker.speakers')}>
            {outputs.length === 0 ? (
              <ListRow label={t('settings.empty')} hint={t('settings.emptyHint')} leading={<span className={styles.device}><Icon name="speaker" size={26} /></span>} />
            ) : (
              outputs.map((o) => <Speaker key={o.id} o={o} playing={playing} t={t} />)
            )}
          </GroupedSection>
          <GroupedSection>
            <li className={styles.how}>
              <details className={styles.details}>
                <summary className={styles.summary}>
                  <span>{t('settings.howTitle')}</span>
                  <Icon name="chevronRight" size={16} className={styles.chevron} />
                </summary>
                <div className={styles.body}>
                  <p>{t('settings.how')}</p>
                  <p>{t('settings.notes')}</p>
                </div>
              </details>
            </li>
          </GroupedSection>
        </>
      )}
    </section>
  )
}
