// Point d'entrée UNIQUE du kit visuel partagé : les espaces Enseignants, Élèves et Parents réutilisent
// exactement les composants, jetons et styles de l'Administration (aucune copie, une seule identité).
export * from '../../modules/horizon-admin/components/ui'
export { useToast, useTheme } from '../../modules/horizon-admin/context/hooks'
export { palette } from '../../modules/horizon-admin/config/theme'
export { formatDate, formatDateLong, formatDateShort, formatDateTime, formatRelative, initials, pad, toISODate } from '../../modules/horizon-admin/utils/format'
