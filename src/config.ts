export const APP_NAME = 'Wortgarten'

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export type Level = (typeof LEVELS)[number]

export const CATEGORIES: Record<string, { name: string; icon: string }> = {
  jedzenie: { name: 'Jedzenie', icon: '🍎' },
  dom: { name: 'Dom', icon: '🏡' },
  ubrania: { name: 'Ubrania i moda', icon: '👗' },
  cialo: { name: 'Ciało i zdrowie', icon: '🩺' },
  ludzie: { name: 'Ludzie i relacje', icon: '👭' },
  uczucia: { name: 'Uczucia i charakter', icon: '💛' },
  praca: { name: 'Praca i finanse', icon: '💼' },
  nauka: { name: 'Nauka i język', icon: '📚' },
  podroze: { name: 'Podróże', icon: '🧳' },
  miasto: { name: 'Miasto i urzędy', icon: '🏙️' },
  przyroda: { name: 'Przyroda i pogoda', icon: '🌿' },
  zwierzeta: { name: 'Zwierzęta', icon: '🦊' },
  czas: { name: 'Czas i liczby', icon: '⏰' },
  wyglad: { name: 'Kolory i wygląd', icon: '🎨' },
  wolny: { name: 'Czas wolny i kultura', icon: '🎭' },
  technologia: { name: 'Technologia i media', icon: '📱' },
  spoleczenstwo: { name: 'Społeczeństwo i prawo', icon: '⚖️' },
  codziennosc: { name: 'Codzienność', icon: '🧺' },
  komunikacja: { name: 'Rozmowa i myślenie', icon: '💬' },
  zwroty: { name: 'Zwroty i idiomy', icon: '✨' },
}
