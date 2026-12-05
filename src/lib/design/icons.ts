/**
 * Registro central de íconos de `platform-admin` sobre Flaticon UIcons (`regular-rounded`).
 * Cada clase `fi-rr-*` fue verificada contra
 * `node_modules/@flaticon/flaticon-uicons/css/regular/rounded.css`.
 */
export const APP_ICONS = {
  // Navegación
  dashboard: "fi-rr-dashboard",
  apps: "fi-rr-apps",
  users: "fi-rr-users",
  ads: "fi-rr-megaphone",
  bell: "fi-rr-bell",
  localities: "fi-rr-map-marker",
  syncErrors: "fi-rr-cloud-exclamation",
  menu: "fi-rr-menu-burger",
  close: "fi-rr-cross",

  // Métricas
  clock: "fi-rr-clock",
  calendar: "fi-rr-calendar",
  trendUp: "fi-rr-arrow-trend-up",
  trendDown: "fi-rr-arrow-trend-down",
  activity: "fi-rr-pulse",
  layers: "fi-rr-layers",
  spark: "fi-rr-sparkles",

  // Aplicaciones
  app: "fi-rr-mobile-notch",
  package: "fi-rr-box-open",
  version: "fi-rr-code-branch",
  maintenance: "fi-rr-wrench-simple",

  // Usuarios y membresías
  user: "fi-rr-user",
  shield: "fi-rr-shield",
  shieldCheck: "fi-rr-shield-check",
  crown: "fi-rr-crown",
  ban: "fi-rr-ban",
  checkCircle: "fi-rr-check-circle",
  check: "fi-rr-check",

  // Publicidad
  megaphone: "fi-rr-megaphone",
  eye: "fi-rr-eye",
  eyeOff: "fi-rr-eye-crossed",
  click: "fi-rr-cursor-finger",
  dollar: "fi-rr-dollar",
  image: "fi-rr-picture",
  upload: "fi-rr-cloud-upload",
  copy: "fi-rr-copy",

  // Localidades y TaxiYa
  mapPin: "fi-rr-marker",
  globe: "fi-rr-globe",
  taxi: "fi-rr-taxi",
  car: "fi-rr-car-side",
  building: "fi-rr-building",
  headset: "fi-rr-headset",
  idBadge: "fi-rr-id-badge",
  document: "fi-rr-document",
  star: "fi-rr-star",
  phone: "fi-rr-phone-call",
  siren: "fi-rr-siren-on",
  map: "fi-rr-map",
  route: "fi-rr-route",
  palette: "fi-rr-palette",

  // Karrito
  shoppingCart: "fi-rr-shopping-cart",
  listCheck: "fi-rr-list-check",
  sliders: "fi-rr-settings-sliders",
  brain: "fi-rr-brain",
  tag: "fi-rr-tags",
  share: "fi-rr-share",
  key: "fi-rr-key",

  // Notificaciones push
  send: "fi-rr-paper-plane",
  flask: "fi-rr-flask",
  code: "fi-rr-code-simple",
  broom: "fi-rr-broom",
  smartphone: "fi-rr-smartphone",
  target: "fi-rr-bullseye-arrow",

  // Sincronización y estados
  alertTriangle: "fi-rr-triangle-warning",
  xCircle: "fi-rr-cross-circle",
  bug: "fi-rr-bug",
  refresh: "fi-rr-refresh",
  terminal: "fi-rr-terminal",
  inbox: "fi-rr-inbox",
  spinner: "fi-rr-spinner",

  // Autenticación, ordenamiento, acciones y sistema
  lock: "fi-rr-lock",
  mail: "fi-rr-envelope",
  signIn: "fi-rr-sign-in-alt",
  sort: "fi-rr-sort-alt",
  arrowUp: "fi-rr-arrow-small-up",
  arrowDown: "fi-rr-arrow-small-down",
  grid: "fi-rr-grid",
  list: "fi-rr-list",
  play: "fi-rr-play",
  pause: "fi-rr-pause",
  stop: "fi-rr-stop-circle",
  power: "fi-rr-power",
  flag: "fi-rr-flag",
  search: "fi-rr-search",
  filter: "fi-rr-filter",
  plus: "fi-rr-plus",
  edit: "fi-rr-edit",
  trash: "fi-rr-trash",
  moreVertical: "fi-rr-menu-dots-vertical",
  sun: "fi-rr-sun",
  moon: "fi-rr-moon",
  logout: "fi-rr-sign-out-alt",
  externalLink: "fi-rr-arrow-up-right-from-square",
  chevronUp: "fi-rr-angle-small-up",
  chevronDown: "fi-rr-angle-small-down",
  chevronLeft: "fi-rr-angle-small-left",
  chevronRight: "fi-rr-angle-small-right",
  info: "fi-rr-info",
  settings: "fi-rr-settings",
} as const;

export type AppIconName = keyof typeof APP_ICONS;
