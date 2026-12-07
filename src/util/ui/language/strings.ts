export type AuthError = 'offline' | 'popupBlocked' | 'signInFailed' | 'loadFailed' | 'signOutFailed'

export type FavoritesError = 'loadFailed' | 'mergeFailed' | 'saveFailed'

export type ShareError = 'loadFailed' | 'saveFailed'

export type ListsError = 'loadFailed' | 'saveFailed'

export type ReleaseAge = 'under6Months' | 'sixTo12Months' | 'oneTo2Years' | 'twoTo5Years' | 'fiveTo10Years' | 'tenYearsAndOlder'

export type SortModeLabel = 'price' | 'number' | 'name' | 'rarity' | 'release' | 'urgency'

export type UrgencyLabel = 'asap' | 'urgent' | 'normal' | 'later'

export type ThemeLabel = 'system' | 'light' | 'dark'

export type TileSizeLabel = 'small' | 'medium' | 'large'

export type CardLanguageLabel = 'ja'

const en = {
  locale: 'en-US',

  loading: 'Loading',
  close: 'Close',
  closeZoom: 'Close zoom',
  zoomInto: (name: string) => `Zoom into ${name}`,
  storedOffline: 'Stored offline',
  copied: 'Copied',
  unknown: 'Unknown',
  range: (from: string, to: string) => `${from} to ${to}`,

  cardCount: (count: number) => (count == 1 ? '1 card' : `${count} cards`),
  setCount: (count: number) => (count == 1 ? '1 set' : `${count} sets`),
  artistCount: (count: number) => (count == 1 ? '1 artist' : `${count} artists`),
  pokemonCount: (count: number) => `${count} Pokémon`,
  favoriteNoun: (count: number): string => (count == 1 ? 'favorite' : 'favorites'),

  errorHeadline: 'Well, that didn’t work.',
  unknownError: 'Unknown error',
  returnToBase: 'Return to base',

  sort: 'Sort',
  sortModes: {
    price: 'Price',
    number: 'Card number',
    name: 'Name',
    rarity: 'Rarity',
    release: 'Release date',
    urgency: 'Priority'
  } as Record<SortModeLabel, string>,
  sortOrders: {
    price: ['Most expensive first', 'Cheapest first'],
    number: ['Lowest number first', 'Highest number first'],
    name: ['A to Z', 'Z to A'],
    rarity: ['Rarest first', 'Most common first'],
    release: ['Newest first', 'Oldest first'],
    urgency: ['Most urgent first', 'Least urgent first']
  } as Record<SortModeLabel, [string, string]>,
  sortDirectionLabel: (current: string, next: string) => `${current}, switch to “${next}”`,

  releaseAges: {
    under6Months: 'Under 6 months',
    sixTo12Months: '6 to 12 months',
    oneTo2Years: '1 to 2 years',
    twoTo5Years: '2 to 5 years',
    fiveTo10Years: '5 to 10 years',
    tenYearsAndOlder: '10 years and older'
  } as Record<ReleaseAge, string>,

  allCardsOf: (count: number, name: string) => `All ${count} ${name} cards`,
  pricedOf: (priced: number, total: number) => `${priced} of ${total} cards priced`,
  pricedCount: (priced: number) => `${priced} priced`,
  convertedFromUsd: (count: number) => `${count} converted from USD`,
  usdConversionRate: (rate: string) => `Converted at 1 USD = ${rate}`,
  priceDetails: 'Price details',
  germanListings: 'German listings on Cardmarket',

  favorites: 'Favorites',
  sharedList: 'Shared list',
  addToFavorites: (print?: string) => (print == undefined ? 'Add to favorites' : `Add ${print} to favorites`),
  removeFromFavorites: (print?: string) => (print == undefined ? 'Remove from favorites' : `Remove ${print} from favorites`),
  purchaseUrgency: 'Purchase priority',
  urgencies: {
    asap: 'ASAP',
    urgent: 'High',
    normal: 'Medium',
    later: 'Low'
  } as Record<UrgencyLabel, string>,

  closeSearch: 'Close search',
  searchCards: 'Search cards',
  searchPlaceholder: 'Name, type, rarity, holo, #',

  mergeTitle: 'Move your favorites online?',
  mergeBody: (count: number, noun: string) =>
    `You have ${count} ${noun} saved on this device. Moving them to your account keeps them on every device you sign in on.`,
  mergeAddsOnly:
    'Favorites already on your account stay as they are. This only adds. The copy on this device stays until the move has gone through.',
  mergeWarning: 'Heads up: this is new and comes without guarantees.',
  notNow: 'Not now',
  mergeConfirm: (count: number, noun: string) => `Move ${count} ${noun}`,

  removeFavoriteTitle: 'Really remove this favorite?',
  removeFavoriteBody: (name: string, print?: string) =>
    `${print == undefined ? name : `${name} (${print})`} will be removed from your favorites, including its purchase priority.`,
  removeFavoriteConfirm: 'Remove',

  set: 'Set',
  selectSet: 'Select set',
  era: 'Era',
  selectEra: 'Select era',
  artist: 'Artist',
  selectArtist: 'Select artist',
  filterArtists: 'Filter artists',
  filterSets: 'Filter sets',
  nameOrCode: 'Name or code',
  name: 'Name',
  generation: 'Generation',
  selectGeneration: 'Select generation',
  pokemon: 'Pokémon',
  selectPokemon: 'Select Pokémon',
  filterPokemon: 'Filter Pokémon',
  nameOrNumber: 'Name or #',
  copyLinkToSet: 'Copy link to this set',
  previousSet: 'Previous set',
  nextSet: 'Next set',
  copyLinkToArtist: 'Copy link to this artist',
  copyLinkToPokemon: 'Copy link to this Pokémon',
  copyLinkToCard: 'Copy link to this card',

  loadErrorNotFound: 'No card data is available for this yet. Try again later.',
  loadErrorServer: 'The server is currently unavailable. Try again later.',
  loadErrorNetwork: 'Could not reach the server. Check your connection.',
  loadErrorGeneric: 'Could not load cards. Reload the page to try again.',
  cardsNotLoaded: 'Cards could not be loaded',
  nowPickSet: 'Now pick a set',
  welcomeTrainer: 'Welcome, trainer',
  pickSetHint: 'Choose a set from the menu above to browse its cards and current market prices.',
  pickEraHint: 'Start by choosing an era from the menu above, then pick a set to browse its cards and current market prices.',
  noCardsFound: 'No cards found',
  noCardsInSet: 'There are no cards for this set yet.',
  noMatchingCards: 'No matching cards',
  noMatchingCardsHint: 'Try a different name, type, rarity or card number.',

  suggestions: 'Suggestions',
  cardsInAllSets: (count: number) => `${count == 1 ? '1 card' : `${count} cards`} in all sets`,
  allCardsNamed: (query: string) => `All cards matching “${query}”`,
  acrossEverySet: 'across every set',
  countAcrossEverySet: (count: number) => `${count} across every set`,

  pricesFrom: 'Prices from',
  noPrices: 'No prices available.',
  priceChartingTitle: 'Graded and raw prices on PriceCharting',

  setValue: 'Set value',
  released: 'Released',
  noPrice: 'No price',

  favoritesValue: 'Value',
  noFavorites: 'No favorites yet',
  noFavoritesHint: 'Open a card and tap the star next to its name to keep it here.',
  signInHint: 'Sign in to keep favorites on every device.',
  signInWithGoogle: 'Sign in with Google',
  loadingFavorites: 'Loading favorites',
  synced: 'synced',
  onThisDevice: 'on this device',
  share: 'Share',
  shared: 'Shared',
  signInToShare: 'Sign in to share',
  shareFavoritesTitle: 'Share your favorites',
  sharedFavoritesTitle: 'Your favorites are shared',
  shareFavoritesBody:
    'Anyone with the link can see your favorites and their priorities, but cannot change them. The list stays up to date as you change it.',
  shareName: 'Name shown to viewers',
  shareNamePlaceholder: 'Your name',
  shareLink: 'Link',
  copyShareLink: 'Copy link to your favorites',
  createShareLink: 'Create link',
  stopSharing: 'Stop sharing',
  stopSharingBody: 'The link stops working. Sharing again creates a new link.',
  sharedFavoritesOf: (name: string) => `${name}’s favorites`,
  viewOnly: 'View only',
  sharedListInfo: 'About this list',
  sharedListHint: (name: string) => `This is ${name}’s list. You can look around, but only ${name} can change it.`,
  priorityInfo: 'About this priority',
  ownerUrgencyHint: (name: string) => `${name} set this priority. Only ${name} can change it.`,
  favoriteInfo: 'About the star',
  addToOwnFavoritesHint: (name: string) => `The star adds this card to your own favorites, not to ${name}’s list.`,
  ownSharedListHint: 'This is your shared list.',
  openYourFavorites: 'Open your favorites',
  sharedListMissing: 'This list is no longer shared',
  sharedListMissingHint: 'The link may be incomplete, or sharing was stopped.',
  sharedListFailed: 'Could not load this list',
  sharedListEmpty: 'This list is empty',

  menu: 'Menu',
  menuSignedInAs: (account: string) => `Menu, signed in as ${account}`,
  account: 'account',
  currentTheme: (theme: string) => `Theme: ${theme}`,
  themes: {
    system: 'System',
    light: 'Light',
    dark: 'Dark'
  } as Record<ThemeLabel, string>,
  switchTheme: (current: string, next: string) => `${current}, switch to “${next}”`,
  currentTileSize: (size: string) => `Zoom: ${size}`,
  tileSizes: {
    small: 'Small',
    medium: 'Medium',
    large: 'Large'
  } as Record<TileSizeLabel, string>,
  switchTileSize: (current: string, next: string) => `${current}, switch to “${next}”`,
  toggleLanguage: 'German',
  signOut: 'Sign out',
  signingIn: 'Signing in',

  searchEveryCard: 'Search every card',
  searchHint: 'Type a card name into the search box, then pick “all cards” from the suggestions.',
  noCardsNamed: (query: string) => `No cards matching “${query}”`,
  noCardsNamedHint: 'Try a shorter name, or the English name.',
  allCards: 'All cards',
  searching: 'Searching',
  countFor: (count: string, query: string) => `${count} for “${query}”`,

  authErrors: {
    offline: 'No connection. Try again later.',
    popupBlocked: 'The sign-in popup was blocked. Allow popups for this site.',
    signInFailed: 'Sign-in failed. Try again.',
    loadFailed: 'Could not load sign-in. Try again later.',
    signOutFailed: 'Sign-out failed. Try again.'
  } as Record<AuthError, string>,

  favoritesErrors: {
    loadFailed: 'Could not load favorites.',
    mergeFailed: 'Could not move favorites online. They are still saved on this device.',
    saveFailed: 'Could not save favorite.'
  } as Record<FavoritesError, string>,

  shareErrors: {
    loadFailed: 'Could not load the sharing status.',
    saveFailed: 'Could not save the shared list. Try again.'
  } as Record<ShareError, string>,

  sets: 'Sets',
  artists: 'Artists',
  search: 'Search',
  switchMode: 'Switch view',

  noMatchingArtists: 'No matching artists',
  tryDifferentName: 'Try a different name.',
  allArtists: 'All artists',

  welcomePokedex: 'Welcome to the Pokédex',
  pokedexHint: 'Choose a generation from the menu above, then pick a Pokémon to see all of its cards.',
  noMatchingPokemon: 'No matching Pokémon',
  noMatchingPokemonHint: 'Try a different name or Pokédex number.',

  previousCard: 'Previous card',
  nextCard: 'Next card',
  evolvesFrom: (name: string) => `Evolves from ${name}`,
  secret: 'Secret',
  secretRareHint: (printedTotal: number) => `Secret rare: numbered above the ${printedTotal} cards printed in the set`,
  evolutionChain: 'Evolution chain',
  cards: 'Cards',
  series: 'Series',
  legality: 'Legality',
  cardLanguage: 'Language',
  cardLanguages: {
    ja: 'Japanese'
  } as Record<CardLanguageLabel, string>,
  imageOverride: 'Replacement image',
  imageOverrideUrl: 'Image URL',
  imageOverrideFailed: 'Could not save the image URL.',
  imageOverrideHint: 'Shown instead of the card image for everyone. If it fails to load, the original image is used.',
  imageOverridePreviewFailed: 'Image could not be loaded',
  editCard: 'Edit card',
  edit: 'Edit',
  storedOnServer: 'On server',
  storedOnServerHint: 'This image is stored on the server and its original URL has been cleared. Enter a new URL to replace it.',
  originalImageAvailable: 'API image',
  originalImageAvailableHint: 'The API now provides a working image for this card. The replacement can probably be removed.',
  showApiImage: 'Show API image',
  showReplacementImage: 'Show replacement',
  adminMode: 'Admin mode',
  lists: 'Lists',
  listNoun: (count: number): string => (count == 1 ? 'list' : 'lists'),
  listsErrors: {
    loadFailed: 'Could not load lists.',
    saveFailed: 'Could not save the list. Try again.'
  } as Record<ListsError, string>,
  noLists: 'No lists yet',
  noListsHint: 'A list collects the cards for one order, split between the people buying together.',
  signInForLists: 'Lists are kept in your account. Sign in to use them.',
  newListPlaceholder: 'e.g. Order with Alex',
  createList: 'Create list',
  listMe: 'Me',
  listMissing: 'List not found',
  allLists: 'All lists',
  editList: 'Edit list',
  listName: 'Name',
  listPeople: 'People',
  personNamePlaceholder: 'Name',
  addPerson: 'Add',
  removePerson: (name: string) => `Remove ${name}`,
  removePersonBody: (name: string, cards: string) => `${name} still has ${cards} on this list. They will be removed too.`,
  deleteList: 'Delete list',
  deleteListBody: (name: string) => `Delete “${name}” and all of its cards?`,
  listEmpty: 'No cards on this list yet',
  listEmptyHint: 'Add cards from the card details.',
  listTotal: 'Total',
  oneLess: 'One less',
  oneMore: 'One more',
  bought: 'Bought',
  listFor: 'For',
  removeFromList: (name: string) => `Remove ${name} from the list`,
  copyListAsText: 'Copy list as text',
  addToList: 'Add to list',
  listLabel: 'List',
  newList: 'New list',
  addCardToList: 'Add',
  shareListTitle: 'Share list',
  listSharedTitle: 'List shared',
  shareListBody:
    'Anyone with the link can see this list without an account: people, cards, prices, totals and what is bought. Changes show up live. Only you can edit it.',
  copyListShareLink: 'Copy link to this list',
  wantQuantity: 'Wants',
  boughtOf: (bought: number, total: number) => `${bought} of ${total} bought`,
  pricePerCopy: (price: string) => `${price} each`,
  markBought: 'Mark as bought',
  markNotBought: 'Mark as not bought',
  addPersonToCard: 'Add person',
  onlyCardsOf: (name: string) => `Only cards for ${name}`,
  removeCardTitle: 'Remove card?',
  removeCardBody: (name: string, people: string) => `${name} will be removed from this list for ${people}.`,
  personQuantity: (name: string, bought: number, total: number) => `${name}: ${bought} of ${total} bought`,
  openYourList: 'Open your list',
  cancel: 'Cancel',
  save: 'Save',
  remove: 'Remove'
}

export type Strings = typeof en

const de: Strings = {
  locale: 'de-DE',

  loading: 'Lädt',
  close: 'Schließen',
  closeZoom: 'Zoom schließen',
  zoomInto: (name: string) => `${name} vergrößern`,
  storedOffline: 'Offline gespeichert',
  copied: 'Kopiert',
  unknown: 'Unbekannt',
  range: (from: string, to: string) => `${from} bis ${to}`,

  cardCount: (count: number) => (count == 1 ? '1 Karte' : `${count} Karten`),
  setCount: (count: number) => (count == 1 ? '1 Set' : `${count} Sets`),
  artistCount: (count: number) => `${count} Künstler`,
  pokemonCount: (count: number) => `${count} Pokémon`,
  favoriteNoun: (count: number) => (count == 1 ? 'Favorit' : 'Favoriten'),

  errorHeadline: 'Tja, das hat nicht geklappt.',
  unknownError: 'Unbekannter Fehler',
  returnToBase: 'Zurück zur Basis',

  sort: 'Sortieren',
  sortModes: {
    price: 'Preis',
    number: 'Kartennummer',
    name: 'Name',
    rarity: 'Seltenheit',
    release: 'Erscheinungsdatum',
    urgency: 'Priorität'
  },
  sortOrders: {
    price: ['Teuerste zuerst', 'Günstigste zuerst'],
    number: ['Niedrigste Nummer zuerst', 'Höchste Nummer zuerst'],
    name: ['A bis Z', 'Z bis A'],
    rarity: ['Seltenste zuerst', 'Häufigste zuerst'],
    release: ['Neueste zuerst', 'Älteste zuerst'],
    urgency: ['Dringendste zuerst', 'Unwichtigste zuerst']
  },
  sortDirectionLabel: (current: string, next: string) => `${current}, zu „${next}“ wechseln`,

  releaseAges: {
    under6Months: 'Unter 6 Monaten',
    sixTo12Months: '6 bis 12 Monate',
    oneTo2Years: '1 bis 2 Jahre',
    twoTo5Years: '2 bis 5 Jahre',
    fiveTo10Years: '5 bis 10 Jahre',
    tenYearsAndOlder: '10 Jahre und älter'
  },

  allCardsOf: (count: number, name: string) => `Alle ${count} ${name}-Karten`,
  pricedOf: (priced: number, total: number) => `${priced} von ${total} Karten mit Preis`,
  pricedCount: (priced: number) => `${priced} mit Preis`,
  convertedFromUsd: (count: number) => `${count} aus USD umgerechnet`,
  usdConversionRate: (rate: string) => `Umgerechnet mit 1 USD = ${rate}`,
  priceDetails: 'Preisdetails',
  germanListings: 'Deutsche Angebote auf Cardmarket',

  favorites: 'Favoriten',
  sharedList: 'Geteilte Liste',
  addToFavorites: (print?: string) => (print == undefined ? 'Zu Favoriten hinzufügen' : `${print} zu Favoriten hinzufügen`),
  removeFromFavorites: (print?: string) => (print == undefined ? 'Aus Favoriten entfernen' : `${print} aus Favoriten entfernen`),
  purchaseUrgency: 'Kaufpriorität',
  urgencies: {
    asap: 'ASAP',
    urgent: 'Hoch',
    normal: 'Mittel',
    later: 'Niedrig'
  },

  closeSearch: 'Suche schließen',
  searchCards: 'Karten suchen',
  searchPlaceholder: 'Name, Typ, Seltenheit, Holo, #',

  mergeTitle: 'Favoriten online speichern?',
  mergeBody: (count: number, noun: string) =>
    `Du hast ${count} ${noun} auf diesem Gerät gespeichert. In deinem Konto hast du sie auf jedem Gerät, auf dem du angemeldet bist.`,
  mergeAddsOnly:
    'Favoriten, die schon in deinem Konto sind, bleiben unverändert. Es wird nur ergänzt. Die Kopie auf diesem Gerät bleibt, bis das Verschieben abgeschlossen ist.',
  mergeWarning: 'Hinweis: Das ist neu und ohne Gewähr.',
  notNow: 'Nicht jetzt',
  mergeConfirm: (count: number, noun: string) => `${count} ${noun} verschieben`,

  removeFavoriteTitle: 'Willst du den Favoriten wirklich entfernen?',
  removeFavoriteBody: (name: string, print?: string) =>
    `${print == undefined ? name : `${name} (${print})`} wird samt Kaufpriorität aus deinen Favoriten entfernt.`,
  removeFavoriteConfirm: 'Entfernen',

  set: 'Set',
  selectSet: 'Set wählen',
  era: 'Ära',
  selectEra: 'Ära wählen',
  artist: 'Künstler',
  selectArtist: 'Künstler wählen',
  filterArtists: 'Künstler filtern',
  filterSets: 'Sets filtern',
  nameOrCode: 'Name oder Kürzel',
  name: 'Name',
  generation: 'Generation',
  selectGeneration: 'Generation wählen',
  pokemon: 'Pokémon',
  selectPokemon: 'Pokémon wählen',
  filterPokemon: 'Pokémon filtern',
  nameOrNumber: 'Name oder #',
  copyLinkToSet: 'Link zu diesem Set kopieren',
  previousSet: 'Vorheriges Set',
  nextSet: 'Nächstes Set',
  copyLinkToArtist: 'Link zu diesem Künstler kopieren',
  copyLinkToPokemon: 'Link zu diesem Pokémon kopieren',
  copyLinkToCard: 'Link zu dieser Karte kopieren',

  loadErrorNotFound: 'Dafür gibt es noch keine Kartendaten. Versuch es später noch einmal.',
  loadErrorServer: 'Der Server ist gerade nicht erreichbar. Versuch es später noch einmal.',
  loadErrorNetwork: 'Der Server ist nicht erreichbar. Prüf deine Verbindung.',
  loadErrorGeneric: 'Die Karten konnten nicht geladen werden. Lade die Seite neu, um es noch einmal zu versuchen.',
  cardsNotLoaded: 'Karten konnten nicht geladen werden',
  nowPickSet: 'Jetzt ein Set wählen',
  welcomeTrainer: 'Willkommen, Trainer',
  pickSetHint: 'Wähle oben im Menü ein Set, um seine Karten und aktuellen Marktpreise zu sehen.',
  pickEraHint: 'Wähle zuerst oben im Menü eine Ära und dann ein Set, um seine Karten und aktuellen Marktpreise zu sehen.',
  noCardsFound: 'Keine Karten gefunden',
  noCardsInSet: 'Für dieses Set gibt es noch keine Karten.',
  noMatchingCards: 'Keine passenden Karten',
  noMatchingCardsHint: 'Versuch einen anderen Namen, Typ, eine andere Seltenheit oder Kartennummer.',

  suggestions: 'Vorschläge',
  cardsInAllSets: (count: number) => `${count == 1 ? '1 Karte' : `${count} Karten`} in allen Sets`,
  allCardsNamed: (query: string) => `Alle Karten zu „${query}“`,
  acrossEverySet: 'in allen Sets',
  countAcrossEverySet: (count: number) => `${count} in allen Sets`,

  pricesFrom: 'Preisstand',
  noPrices: 'Keine Preise verfügbar.',
  priceChartingTitle: 'Preise gegradeter und ungegradeter Karten auf PriceCharting',

  setValue: 'Set-Wert',
  released: 'Erschienen',
  noPrice: 'Kein Preis',

  favoritesValue: 'Wert',
  noFavorites: 'Noch keine Favoriten',
  noFavoritesHint: 'Öffne eine Karte und tippe auf den Stern neben ihrem Namen, um sie hier zu sammeln.',
  signInHint: 'Melde dich an, um deine Favoriten auf jedem Gerät zu haben.',
  signInWithGoogle: 'Mit Google anmelden',
  loadingFavorites: 'Favoriten werden geladen',
  synced: 'synchronisiert',
  onThisDevice: 'auf diesem Gerät',
  share: 'Teilen',
  shared: 'Geteilt',
  signInToShare: 'Zum Teilen anmelden',
  shareFavoritesTitle: 'Favoriten teilen',
  sharedFavoritesTitle: 'Deine Favoriten sind geteilt',
  shareFavoritesBody:
    'Alle mit dem Link sehen deine Favoriten und ihre Priorität, können aber nichts ändern. Die Liste bleibt aktuell, wenn du sie änderst.',
  shareName: 'Angezeigter Name',
  shareNamePlaceholder: 'Dein Name',
  shareLink: 'Link',
  copyShareLink: 'Link zu deinen Favoriten kopieren',
  createShareLink: 'Link erstellen',
  stopSharing: 'Nicht mehr teilen',
  stopSharingBody: 'Der Link funktioniert dann nicht mehr. Teilst du erneut, entsteht ein neuer Link.',
  sharedFavoritesOf: (name: string) => `Favoriten von ${name}`,
  viewOnly: 'Nur ansehen',
  sharedListInfo: 'Zu dieser Liste',
  sharedListHint: (name: string) => `Das ist die Liste von ${name}. Du kannst dich umsehen, ändern kann sie nur ${name}.`,
  priorityInfo: 'Zu dieser Priorität',
  ownerUrgencyHint: (name: string) => `${name} hat diese Priorität gesetzt. Nur ${name} kann sie ändern.`,
  favoriteInfo: 'Zum Stern',
  addToOwnFavoritesHint: (name: string) => `Der Stern fügt die Karte deinen eigenen Favoriten hinzu, nicht der Liste von ${name}.`,
  ownSharedListHint: 'Das ist deine geteilte Liste.',
  openYourFavorites: 'Zu deinen Favoriten',
  sharedListMissing: 'Diese Liste wird nicht mehr geteilt',
  sharedListMissingHint: 'Der Link ist vielleicht unvollständig, oder das Teilen wurde beendet.',
  sharedListFailed: 'Diese Liste konnte nicht geladen werden',
  sharedListEmpty: 'Diese Liste ist leer',

  menu: 'Menü',
  menuSignedInAs: (account: string) => `Menü, angemeldet als ${account}`,
  account: 'Konto',
  currentTheme: (theme: string) => `Darstellung: ${theme}`,
  themes: {
    system: 'System',
    light: 'Hell',
    dark: 'Dunkel'
  } as Record<ThemeLabel, string>,
  switchTheme: (current: string, next: string) => `${current}, zu „${next}“ wechseln`,
  currentTileSize: (size: string) => `Zoom: ${size}`,
  tileSizes: {
    small: 'Klein',
    medium: 'Mittel',
    large: 'Groß'
  } as Record<TileSizeLabel, string>,
  switchTileSize: (current: string, next: string) => `${current}, zu „${next}“ wechseln`,
  toggleLanguage: 'Englisch',
  signOut: 'Abmelden',
  signingIn: 'Anmeldung läuft',

  searchEveryCard: 'Alle Karten durchsuchen',
  searchHint: 'Gib einen Kartennamen ins Suchfeld ein und wähle dann „Alle Karten“ in den Vorschlägen.',
  noCardsNamed: (query: string) => `Keine Karten zu „${query}“`,
  noCardsNamedHint: 'Versuch einen kürzeren oder den englischen Namen.',
  allCards: 'Alle Karten',
  searching: 'Suche läuft',
  countFor: (count: string, query: string) => `${count} für „${query}“`,

  authErrors: {
    offline: 'Keine Verbindung. Versuch es später noch einmal.',
    popupBlocked: 'Das Anmeldefenster wurde blockiert. Erlaube Pop-ups für diese Seite.',
    signInFailed: 'Anmeldung fehlgeschlagen. Versuch es noch einmal.',
    loadFailed: 'Die Anmeldung konnte nicht geladen werden. Versuch es später noch einmal.',
    signOutFailed: 'Abmelden fehlgeschlagen. Versuch es noch einmal.'
  },

  favoritesErrors: {
    loadFailed: 'Favoriten konnten nicht geladen werden.',
    mergeFailed: 'Favoriten konnten nicht online gespeichert werden. Sie sind weiterhin auf diesem Gerät gespeichert.',
    saveFailed: 'Favorit konnte nicht gespeichert werden.'
  },

  shareErrors: {
    loadFailed: 'Der Teilen-Status konnte nicht geladen werden.',
    saveFailed: 'Die geteilte Liste konnte nicht gespeichert werden. Versuch es noch einmal.'
  },

  sets: 'Sets',
  artists: 'Künstler',
  search: 'Suche',
  switchMode: 'Ansicht wechseln',

  noMatchingArtists: 'Keine passenden Künstler',
  tryDifferentName: 'Versuch einen anderen Namen.',
  allArtists: 'Alle Künstler',

  welcomePokedex: 'Willkommen im Pokédex',
  pokedexHint: 'Wähle oben im Menü eine Generation und dann ein Pokémon, um alle seine Karten zu sehen.',
  noMatchingPokemon: 'Keine passenden Pokémon',
  noMatchingPokemonHint: 'Versuch einen anderen Namen oder eine andere Pokédex-Nummer.',

  previousCard: 'Vorherige Karte',
  nextCard: 'Nächste Karte',
  evolvesFrom: (name: string) => `Entwickelt sich aus ${name}`,
  secret: 'Secret',
  secretRareHint: (printedTotal: number) => `Secret Rare: Nummer liegt über den ${printedTotal} gedruckten Karten des Sets`,
  evolutionChain: 'Entwicklungsreihe',
  cards: 'Karten',
  series: 'Serie',
  legality: 'Legalität',
  cardLanguage: 'Sprache',
  cardLanguages: {
    ja: 'Japanisch'
  },
  imageOverride: 'Ersatzbild',
  imageOverrideUrl: 'Bild-URL',
  imageOverrideFailed: 'Die Bild-URL konnte nicht gespeichert werden.',
  imageOverrideHint: 'Wird für alle statt des Kartenbilds angezeigt. Lädt es nicht, erscheint das Originalbild.',
  imageOverridePreviewFailed: 'Bild konnte nicht geladen werden',
  editCard: 'Karte bearbeiten',
  edit: 'Bearbeiten',
  storedOnServer: 'Auf Server',
  storedOnServerHint: 'Dieses Bild liegt auf dem Server, die ursprüngliche URL wurde gelöscht. Eine neue URL ersetzt es.',
  originalImageAvailable: 'API-Bild',
  originalImageAvailableHint: 'Die API liefert für diese Karte jetzt ein funktionierendes Bild. Das Ersatzbild kann wahrscheinlich weg.',
  showApiImage: 'API-Bild zeigen',
  showReplacementImage: 'Ersatzbild zeigen',
  adminMode: 'Admin-Modus',
  lists: 'Listen',
  listNoun: (count: number) => (count == 1 ? 'Liste' : 'Listen'),
  listsErrors: {
    loadFailed: 'Die Listen konnten nicht geladen werden.',
    saveFailed: 'Die Liste konnte nicht gespeichert werden. Versuch es noch einmal.'
  },
  noLists: 'Noch keine Listen',
  noListsHint: 'Eine Liste sammelt die Karten für eine Bestellung, aufgeteilt auf alle, die gemeinsam kaufen.',
  signInForLists: 'Listen werden in deinem Konto gespeichert. Melde dich an, um sie zu nutzen.',
  newListPlaceholder: 'z. B. Bestellung mit Alex',
  createList: 'Liste anlegen',
  listMe: 'Ich',
  listMissing: 'Liste nicht gefunden',
  allLists: 'Alle Listen',
  editList: 'Liste bearbeiten',
  listName: 'Name',
  listPeople: 'Personen',
  personNamePlaceholder: 'Name',
  addPerson: 'Hinzufügen',
  removePerson: (name: string) => `${name} entfernen`,
  removePersonBody: (name: string, cards: string) => `${name} hat noch ${cards} auf dieser Liste. Sie werden mit entfernt.`,
  deleteList: 'Liste löschen',
  deleteListBody: (name: string) => `„${name}“ mit allen Karten löschen?`,
  listEmpty: 'Noch keine Karten auf dieser Liste',
  listEmptyHint: 'Füge Karten über die Kartendetails hinzu.',
  listTotal: 'Gesamt',
  oneLess: 'Eins weniger',
  oneMore: 'Eins mehr',
  bought: 'Gekauft',
  listFor: 'Für',
  removeFromList: (name: string) => `${name} von der Liste entfernen`,
  copyListAsText: 'Liste als Text kopieren',
  addToList: 'Auf eine Liste',
  listLabel: 'Liste',
  newList: 'Neue Liste',
  addCardToList: 'Hinzufügen',
  shareListTitle: 'Liste teilen',
  listSharedTitle: 'Liste geteilt',
  shareListBody:
    'Wer den Link hat, sieht diese Liste ohne Konto: Personen, Karten, Preise, Summen und was gekauft ist. Änderungen erscheinen live. Bearbeiten kannst nur du.',
  copyListShareLink: 'Link zu dieser Liste kopieren',
  wantQuantity: 'Will',
  boughtOf: (bought: number, total: number) => `${bought} von ${total} gekauft`,
  pricePerCopy: (price: string) => `${price} pro Stück`,
  markBought: 'Als gekauft markieren',
  markNotBought: 'Als nicht gekauft markieren',
  addPersonToCard: 'Person hinzufügen',
  onlyCardsOf: (name: string) => `Nur Karten für ${name}`,
  removeCardTitle: 'Karte entfernen?',
  removeCardBody: (name: string, people: string) => `${name} wird für ${people} von dieser Liste entfernt.`,
  personQuantity: (name: string, bought: number, total: number) => `${name}: ${bought} von ${total} gekauft`,
  openYourList: 'Zu deiner Liste',
  cancel: 'Abbrechen',
  save: 'Speichern',
  remove: 'Entfernen'
}

export const stringsOf = (germanNames: boolean): Strings => (germanNames ? de : en)
