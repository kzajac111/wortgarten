import { render } from 'preact'
import '@fontsource-variable/nunito/index.css'
import './style.css'
import { App } from './ui/App'

render(<App />, document.getElementById('app')!)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
navigator.storage?.persist?.().catch(() => {})
